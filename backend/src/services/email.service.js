const nodemailer = require("nodemailer");

// Initialize transporter
const getTransporter = () => {
  const user = process.env.SUPPORT_EMAIL_USER || "support.clarior@gmail.com";
  const pass = process.env.SUPPORT_EMAIL_PASS;

  if (!pass) {
    console.warn("⚠️ [EMAIL] SUPPORT_EMAIL_PASS is not configured in .env. Email notifications will be skipped.");
    return null;
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: user,
      pass: pass,
    },
  });
};

exports.sendSupportNotification = async (ticket) => {
  try {
    const transporter = getTransporter();
    if (!transporter) return false;

    const targetEmail = process.env.SUPPORT_EMAIL_USER || "support.clarior@gmail.com";

    const mailOptions = {
      from: `"Clarior Support Hub" <${targetEmail}>`,
      to: targetEmail,
      subject: `🚨 [New Support Ticket] ${ticket.category} - ${ticket.name}`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);">
          <div style="background: linear-gradient(135deg, #2563eb, #3b82f6); color: white; padding: 24px; text-align: center;">
            <h2 style="margin: 0; font-size: 24px; font-weight: 800;">New Support Request</h2>
            <p style="margin: 4px 0 0 0; opacity: 0.9; font-size: 14px;">Ticket ID: ${ticket._id}</p>
          </div>
          <div style="padding: 24px;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold; width: 120px; color: #64748b;">From:</td>
                <td style="padding: 8px 0;">${ticket.name} (${ticket.email})</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #64748b;">Category:</td>
                <td style="padding: 8px 0;"><span style="background: #eff6ff; color: #1e40af; padding: 4px 8px; border-radius: 6px; font-size: 12px; font-weight: bold;">${ticket.category}</span></td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #64748b;">Received:</td>
                <td style="padding: 8px 0;">${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST</td>
              </tr>
            </table>
            
            <div style="margin-top: 20px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
              <h3 style="margin: 0 0 10px 0; font-size: 16px; font-weight: 700;">Message Content:</h3>
              <div style="background: #f8fafc; border-left: 4px solid #2563eb; padding: 16px; border-radius: 4px; font-style: italic;">
                "${ticket.message.replace(/\n/g, "<br/>")}"
              </div>
            </div>
            
            <div style="margin-top: 28px; text-align: center;">
              <a href="http://localhost:3000/dashboard" style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-size: 14px; font-weight: bold; display: inline-block;">
                Go to Admin Dashboard
              </a>
            </div>
          </div>
          <div style="background: #f1f5f9; padding: 16px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
            This is an automated notification from your Clarior Platform.
          </div>
        </div>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log("✉️ [EMAIL] Support ticket email sent successfully:", info.messageId);
    return true;
  } catch (error) {
    console.error("❌ [EMAIL] Support email failed to send:", error.message);
    return false;
  }
};

exports.sendCollegeRequestNotification = async (request) => {
  try {
    const transporter = getTransporter();
    if (!transporter) return false;

    const targetEmail = process.env.SUPPORT_EMAIL_USER || "support.clarior@gmail.com";

    const mailOptions = {
      from: `"Clarior Admin Notification" <${targetEmail}>`,
      to: targetEmail,
      subject: `🏫 [College Add Request] ${request.name} (${request.city})`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);">
          <div style="background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 24px; text-align: center;">
            <h2 style="margin: 0; font-size: 24px; font-weight: 800;">College Add Request</h2>
            <p style="margin: 4px 0 0 0; opacity: 0.9; font-size: 14px;">Review and approval required</p>
          </div>
          <div style="padding: 24px;">
            <p style="margin: 0 0 16px 0; font-size: 15px;">A user has requested to add a new college to the platform. Here are the details:</p>
            
            <table style="width: 100%; border-collapse: collapse; background: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0;">
              <tr>
                <td style="padding: 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0; color: #64748b; width: 140px;">College Name:</td>
                <td style="padding: 12px; border-bottom: 1px solid #e2e8f0; font-weight: 700; color: #0f172a;">${request.name}</td>
              </tr>
              <tr>
                <td style="padding: 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0; color: #64748b;">City / State:</td>
                <td style="padding: 12px; border-bottom: 1px solid #e2e8f0;">${request.city}, ${request.state}</td>
              </tr>
              <tr>
                <td style="padding: 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0; color: #64748b;">Type:</td>
                <td style="padding: 12px; border-bottom: 1px solid #e2e8f0;">${request.type}</td>
              </tr>
              <tr>
                <td style="padding: 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0; color: #64748b;">Established:</td>
                <td style="padding: 12px; border-bottom: 1px solid #e2e8f0;">${request.established || "—"}</td>
              </tr>
              <tr>
                <td style="padding: 12px; font-weight: bold; color: #64748b;">Requested By:</td>
                <td style="padding: 12px;">${request.requesterEmail || "Anonymous / Guest"}</td>
              </tr>
            </table>
            
            <div style="margin-top: 28px; text-align: center;">
              <a href="http://localhost:3000/dashboard" style="background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-size: 14px; font-weight: bold; display: inline-block;">
                Review in Admin Dashboard
              </a>
            </div>
          </div>
          <div style="background: #f1f5f9; padding: 16px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
            This is an automated notification from your Clarior Platform.
          </div>
        </div>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log("✉️ [EMAIL] College request email sent successfully:", info.messageId);
    return true;
  } catch (error) {
    console.error("❌ [EMAIL] College request email failed to send:", error.message);
    return false;
  }
};

// @desc Send Booking Confirmation email to both Student & Senior
exports.sendBookingEmail = async (booking, student, senior, slot) => {
  try {
    const transporter = getTransporter();
    if (!transporter) return false;

    const fromEmail = process.env.SUPPORT_EMAIL_USER || "support.clarior@gmail.com";
    const dateStr = new Date(slot.date).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const timeStr = slot.time || booking.startTime || "Scheduled Time";

    // 1. Email to Student
    const studentMailOptions = {
      from: `"Clarior Sessions" <${fromEmail}>`,
      to: student.email,
      subject: `🎉 Session Booked with ${senior.name} - Clarior`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #2563eb, #3b82f6); color: white; padding: 24px; text-align: center;">
            <h2 style="margin: 0; font-size: 22px;">Session Confirmed!</h2>
            <p style="margin: 4px 0 0 0; opacity: 0.9;">Your 1:1 call with ${senior.name} is scheduled.</p>
          </div>
          <div style="padding: 24px;">
            <p>Hi <b>${student.name}</b>,</p>
            <p>Your booking with <b>${senior.name}</b> is complete. Here are the session details:</p>
            <table style="width: 100%; border-collapse: collapse; margin: 16px 0; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
              <tr>
                <td style="padding: 12px; font-weight: bold; color: #64748b;">Senior:</td>
                <td style="padding: 12px; font-weight: bold;">${senior.name} (${senior.college})</td>
              </tr>
              <tr>
                <td style="padding: 12px; font-weight: bold; color: #64748b;">Date:</td>
                <td style="padding: 12px;">${dateStr}</td>
              </tr>
              <tr>
                <td style="padding: 12px; font-weight: bold; color: #64748b;">Time:</td>
                <td style="padding: 12px;">${timeStr} (IST)</td>
              </tr>
              <tr>
                <td style="padding: 12px; font-weight: bold; color: #64748b;">Platform Link:</td>
                <td style="padding: 12px;"><a href="https://clarior.in/bookings" style="color: #2563eb; font-weight: bold;">View Join Link in Dashboard</a></td>
              </tr>
            </table>
            <p>Please log in 5 minutes before your scheduled slot. If you need to make any preparation notes, you can do so in your dashboard.</p>
          </div>
        </div>
      `
    };

    // 2. Email to Senior
    const seniorMailOptions = {
      from: `"Clarior Sessions" <${fromEmail}>`,
      to: senior.email,
      subject: `📅 New Booking from ${student.name} - Clarior`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 24px; text-align: center;">
            <h2 style="margin: 0; font-size: 22px;">New Session Booked!</h2>
            <p style="margin: 4px 0 0 0; opacity: 0.9;">A student has booked one of your slots.</p>
          </div>
          <div style="padding: 24px;">
            <p>Hi <b>${senior.name}</b>,</p>
            <p>Student <b>${student.name}</b> has booked a session with you. Details:</p>
            <table style="width: 100%; border-collapse: collapse; margin: 16px 0; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
              <tr>
                <td style="padding: 12px; font-weight: bold; color: #64748b;">Student:</td>
                <td style="padding: 12px; font-weight: bold;">${student.name}</td>
              </tr>
              <tr>
                <td style="padding: 12px; font-weight: bold; color: #64748b;">Date:</td>
                <td style="padding: 12px;">${dateStr}</td>
              </tr>
              <tr>
                <td style="padding: 12px; font-weight: bold; color: #64748b;">Time:</td>
                <td style="padding: 12px;">${timeStr} (IST)</td>
              </tr>
            </table>
            <p>You can find the student's preparation notes and joining link in your dashboard.</p>
          </div>
        </div>
      `
    };

    await transporter.sendMail(studentMailOptions);
    await transporter.sendMail(seniorMailOptions);
    return true;
  } catch (error) {
    console.error("❌ [EMAIL] Booking emails failed to send:", error.message);
    return false;
  }
};

// @desc Send Cancellation Alert email
exports.sendCancellationEmail = async (booking, student, senior, slot) => {
  try {
    const transporter = getTransporter();
    if (!transporter) return false;

    const fromEmail = process.env.SUPPORT_EMAIL_USER || "support.clarior@gmail.com";
    const dateStr = new Date(slot.date).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const timeStr = slot.time || "Scheduled Time";

    const mailOptions = {
      from: `"Clarior Sessions" <${fromEmail}>`,
      to: student.email,
      subject: `🚨 Session Cancelled: ${senior.name} - Clarior`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #ef4444, #dc2626); color: white; padding: 24px; text-align: center;">
            <h2 style="margin: 0; font-size: 22px;">Session Cancelled</h2>
          </div>
          <div style="padding: 24px;">
            <p>Hi <b>${student.name}</b>,</p>
            <p>Your upcoming session with <b>${senior.name}</b> scheduled for <b>${dateStr} at ${timeStr}</b> has been cancelled.</p>
            <p><b>Refund Details:</b> 1 Credit has been successfully refunded back to your wallet available balance. You can use it to book other sessions.</p>
            <p>We apologize for the inconvenience.</p>
          </div>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error("❌ [EMAIL] Cancellation email failed:", error.message);
    return false;
  }
};

// @desc Send Session Reminder email
exports.sendReminderEmail = async (booking, student, senior) => {
  try {
    const transporter = getTransporter();
    if (!transporter) return false;

    const fromEmail = process.env.SUPPORT_EMAIL_USER || "support.clarior@gmail.com";
    const timeStr = new Date(booking.startTime).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });

    // Send to Student
    const studentMail = {
      from: `"Clarior Reminders" <${fromEmail}>`,
      to: student.email,
      subject: `Session Reminder: Starting in 10 minutes with ${senior.name} - Clarior`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #3b82f6, #2563eb); color: white; padding: 24px; text-align: center;">
            <h2 style="margin: 0; font-size: 22px;">Upcoming Session Reminder</h2>
          </div>
          <div style="padding: 24px;">
            <p>Hi <b>${student.name}</b>,</p>
            <p>This is a quick reminder that your guidance session with <b>${senior.name}</b> starts in <b>10 minutes (${timeStr} IST)</b>.</p>
            <p>Please log in and join the call room from your dashboard.</p>
            <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard" style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 15px;">Go to Dashboard</a>
          </div>
        </div>
      `
    };

    // Send to Senior / Mentor
    const seniorMail = {
      from: `"Clarior Reminders" <${fromEmail}>`,
      to: senior.email,
      subject: `Session Reminder: Starting in 10 minutes with ${student.name} - Clarior`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #3b82f6, #2563eb); color: white; padding: 24px; text-align: center;">
            <h2 style="margin: 0; font-size: 22px;">Upcoming Session Reminder</h2>
          </div>
          <div style="padding: 24px;">
            <p>Hi <b>${senior.name}</b>,</p>
            <p>This is a quick reminder that your guidance session with student <b>${student.name}</b> starts in <b>10 minutes (${timeStr} IST)</b>.</p>
            <p>Please log in and join the call to share your valuable perspective.</p>
            <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard" style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 15px;">Go to Dashboard</a>
          </div>
        </div>
      `
    };

    await transporter.sendMail(studentMail);
    await transporter.sendMail(seniorMail);
    return true;
  } catch (error) {
    console.error("[EMAIL] Reminder email failed:", error.message);
    return false;
  }
};

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

