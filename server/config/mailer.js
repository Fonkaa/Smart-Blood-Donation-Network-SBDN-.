import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: process.env.EMAIL_PORT || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export const sendOTPEmail = async (toEmail, otpCode) => {
  try {
    await transporter.sendMail({
      from: '"SBDN Enterprise Security" <no-reply@sbdn.org>',
      to: toEmail,
      subject: '🔐 Your SBDN Password Reset OTP Code',
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #1e293b; max-width: 500px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px;">
          <h2 style="color: #dc2626; text-align: center;">SBDN Security Verification</h2>
          <p>You requested a password reset for your Smart Blood Donation Network account.</p>
          <p>Please use the following 6-digit verification OTP code. This code is valid for 10 minutes:</p>
          <div style="background: #f1f5f9; padding: 15px; text-align: center; font-size: 28px; font-weight: black; letter-spacing: 6px; color: #0f172a; border-radius: 8px; margin: 20px 0;">
            ${otpCode}
          </div>
          <p style="font-size: 11px; color: #64748b; text-align: center;">If you did not request this, please ignore this email.</p>
        </div>
      `,
    });
    return true;
  } catch (err) {
    console.error('Email sending error:', err);
    return false;
  }
};