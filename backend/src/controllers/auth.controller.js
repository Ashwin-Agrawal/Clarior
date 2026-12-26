const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { sendSuccess, sendError, sendBadRequest } = require("../utils/response.util");
const AuthService = require("../services/auth.service");
const EmailService = require("../services/email.service");

const hashOtp = (otp) => crypto.createHash("sha256").update(String(otp)).digest("hex");
const generateSixDigitOtp = () => String(crypto.randomInt(100000, 1000000));

// 🔐 ERROR MESSAGES MAPPING
const ERROR_MESSAGES = {
  USER_EXISTS: "This email is already registered",
  SENIOR_INCOMPLETE_DATA: "Phone, college, and branch are required for mentor registration",
  INVALID_CREDENTIALS: "Invalid email or password",
  USER_NOT_FOUND: "User not found",
};

const isProd = process.env.NODE_ENV === "production" || process.env.RENDER === "true" || process.env.RENDER === "1";
const authCookieOptions = {
  httpOnly: true,
  secure: isProd, // Must be true for SameSite=None
  // Cross-site frontend (Vercel) + backend (Render) requires SameSite=None in prod.
  sameSite: isProd ? "none" : "lax",
  maxAge: 24 * 60 * 60 * 1000,
  path: "/",
};

// 🔐 REGISTER
exports.register = async (req, res) => {      
  try {
    const { name, email, phone, password, role, college, domain, branch, year, cgpa, bio, linkedin } = req.body;

    // Call service
    const user = await AuthService.registerUser({
      name,
      email,
      phone,
      password,
      role,
      college,
      domain,
      branch,
      year,
      cgpa,
      bio,
      linkedin,
    });

    // Send welcome email in background
    EmailService.sendWelcomeEmail({ email: user.email, name: user.name }).catch(() => {});

    return sendSuccess(res, "Registration successful. Please log in.", { user }, 201);
  } catch (error) {
    const errorMessage = ERROR_MESSAGES[error.message] || error.message;
    return sendBadRequest(res, errorMessage);
  }
};

// 🔐 LOGIN (UPDATED SAFE RESPONSE)
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Call service
    const { token, user } = await AuthService.loginUser(email, password);

    // ✅ SET HTTP-ONLY COOKIE
    res.cookie("token", token, authCookieOptions);

    return sendSuccess(res, "Login successful", { user });
  } catch (error) {
    const errorMessage = ERROR_MESSAGES[error.message] || error.message;
    return sendBadRequest(res, errorMessage);
  }
};
// 🔐 LOGOUT
exports.logout = async (req, res) => {
  try {
    // Clear with same options to ensure browser removes cookie reliably.
    res.clearCookie("token", authCookieOptions);
    return sendSuccess(res, "Logged out successfully");
  } catch (error) {
    return sendError(res, error.message);
  }
};

// 🔐 GOOGLE CONFIG
exports.googleConfig = async (req, res) => {
  try {
    return res.json({
      success: true,
      clientId: process.env.GOOGLE_CLIENT_ID,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 🔐 GOOGLE LOGIN / REGISTER
exports.googleLogin = async (req, res) => {
  try {
    const { idToken } = req.body;
    if (!idToken) {
      return res.status(400).json({ success: false, message: "idToken is required" });
    }

    const { getOAuthClient } = require("../utils/googleClient");
    let oauth2Client = getOAuthClient();
    if (!oauth2Client) {
      const { google } = require("googleapis");
      oauth2Client = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID);
    }

    // Verify Google ID Token
    const ticket = await oauth2Client.verifyIdToken({
      idToken: idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { email, name } = payload;

    // Check if user already exists
    let user = await User.findOne({ email });

    if (!user) {
      // Create a new user as a student (Option A)
      const randomPassword = crypto.randomBytes(32).toString("hex");
      const hashedPassword = await bcrypt.hash(randomPassword, 10);

      user = await User.create({
        name,
        email,
        password: hashedPassword,
        role: "student",
        isVerified: true,
        emailVerified: true,
        callCredits: 0,
      });

      EmailService.sendWelcomeEmail({ email: user.email, name: user.name }).catch(() => {});
    }

    // Generate JWT
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );

    // Set cookie
    res.cookie("token", token, authCookieOptions);

    const userObj = user.toObject();
    delete userObj.password;

    return res.json({
      success: true,
      message: "Login successful",
      user: userObj,
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// SEND PASSWORD RESET OTP
exports.forgotPassword = async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!email) {
      return sendBadRequest(res, "Email is required");
    }

    const user = await User.findOne({ email });
    if (user) {
      const otp = generateSixDigitOtp();
      user.resetOtpHash = hashOtp(otp);
      user.resetOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
      await user.save();

      await EmailService.sendOtpEmail({
        email: user.email,
        name: user.name,
        otp,
        purpose: "password-reset",
      });
    }

    // Generic response to prevent email enumeration
    return sendSuccess(res, "If an account exists for that email, a 6-digit reset OTP has been sent.");
  } catch (error) {
    return sendError(res, error.message);
  }
};

// RESET PASSWORD WITH OTP
exports.resetPassword = async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const otp = String(req.body?.otp || "").trim();
    const newPassword = String(req.body?.newPassword || "");

    if (!email || !otp || newPassword.length < 6) {
      return sendBadRequest(res, "Email, 6-digit OTP, and a new password (min 6 characters) are required");
    }

    const user = await User.findOne({ email }).select("+resetOtpHash +resetOtpExpires +password");
    if (!user || !user.resetOtpHash || !user.resetOtpExpires || user.resetOtpExpires < new Date()) {
      return sendBadRequest(res, "Invalid or expired OTP");
    }

    if (hashOtp(otp) !== user.resetOtpHash) {
      return sendBadRequest(res, "Invalid or expired OTP");
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.resetOtpHash = null;
    user.resetOtpExpires = null;
    await user.save();

    return sendSuccess(res, "Password reset successful. You can now log in.");
  } catch (error) {
    return sendError(res, error.message);
  }
};

// SEND EMAIL VERIFICATION OTP
exports.sendVerificationOtp = async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!email) {
      return sendBadRequest(res, "Email is required");
    }

    const user = await User.findOne({ email });
    if (user && !user.emailVerified) {
      const otp = generateSixDigitOtp();
      user.emailOtpHash = hashOtp(otp);
      user.emailOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
      await user.save();

      await EmailService.sendOtpEmail({
        email: user.email,
        name: user.name,
        otp,
        purpose: "verification",
      });
    }

    return sendSuccess(res, "If your account needs verification, a 6-digit OTP has been sent.");
  } catch (error) {
    return sendError(res, error.message);
  }
};

// VERIFY EMAIL OTP
exports.verifyEmailOtp = async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const otp = String(req.body?.otp || "").trim();

    if (!email || !otp) {
      return sendBadRequest(res, "Email and 6-digit OTP are required");
    }

    const user = await User.findOne({ email }).select("+emailOtpHash +emailOtpExpires");
    if (!user || !user.emailOtpHash || !user.emailOtpExpires || user.emailOtpExpires < new Date()) {
      return sendBadRequest(res, "Invalid or expired OTP");
    }

    if (hashOtp(otp) !== user.emailOtpHash) {
      return sendBadRequest(res, "Invalid or expired OTP");
    }

    user.emailVerified = true;
    user.emailOtpHash = null;
    user.emailOtpExpires = null;
    await user.save();

    return sendSuccess(res, "Email verified successfully.");
  } catch (error) {
    return sendError(res, error.message);
  }
};