exports.sendMentorApplicationStatusEmail = async ({ email, name, mentorType = "senior", status, reason }) => {
  try {
    const transporter = getTransporter();
    if (!transporter || !email) return false;

    const fromEmail = process.env.SUPPORT_EMAIL_USER || "support.clarior@gmail.com";
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const roleTitle = mentorType === "alumni" ? "Alumni Mentor" : "College Senior";
    const isApproved = status === "approved";
    const safeName = escapeHtml(name || "Mentor");
    const safeReason = escapeHtml(reason || "Your application could not be verified at this time.");

    const mailOptions = {
      from: `"Clarior Verification" <${fromEmail}>`,
      to: email,
      subject: isApproved
        ? `Application Approved: Welcome as a Clarior ${roleTitle}`
        : `Application Update: Your Clarior ${roleTitle} Request`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background: ${isApproved ? "linear-gradient(135deg, #10b981, #059669)" : "linear-gradient(135deg, #ef4444, #dc2626)"}; color: white; padding: 24px; text-align: center;">
            <h2 style="margin: 0; font-size: 22px;">${isApproved ? `${roleTitle} Approved` : `${roleTitle} Application Update`}</h2>
          </div>
          <div style="padding: 24px;">
            <p>Hi <b>${safeName}</b>,</p>
            ${
              isApproved
                ? `<p>Congratulations! Your <b>${roleTitle}</b> application on Clarior has been reviewed and approved.</p>
                   <p>You can now log in to your Mentor Portal to set your availability slots and start guiding students.</p>
                   <a href="${frontendUrl}/dashboard" style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 12px;">Open Mentor Portal</a>`
                : `<p>Thank you for applying as a <b>${roleTitle}</b> on Clarior. Unfortunately, your application was not approved.</p>
                   <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 12px 16px; border-radius: 4px; margin: 16px 0;">
                     <b>Reason:</b> ${safeReason}
                   </div>
                   <p>You can review your details and re-apply anytime from your account.</p>`
            }
          </div>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error("[EMAIL] Mentor status email failed:", error.message);
    return false;
  }
};

exports.sendWithdrawStatusEmail = async ({ email, name, amount, upiId, status }) => {
  try {
    const transporter = getTransporter();
    if (!transporter || !email) return false;

    const fromEmail = process.env.SUPPORT_EMAIL_USER || "support.clarior@gmail.com";
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const isApproved = status === "approved";
    const safeName = escapeHtml(name || "Mentor");
    const safeUpi = escapeHtml(upiId || "your registered UPI ID");

    const mailOptions = {
      from: `"Clarior Payouts" <${fromEmail}>`,
      to: email,
      subject: isApproved
        ? `Payout Processed: Rs. ${amount} sent to ${upiId || "your UPI"} - Clarior`
        : `Withdrawal Request Rejected: Rs. ${amount} refunded - Clarior`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background: ${isApproved ? "linear-gradient(135deg, #10b981, #059669)" : "linear-gradient(135deg, #f59e0b, #d97706)"}; color: white; padding: 24px; text-align: center;">
            <h2 style="margin: 0; font-size: 22px;">${isApproved ? "UPI Payout Approved" : "Withdrawal Request Rejected"}</h2>
          </div>
          <div style="padding: 24px;">
            <p>Hi <b>${safeName}</b>,</p>
            ${
              isApproved
                ? `<p>Your withdrawal request of <b>Rs. ${amount}</b> has been approved and processed to UPI ID: <b>${safeUpi}</b>.</p>`
                : `<p>Your withdrawal request of <b>Rs. ${amount}</b> was rejected. The reserved amount has been refunded back to your Clarior available balance.</p>`
            }
            <a href="${frontendUrl}/dashboard?tab=requests" style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 12px;">View Payouts</a>
          </div>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error("[EMAIL] Withdraw status email failed:", error.message);
    return false;
  }
};

exports.sendWelcomeEmail = async ({ email, name }) => {
  try {
    const transporter = getTransporter();
    if (!transporter || !email) return false;

    const fromEmail = process.env.SUPPORT_EMAIL_USER || "support.clarior@gmail.com";
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const safeName = escapeHtml(name || "there");

    const mailOptions = {
      from: `"Clarior" <${fromEmail}>`,
      to: email,
      subject: "Welcome to Clarior - Direct 1:1 College & Career Mentorship",
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #2563eb, #4f46e5); color: white; padding: 24px; text-align: center;">
            <h2 style="margin: 0; font-size: 22px;">Welcome to Clarior</h2>
          </div>
          <div style="padding: 24px;">
            <p>Hi <b>${safeName}</b>,</p>
            <p>Your Clarior account is ready. You can now explore verified college seniors and working alumni mentors for 1:1 guidance calls.</p>
            <a href="${frontendUrl}/explore" style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 12px;">Explore Mentors</a>
          </div>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error("[EMAIL] Welcome email failed:", error.message);
    return false;
  }
};

exports.sendOtpEmail = async ({ email, name, otp, purpose = "verification" }) => {
  try {
    const transporter = getTransporter();
    if (!transporter || !email) return false;

    const fromEmail = process.env.SUPPORT_EMAIL_USER || "support.clarior@gmail.com";
    const safeName = escapeHtml(name || "there");
    const safeOtp = escapeHtml(otp);
    const isReset = purpose === "password-reset";

    const mailOptions = {
      from: `"Clarior Security" <${fromEmail}>`,
      to: email,
      subject: isReset ? "Your Clarior Password Reset OTP" : "Verify Your Email - Clarior OTP",
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #2563eb, #1d4ed8); color: white; padding: 24px; text-align: center;">
            <h2 style="margin: 0; font-size: 22px;">${isReset ? "Password Reset Code" : "Email Verification Code"}</h2>
          </div>
          <div style="padding: 24px;">
            <p>Hi <b>${safeName}</b>,</p>
            <p>${isReset ? "Use the OTP below to reset your Clarior password:" : "Use the OTP below to verify your email address on Clarior:"}</p>
            <div style="margin: 20px 0; padding: 16px; background: #f8fafc; border: 1px dashed #94a3b8; border-radius: 8px; text-align: center; font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #0f172a;">
              ${safeOtp}
            </div>
            <p style="font-size: 13px; color: #64748b;">This code expires in 10 minutes. If you did not request this, you can safely ignore this email.</p>
          </div>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error("[EMAIL] OTP email failed:", error.message);
    return false;
  }
};
