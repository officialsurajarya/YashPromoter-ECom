import nodemailer from 'nodemailer';

export const isMailerConfigured = () => {
  return Boolean(
    process.env.EMAIL_HOST &&
      process.env.EMAIL_USER &&
      process.env.EMAIL_PASS &&
      !process.env.EMAIL_USER.includes('your_email')
  );
};

const createTransporter = () => {
  if (!isMailerConfigured()) return null;
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: Number(process.env.EMAIL_PORT) === 465,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

export const sendEmail = async ({ to, subject, html, text }) => {
  const transporter = createTransporter();
  if (!transporter) {
    if (process.env.NODE_ENV !== 'test') {
      console.log(`[Mailer skipped - SMTP not configured] To: ${to} | Subject: ${subject}`);
    }
    return { sent: false, reason: 'SMTP not configured' };
  }

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || `"YashPromoter Store" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    text,
    html,
  });
  return { sent: true, messageId: info.messageId };
};

export const emailTemplates = {
  verifyEmail: (name, verifyUrl) => ({
    subject: 'Verify your YashPromoter account',
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="color:#0f172a;margin-top:0;">Welcome to YashPromoter, ${name}!</h2>
        <p style="color:#475569;line-height:1.6;">Please verify your email address to activate your account and manage your orders.</p>
        <a href="${verifyUrl}" style="display:inline-block;background:#2563eb;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;margin:16px 0;">Verify Email Address</a>
        <p style="color:#64748b;font-size:13px;">If you did not create this account, you can safely ignore this email.</p>
      </div>
    `,
  }),
  resetPassword: (name, resetUrl) => ({
    subject: 'Reset your YashPromoter password',
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="color:#0f172a;margin-top:0;">Password Reset Request</h2>
        <p style="color:#475569;line-height:1.6;">Hi ${name}, click the button below to set a new password. This link expires in 30 minutes.</p>
        <a href="${resetUrl}" style="display:inline-block;background:#2563eb;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;margin:16px 0;">Reset Password</a>
        <p style="color:#64748b;font-size:13px;">If you didn't request this, no action is needed.</p>
      </div>
    `,
  }),
  orderConfirmation: (order) => ({
    subject: `Order Confirmed: ${order.orderNumber} | YashPromoter`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="color:#0f172a;margin-top:0;">Thank you for your order!</h2>
        <p style="color:#475569;">Order <strong>${order.orderNumber}</strong> has been placed.</p>
        <p style="color:#0f172a;font-size:18px;font-weight:700;">Total: ₹${order.totalAmount.toLocaleString('en-IN')}</p>
        <p style="color:#475569;">Payment Method: ${order.paymentMethod} (${order.paymentStatus})</p>
        <p style="color:#64748b;font-size:13px;">You can track your order anytime using your Order ID on YashPromoter.</p>
      </div>
    `,
  }),
};
