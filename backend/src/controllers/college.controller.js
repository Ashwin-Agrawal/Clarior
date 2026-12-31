const College = require("../models/College");
const User = require("../models/User");
const Slot = require("../models/Slots");
const Booking = require("../models/Booking");
const memoryCache = require("../utils/cache.util");

//  Get all colleges — supports searching by name/city and filtering by state/type
exports.getAllColleges = async (req, res) => {
  try {
    const { q, state, type } = req.query;
    const isDefaultQuery = !q && !state && !type;
    const cacheKey = `colleges:${q || ""}:${state || ""}:${type || ""}`;

    // Return cached payload if available
    const cachedData = memoryCache.get(cacheKey);
    if (cachedData) {
      res.set("Cache-Control", "public, max-age=300, stale-while-revalidate=60");
      return res.status(200).json(cachedData);
    }

    const query = {};

    if (q && String(q).trim()) {
      const regexVal = { $regex: String(q).trim(), $options: "i" };
      query.$or = [
        { name: regexVal },
        { city: regexVal },
        { abbreviation: regexVal },
        { tier: regexVal },
      ];
    }

    if (state && String(state).trim()) {
      query.state = { $regex: `^${String(state).trim()}$`, $options: "i" };
    }

    if (type && String(type).trim()) {
      query.type = { $regex: `^${String(type).trim()}$`, $options: "i" };
    }

    // Fetch colleges
    const colleges = await College.find(query).sort({ name: 1 }).lean();

    // Optimize: Fetch all verified seniors and count in memory to avoid N+1 queries
    const verifiedSeniors = await User.find({ role: "senior", isVerified: true }).select("college").lean();
    const seniorCountMap = {};

    for (const s of verifiedSeniors) {
      if (s.college && typeof s.college === "string") {
        const key = s.college.trim().toLowerCase();
        seniorCountMap[key] = (seniorCountMap[key] || 0) + 1;
      }
    }

    const collegesWithSeniors = colleges.map((c) => {
      const fullKey = (c.name && typeof c.name === "string") ? c.name.trim().toLowerCase() : "";
      const shortKey = fullKey.split("(")[0].trim();
      
      let count = 0;
      for (const [sCollege, sCount] of Object.entries(seniorCountMap)) {
        if (
          sCollege === fullKey ||
          sCollege === shortKey ||
          (fullKey && sCollege.includes(fullKey)) ||
          (shortKey && shortKey.length > 3 && sCollege.includes(shortKey)) ||
          (sCollege && sCollege.length > 3 && fullKey.includes(sCollege))
        ) {
          count += sCount;
        }
      }
      return {
        ...c,
        seniorCount: count
      };
    });

    const responsePayload = {
      success: true,
      count: collegesWithSeniors.length,
      colleges: collegesWithSeniors
    };

    // Cache for 5 mins (default catalog) or 2 mins (filtered searches)
    memoryCache.set(cacheKey, responsePayload, isDefaultQuery ? 300 : 120);

    res.set("Cache-Control", "public, max-age=300, stale-while-revalidate=60");
    res.status(200).json(responsePayload);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

//  Get single college by ID — returns college metadata + verified seniors list
exports.getCollegeById = async (req, res) => {
  try {
    const { id } = req.params;
    const cacheKey = `college:${id}`;

    const cachedData = memoryCache.get(cacheKey);
    if (cachedData) {
      res.set("Cache-Control", "public, max-age=180, stale-while-revalidate=60");
      return res.status(200).json(cachedData);
    }

    const mongoose = require("mongoose");
    let college = null;

    if (mongoose.Types.ObjectId.isValid(id)) {
      college = await College.findById(id).lean();
    }

    if (!college) {
      const decoded = decodeURIComponent(id).replace(/-/g, " ").trim();
      college = await College.findOne({
        $or: [
          { slug: id },
          { name: { $regex: `^${decoded.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}$`, $options: "i" } }
        ]
      }).lean();
    }

    if (!college) {
      return res.status(404).json({ success: false, message: "College not found" });
    }

    // Find all verified seniors whose college name matches flexibly (case-insensitive)
    const collegeName = college.name.trim();
    const shortName = collegeName.split("(")[0].trim();
    const escapeRegex = (str) => str.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');

    const seniors = await User.find({
      role: "senior",
      isVerified: true,
      $or: [
        { college: { $regex: `^${escapeRegex(collegeName)}$`, $options: "i" } },
        { college: { $regex: `^${escapeRegex(shortName)}`, $options: "i" } },
        { college: { $regex: escapeRegex(shortName.length > 3 ? shortName : collegeName), $options: "i" } }
      ]
    }).select("name college affiliatedCollege branch domain bio rating numReviews isVerified year linkedin sessionsCompleted").lean();

    // Fetch active slot count for each senior in a single database aggregation query (fixes N+1 database call bottleneck)
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const seniorIds = seniors.map((s) => s._id);
    const slotCounts = await Slot.aggregate([
      {
        $match: {
          senior: { $in: seniorIds },
          isBooked: false,
          date: { $gte: now }
        }
      },
      {
        $group: {
          _id: "$senior",
          count: { $sum: 1 }
        }
      }
    ]);

    const countMap = {};
    slotCounts.forEach((item) => {
      countMap[item._id.toString()] = item.count;
    });

    const seniorsWithSlots = seniors.map((s) => {
      return {
        ...s,
        activeSlotsCount: countMap[s._id.toString()] || 0
      };
    });

    const responsePayload = {
      success: true,
      college,
      seniors: seniorsWithSlots
    };

    memoryCache.set(cacheKey, responsePayload, 180);

    res.set("Cache-Control", "public, max-age=180, stale-while-revalidate=60");
    res.status(200).json(responsePayload);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

//  Get global stats of colleges, seniors and bookings
exports.getGlobalStats = async (req, res) => {
  try {
    const cacheKey = "globalStats";
    const cachedData = memoryCache.get(cacheKey);
    if (cachedData) {
      res.set("Cache-Control", "public, max-age=300, stale-while-revalidate=60");
      return res.status(200).json(cachedData);
    }

    const collegesCount = await College.countDocuments();
    const seniorsCount = await User.countDocuments({ role: "senior", isVerified: true });
    const sessionsCount = await Booking.countDocuments({ status: { $ne: "cancelled" } });

    const responsePayload = {
      success: true,
      collegesCount,
      seniorsCount,
      sessionsCount
    };

    memoryCache.set(cacheKey, responsePayload, 300);

    res.set("Cache-Control", "public, max-age=300, stale-while-revalidate=60");
    res.status(200).json(responsePayload);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

//  Request a new College (Public)
exports.requestCollege = async (req, res) => {
  try {
    const { name, city, state, type, established, requesterEmail } = req.body;
    const CollegeRequest = require("../models/CollegeRequest");
    const emailService = require("../services/email.service");

    if (!name || !city || !state) {
      return res.status(400).json({
        success: false,
        message: "College Name, City, and State are required fields.",
      });
    }

    const requestObj = await CollegeRequest.create({
      name,
      city,
      state,
      type: type || "Private",
      established: established ? parseInt(established) : undefined,
      requesterEmail,
    });

    // Fire email notification in background
    emailService.sendCollegeRequestNotification(requestObj).catch((err) => {
      console.error("Failed to send college request email notification:", err.message);
    });

    res.status(201).json({
      success: true,
      message: "College request submitted successfully.",
      request: requestObj,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//  Get all College requests (Admin Only)
exports.getCollegeRequests = async (req, res) => {
  try {
    const CollegeRequest = require("../models/CollegeRequest");
    const requests = await CollegeRequest.find().sort({ createdAt: -1 });

    res.json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//  Approve College Request (Admin Only — Creates College automatically)
exports.approveCollegeRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const CollegeRequest = require("../models/CollegeRequest");

    const requestObj = await CollegeRequest.findById(requestId);
    if (!requestObj) {
      return res.status(404).json({
        success: false,
        message: "College request not found",
      });
    }

    if (requestObj.status === "approved") {
      return res.status(400).json({
        success: false,
        message: "This request has already been approved",
      });
    }

    // Mark request as approved/completed only (College is added manually by admin)
    requestObj.status = "approved";
    await requestObj.save();

    res.json({
      success: true,
      message: "College request marked as approved/completed.",
      request: requestObj
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//  Reject College Request (Admin Only)
exports.rejectCollegeRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const CollegeRequest = require("../models/CollegeRequest");

    const requestObj = await CollegeRequest.findByIdAndUpdate(
      requestId,
      { $set: { status: "rejected" } },
      { new: true }
    );

    if (!requestObj) {
      return res.status(404).json({
        success: false,
        message: "College request not found",
      });
    }

    res.json({
      success: true,
      message: "College request rejected",
      request: requestObj
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//  Get My College Requests (Authenticated User)
exports.getMyCollegeRequests = async (req, res) => {
  try {
    const CollegeRequest = require("../models/CollegeRequest");
    const userEmail = req.user?.email;
    if (!userEmail) {
      return res.json({ success: true, count: 0, requests: [] });
    }

    const requests = await CollegeRequest.find({
      requesterEmail: { $regex: new RegExp(`^${userEmail.trim()}$`, "i") }
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


