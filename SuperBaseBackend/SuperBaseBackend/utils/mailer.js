import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  pool: true,
  maxConnections: 5,
  maxMessages: 100,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  connectionTimeout: 15000,
  greetingTimeout: 15000,
  socketTimeout: 20000,
});

export const sendMail = ({ to, toName, subject, text, html, attachments = [], replyTo }) =>
  transporter.sendMail({
    from: process.env.MAIL_FROM || `"AsaMaria Legal" <${process.env.SMTP_USER}>`,
    to: toName ? `"${toName.replace(/"/g, '')}" <${to}>` : to,
    replyTo,
    subject,
    text,
    ...(html ? { html } : {}),
    attachments,
  });