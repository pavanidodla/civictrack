import nodemailer from 'nodemailer';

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

// Never throws: a failed email must not break the complaint workflow.
export const sendMail = async ({ to, subject, text, html }) => {
  if (!to) return;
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