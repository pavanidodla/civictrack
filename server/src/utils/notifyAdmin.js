import { sendMail } from './mailer.js';
import { buildEmail } from './notify.js';

// Fire-and-forget admin notification about newly auto-assigned complaints.
// Errors are logged but never block the complaint submission flow.
export const notifyAdmin = async (issue, status, extra = {}) => {
  try {
    const email = buildEmail(issue, status, extra);
    await sendMail({
      to: process.env.ADMIN_EMAIL || 'admin@civictrack.com',
      ...email,
    });
  } catch (err) {
    console.error('Failed to notify admin about auto-assigned complaint:', err.message);
  }
};