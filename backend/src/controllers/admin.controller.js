const User = require("../models/User");
const memoryCache = require("../utils/cache.util");


//  GET ALL USERS
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password");

    res.json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};



//  GET ONLY UNVERIFIED SENIORS
exports.getPendingSeniors = async (req, res) => {
  try {
    const seniors = await User.find({
      applicationStatus: "pending",
    }).select("-password");

    res.json({
      success: true,
      count: seniors.length,
      seniors,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};



//  VERIFY SENIOR
exports.verifySenior = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.isVerified) {
      return res.status(400).json({
        success: false,
        message: "Senior already verified",
      });
    }

    if (user.applicationStatus !== "pending") {
      return res.status(400).json({
        success: false,
        message: "No pending senior application found",
      });
    }

    user.role = "senior";
    user.isVerified = true;
    user.applicationStatus = "approved";
    await user.save();

    // Trigger in-app notification and email in background
    (async () => {
      try {
        const Notification = require("../models/Notification");
        const EmailService = require("../services/email.service");
        await Notification.create({
          recipient: user._id,
          title: "Application Approved",
          message: `Congratulations! Your senior application has been approved. You can now define your availability slots and guide students.`,
          type: "system"
        });
        await EmailService.sendMentorApplicationStatusEmail({
          email: user.email,
          name: user.name,
          mentorType: "senior",
          status: "approved",
        });
      } catch (err) {
        console.error("Error sending approval notification:", err.message);
      }
    })();

    const userObj = user.toObject();
    delete userObj.password;

    memoryCache.delPrefix("senior");
    memoryCache.delPrefix("college");
    memoryCache.del("globalStats");

    res.json({
      success: true,
      message: "Senior verified successfully",
      user: userObj,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};



//  REJECT / DELETE USER — with cascade cleanup
exports.deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const Slot = require("../models/Slots");
    const Booking = require("../models/Booking");
    const Review = require("../models/Review");

    // Cascade cleanup before deleting the user
    await Slot.deleteMany({ senior: userId });
    await Booking.updateMany({ senior: userId }, { $set: { status: "cancelled" } });
    await Review.deleteMany({ senior: userId });

    const user = await User.findByIdAndDelete(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    memoryCache.delPrefix("senior");
    memoryCache.delPrefix("college");
    memoryCache.del("globalStats");

    res.json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//  ADMIN: GRANT CALL CREDITS (testing/manual adjustments)
exports.grantCredits = async (req, res) => {
  try {
    const { userId } = req.params;
    const { credits } = req.body;

    //  Validate inputs
    if (!credits) {
      return res.status(400).json({ message: "Credits amount required" });
    }

    const creditsNum = Number(credits);
    if (!Number.isFinite(creditsNum) || creditsNum <= 0 || creditsNum > 1000) {
      return res.status(400).json({ message: "Credits must be between 1 and 1000" });
    }

    //  Ensure it's an integer
    if (!Number.isInteger(creditsNum)) {
      return res.status(400).json({ message: "Credits must be a whole number" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.callCredits = (user.callCredits || 0) + creditsNum;
    await user.save();

    return res.json({
      success: true,
      message: "Credits granted",
      userId: user._id,
      callCredits: user.callCredits,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

//  ADMIN: FAST-FORWARD BOOKING (testing only - disabled in production)
exports.fastForwardBooking = async (req, res) => {
  try {
    //  Only available in development
    if (process.env.NODE_ENV === "production") {
      return res.status(403).json({
        success: false,
        message: "This endpoint is not available in production",
      });
    }

    const Booking = require("../models/Booking");
    const { bookingId } = req.params;
    const { minutes = 26 } = req.body || {};

    const minutesNum = Number(minutes);
    if (!Number.isFinite(minutesNum) || minutesNum <= 0) {
      return res.status(400).json({ message: "Valid minutes required" });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ message: "Not found" });

    booking.isCallStarted = true;
    booking.actualStartTime = new Date(Date.now() - minutesNum * 60 * 1000);
    await booking.save();

    return res.json({
      success: true,
      message: "Booking fast-forwarded",
      bookingId: booking._id,
      actualStartTime: booking.actualStartTime,
      isCallStarted: booking.isCallStarted,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

//  ADMIN: GET PENDING EARNINGS RELEASES
exports.getPendingReleases = async (req, res) => {
  try {
    const Booking = require("../models/Booking");
    // Fix 7b: simplified query — any booking where senior marked done but earnings not yet released
    const bookings = await Booking.find({
      isSeniorMarkedDone: true,
      isEarningsReleased: { $ne: true },
    })
      .populate("senior", "name email upiId")
      .populate("student", "name email")
      .sort({ updatedAt: 1 })
      .lean();

    const bookingIds = bookings.map(b => b._id);
    const Review = require("../models/Review");
    const reviews = await Review.find({ booking: { $in: bookingIds } }).lean();

    const reviewMap = {};
    reviews.forEach(r => {
      if (r.booking) {
        reviewMap[r.booking.toString()] = r;
      }
    });

    bookings.forEach(b => {
      b.review = reviewMap[b._id.toString()] || null;
    });

    res.json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

//  ADMIN: RELEASE EARNINGS FOR A BOOKING
exports.releaseEarnings = async (req, res) => {
  try {
    const Booking = require("../models/Booking");
    const { bookingId } = req.params;

    const booking = await Booking.findById(bookingId).populate("senior");
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    if (!booking.isSeniorMarkedDone || booking.isEarningsReleased) {
      return res.status(400).json({ message: "Booking is not eligible for release" });
    }

    const payout = parseInt(process.env.PAYOUT_AMOUNT) || 52;

    // Fix 7a: Atomic update — prevents race conditions on balance fields
    const updated = await User.findOneAndUpdate(
      { _id: booking.senior._id, pendingEarnings: { $gte: payout } },
      { $inc: { pendingEarnings: -payout, availableBalance: payout } },
      { new: true }
    );
    if (!updated) return res.status(400).json({ message: "Insufficient pending earnings" });

    booking.isEarningsReleased = true;
    booking.status = "completed";
    await booking.save();

    // Increment sessionsCompleted — always on admin release (single source of truth)
    await User.findByIdAndUpdate(booking.senior._id, {
      $inc: { sessionsCompleted: 1 }
    });

    // Trigger in-app notification in background
    (async () => {
      try {
        const Notification = require("../models/Notification");
        const payout = parseInt(process.env.PAYOUT_AMOUNT) || 52;
        await Notification.create({
          recipient: booking.senior._id,
          title: "Earnings Credited",
          message: `Earnings credited! ₹${payout} has been added to your available balance for your session with student.`,
          type: "earnings"
        });
      } catch (err) {
        console.error("Error sending earnings release notification:", err.message);
      }
    })();

    res.json({
      success: true,
      message: "Earnings released successfully",
      bookingId: booking._id,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

//  ADMIN: REJECT EARNINGS (REFUND STUDENT CREDIT & REVERSE SENIOR EARNINGS)
exports.rejectEarnings = async (req, res) => {
  const mongoose = require("mongoose");
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const Booking = require("../models/Booking");
    const { bookingId } = req.params;

    const booking = await Booking.findById(bookingId).populate("senior").session(session);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    if (!booking.isSeniorMarkedDone || booking.isEarningsReleased) {
      return res.status(400).json({ success: false, message: "Booking is not eligible for rejection" });
    }

    const payout = parseInt(process.env.PAYOUT_AMOUNT) || 52;

    // 1. Deduct payout from senior pendingEarnings atomically
    const updatedSenior = await User.findOneAndUpdate(
      { _id: booking.senior._id, pendingEarnings: { $gte: payout } },
      { $inc: { pendingEarnings: -payout } },
      { new: true, session }
    );
    if (!updatedSenior) {
      await User.findByIdAndUpdate(
        booking.senior._id,
        { $inc: { pendingEarnings: -payout } },
        { session }
      );
    }

    // 2. Refund credit to student
    await User.findByIdAndUpdate(
      booking.student,
      { $inc: { callCredits: 1 } },
      { session }
    );

    // 3. Mark booking status as cancelled to indicate rejected/refunded
    booking.isEarningsReleased = false;
    booking.isSeniorMarkedDone = false;
    booking.status = "cancelled";
    await booking.save({ session });

    // Trigger notifications in background
    (async () => {
      try {
        const Notification = require("../models/Notification");
        await Notification.create({
          recipient: booking.student,
          title: "Session Refunded",
          message: `Your credit has been refunded by the admin for your session with senior ${booking.senior.name}.`,
          type: "cancellation"
        });
        await Notification.create({
          recipient: booking.senior._id,
          title: "Earnings Rejected",
          message: `Earnings rejected by admin for your session with student. Your pending earnings were adjusted.`,
          type: "cancellation"
        });
      } catch (err) {
        console.error("Error sending reject notification:", err.message);
      }
    })();

    await session.commitTransaction();

    res.json({
      success: true,
      message: "Earnings rejected and student credit refunded successfully",
      bookingId: booking._id,
    });
  } catch (error) {
    await session.abortTransaction();
    res.status(500).json({ success: false, message: error.message });
  } finally {
    session.endSession();
  }
};

//  GET ONLY PENDING ALUMNI APPLICATIONS
exports.getPendingAlumni = async (req, res) => {
  try {
    const Alumni = require("../models/Alumni");
    const pendingList = await Alumni.find({ status: "pending" })
      .populate("user", "name email phone avatar createdAt")
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      count: pendingList.length,
      alumni: pendingList,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//  APPROVE ALUMNI APPLICATION
exports.verifyAlumni = async (req, res) => {
  try {
    const { alumniId } = req.params;
    const Alumni = require("../models/Alumni");

    const alumni = await Alumni.findById(alumniId);
    if (!alumni) {
      return res.status(404).json({ success: false, message: "Alumni application not found" });
    }

    const user = await User.findById(alumni.user);
    if (!user) {
      return res.status(404).json({ success: false, message: "Associated user not found" });
    }

    alumni.status = "approved";
    alumni.reviewedBy = req.user.id;
    alumni.reviewedAt = new Date();
    await alumni.save();

    user.role = "alumni";
    user.isVerified = true;
    user.applicationStatus = "approved";
    user.alumniProfile = alumni._id;
    await user.save();

    // Trigger notification and email
    (async () => {
      try {
        const Notification = require("../models/Notification");
        const EmailService = require("../services/email.service");
        await Notification.create({
          recipient: user._id,
          title: "Alumni Application Approved",
          message: "Congratulations! Your Alumni Mentor profile has been approved. You can now set your available slots and start receiving bookings.",
          type: "system",
        });
        await EmailService.sendMentorApplicationStatusEmail({
          email: user.email,
          name: user.name,
          mentorType: "alumni",
          status: "approved",
        });
      } catch (err) {
        console.error("Error sending alumni approval notification:", err.message);
      }
    })();

    res.json({
      success: true,
      message: "Alumni mentor approved successfully",
      alumni,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

//  REJECT ALUMNI APPLICATION
exports.rejectAlumni = async (req, res) => {
  try {
    const { alumniId } = req.params;
    const { reason } = req.body;
    const Alumni = require("../models/Alumni");

    const alumni = await Alumni.findById(alumniId);
    if (!alumni) {
      return res.status(404).json({ success: false, message: "Alumni application not found" });
    }

    const user = await User.findById(alumni.user);
    if (!user) {
      return res.status(404).json({ success: false, message: "Associated user not found" });
    }

    alumni.status = "rejected";
    alumni.rejectionReason = reason || "Application could not be verified with company credentials.";
    alumni.reviewedBy = req.user.id;
    alumni.reviewedAt = new Date();
    await alumni.save();

    user.applicationStatus = "rejected";
    await user.save();

    // Trigger notification and email
    (async () => {
      try {
        const Notification = require("../models/Notification");
        const EmailService = require("../services/email.service");
        await Notification.create({
          recipient: user._id,
          title: "Alumni Application Update",
          message: `Your alumni application was not approved. Reason: ${alumni.rejectionReason}`,
          type: "system",
        });
        await EmailService.sendMentorApplicationStatusEmail({
          email: user.email,
          name: user.name,
          mentorType: "alumni",
          status: "rejected",
          reason: alumni.rejectionReason,
        });
      } catch (err) {
        console.error("Error sending alumni reject notification:", err.message);
      }
    })();

    res.json({
      success: true,
      message: "Alumni application marked as rejected",
      alumni,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

