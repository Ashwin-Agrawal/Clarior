const express = require("express");
const router = express.Router();

const {
  register,
  login,
  logout,
  googleConfig,
  googleLogin,
  forgotPassword,
  resetPassword,
  sendVerificationOtp,
  verifyEmailOtp,
} = require("../controllers/auth.controller");
const { validateRegistration, validateLogin } = require("../middleware/validation.middleware");

router.post("/register", validateRegistration, register);
router.post("/login", validateLogin, login);
router.get("/logout", logout);

router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/send-verification-otp", sendVerificationOtp);
router.post("/verify-email-otp", verifyEmailOtp);

router.get("/google-config", googleConfig);
router.post("/google", googleLogin);

module.exports = router;