import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: '192.178.223.109', // direct IPv4 from your Test-NetConnection
  port: 465,
  secure: true,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  tls: {
    servername: 'smtp.gmail.com', // required for Gmail's SSL certificate
    rejectUnauthorized: false,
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