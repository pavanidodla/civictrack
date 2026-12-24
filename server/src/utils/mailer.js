import nodemailer from 'nodemailer';
import MailComposer from 'nodemailer/lib/mail-composer/index.js';

let transporter;
const configured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const getTransporter = () => {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 465;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465, // 465 = SSL, 587 = STARTTLS
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
};

const sendViaGmail = async (mail) => {
  const auth = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      client_id: process.env.GMAIL_CLIENT_ID,
      client_secret: process.env.GMAIL_CLIENT_SECRET,
      refresh_token: process.env.GMAIL_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });
  const { access_token, error } = await auth.json();
  if (!access_token) throw new Error(`Google sign-in failed: ${error}`);

  const from = process.env.MAIL_FROM || 'CivicTrack <civictrack.demo@gmail.com>';
  const message = await new MailComposer({ from, ...mail }).compile().build();
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${access_token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw: message.toString('base64url') }),
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
};

// Never throws: a failed email must not break the complaint workflow.
export const sendMail = async ({ to, subject, text, html }) => {
  if (!to) return;
  // Gmail API over HTTPS: works on Render's free plan and sends from your Gmail address
  if (process.env.GMAIL_REFRESH_TOKEN) {
    try {
      await sendViaGmail({ to, subject, text, html });
      console.log(`Email sent to ${to}: ${subject}`);
    } catch (err) {
      console.error(`Email to ${to} failed:`, err.message);
    }
    return;
  }
  if (!configured()) {
    if (process.env.NODE_ENV !== 'test') console.log(`[email not sent - SMTP is not configured] To: ${to} | ${subject}`);
    return;
  }
  try {
    await getTransporter().sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text, html });
    console.log(`Email sent to ${to}: ${subject}`);
  } catch (err) {
    console.error(`Email to ${to} failed:`, err.message);
  }
};