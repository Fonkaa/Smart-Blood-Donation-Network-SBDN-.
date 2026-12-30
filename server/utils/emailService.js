import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Unified secure transporter configuration
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: Number(process.env.EMAIL_PORT) || 465,
  secure: true, // true for port 465, false for 587
  family: 4,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  tls: {
    rejectUnauthorized: false
  }
});

// 1. Send Password Reset OTP Email
export const sendOTPEmail = async (email, otpCode) => {
  try {
    const mailOptions = {
      from: `"Smart Blood Donation Network" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Password Recovery OTP Code',
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f8fafc; border-radius: 10px;">
          <h2 style="color: #dc2626;">Password Reset Request</h2>
          <p>You requested to reset your password for your Smart Blood Donation account.</p>
          <p>Your 6-digit verification code is:</p>
          <div style="font-size: 24px; font-weight: bold; background: #fee2e2; color: #dc2626; padding: 10px 20px; display: inline-block; border-radius: 8px; letter-spacing: 4px;">
            ${otpCode}
          </div>
          <p style="margin-top: 20px; font-size: 12px; color: #64748b;">This code is valid for 10 minutes. If you did not request this, please ignore this email.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Nodemailer OTP Error Details:', error);
    return false;
  }
};

// 2. Send Emergency Alert Email to Donors
export const sendEmergencyAlertEmail = async (donorEmail, donorName, hospitalName, bloodGroup, unitsNeeded, location) => {
  try {
    if (!process.env.EMAIL_USER) {
      console.log(`[Email Mock] Emergency alert simulated for ${donorEmail}`);
      return;
    }

    await transporter.sendMail({
      from: `"Smart Blood Donation Network" <${process.env.EMAIL_USER}>`,
      to: donorEmail,
      subject: `🚨 URGENT: Blood Needed (${bloodGroup}) at ${hospitalName}`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #1e293b;">
          <h2 style="color: #dc2626;">Emergency Blood Request Broadcast</h2>
          <p>Hello <b>${donorName}</b>,</p>
          <p>A network hospital has flagged an urgent need for your blood group type.</p>
          <div style="background: #fef2f2; border-left: 4px solid #dc2626; padding: 15px; margin: 20px 0;">
            <p style="margin: 5px 0;"><b>Hospital:</b> ${hospitalName}</p>
            <p style="margin: 5px 0;"><b>Blood Group Required:</b> <span style="color: #dc2626; font-size: 16px; font-weight: bold;">${bloodGroup}</span></p>
            <p style="margin: 5px 0;"><b>Units Needed:</b> ${unitsNeeded} Unit(s)</p>
            <p style="margin: 5px 0;"><b>Location / Ward:</b> ${location}</p>
          </div>
          <p>Please log in to your SBDN Donor Dashboard immediately to confirm your availability and save a life!</p>
          <p style="font-size: 12px; color: #64748b; margin-top: 30px;">Smart Blood Donation Network (SBDN) Automated Dispatcher</p>
        </div>
      `,
    });
    console.log(`📧 Emergency email notification sent successfully to ${donorEmail}`);
  } catch (err) {
    console.error('Failed to send emergency email alert:', err);
  }
};