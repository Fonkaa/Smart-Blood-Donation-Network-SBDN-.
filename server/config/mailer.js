import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: 465, // 👉 Switched from 587 to 465 to bypass port blocks
  secure: true, // 👉 Must be true for port 465
  family: 4, 
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  tls: {
    rejectUnauthorized: false
  }
});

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
    console.error('Nodemailer Error Details:', error);
    return false;
  }
};