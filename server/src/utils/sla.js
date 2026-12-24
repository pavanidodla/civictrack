import Issue from '../models/Issue.js';
import { sendMail } from './mailer.js';

// Days allowed to resolve each category
const DAYS = { 'Roads and potholes': 7, 'Water supply and leakage': 2, 'Waste management': 2, Streetlights: 3, 'Drainage and sanitation': 3, 'Public infrastructure': 14, 'Other civic issues': 10 };
export const dueDate = (category) => new Date(Date.now() + (DAYS[category] || 7) * 86400000);
export const OPEN = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Reopened'];

export const escalateOverdue = async () => {
  const late = await Issue.find({ status: { $in: OPEN }, escalated: false, dueAt: { $ne: null, $lt: new Date() } });
  for (const issue of late) {
    issue.escalated = true;
    issue.priority = 'Critical';
    await issue.save();
    await sendMail({ to: process.env.ADMIN_EMAIL, subject: `CivicTrack overdue: ${issue.title}`, text: `This complaint missed its deadline: ${issue.title} (${issue.location})` });
  }
};