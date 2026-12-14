import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_SECURE === 'true', // false for TLS 587, true for SSL 465
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  tls: {
    rejectUnauthorized: false, // Helps prevent self-signed certificate blocks in local Dev
  },
});

export const sendMail = ({ to, toName, subject, text, attachments = [], replyTo }) =>
  transporter.sendMail({
    from: process.env.MAIL_FROM || `"AsaMaria Legal" <${process.env.SMTP_USER}>`,
    to: toName ? `"${toName.replace(/"/g, '')}" <${to}>` : to,
    replyTo,
    subject,
    text,
    attachments,
  });