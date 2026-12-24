import Issue from '../models/Issue.js';
import IssueUpdate from '../models/IssueUpdate.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { notifyStatusChange } from '../utils/notify.js';
import { sendMail } from '../utils/mailer.js';
import { dueDate } from '../utils/sla.js';

const mine = (user) => ({ $or: [{ reportedBy: user._id }, { supporters: user._id }] });

// Resolved complaints this citizen still has to verify
export const toVerify = asyncHandler(async (req, res) => {
  const data = await Issue.find({ ...mine(req.user), status: 'Resolved', confirmedAt: null, 'votes.user': { $ne: req.user._id } }).select('title location').limit(10);
  res.json({ success: true, data });
});

// Reporter saying "not fixed", or two supporters, reopens the complaint
export const verify = asyncHandler(async (req, res) => {
  const fixed = req.body.fixed === true;
  const issue = await Issue.findOneAndUpdate(
    { _id: req.params.id, ...mine(req.user), status: 'Resolved', confirmedAt: null, 'votes.user': { $ne: req.user._id } },
    { $push: { votes: { user: req.user._id, fixed } } },
    { new: true }
  );
  if (!issue) throw new ApiError(400, 'You cannot verify this complaint');
  const isReporter = issue.reportedBy.equals(req.user._id);
  const reopen = !fixed && (isReporter || issue.votes.filter((v) => !v.fixed).length >= 2);
  if (reopen) {
    Object.assign(issue, { status: 'Reopened', resolvedAt: null, escalated: false, dueAt: dueDate(issue.category), visit: undefined });
    await issue.save();
    const comment = 'Reopened after citizen verification: not fixed';
    await IssueUpdate.create({ issueId: issue._id, updatedBy: req.user._id, previousStatus: 'Resolved', newStatus: 'Reopened', comment });
    await issue.populate('reportedBy', 'name email');
    notifyStatusChange(issue, { status: 'Reopened', comment });
  }
  res.json({ success: true, reopened: reopen });
});

const metres = (a, b, c, d) => {
  const r = Math.PI / 180;
  const x = (d - b) * r * Math.cos(((a + c) / 2) * r);
  return Math.hypot(x, (c - a) * r) * 6371000;
};

const STAGES = ['On the way', 'Reached site', 'Work started'];

export const visit = asyncHandler(async (req, res) => {
  const { stage, lat, lng } = req.body;
  const issue = await Issue.findById(req.params.id);
  if (!issue) throw new ApiError(404, 'Complaint not found');
  const allowed = issue.assignedOfficer?.equals(req.user._id) || issue.assignedDepartment?.equals(req.user.department?._id ?? req.user.department);
  if (!allowed) throw new ApiError(403, 'This complaint is not assigned to you');
  if (!['Assigned', 'In Progress', 'Reopened'].includes(issue.status)) throw new ApiError(400, 'This complaint is not open for a visit');
  if (!STAGES.includes(stage) || STAGES.indexOf(stage) !== STAGES.indexOf(issue.visit?.stage) + 1) throw new ApiError(400, 'Update the visit stages in order');
  if (stage === 'Reached site') {
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || metres(lat, lng, issue.latitude, issue.longitude) > 200)
      throw new ApiError(400, 'You must be within 200 m of the site');
  }
  const previousStatus = issue.status;
  issue.visit = { stage, at: new Date() };
  issue.assignedOfficer ||= req.user._id;
  if (stage === 'Work started') issue.status = 'In Progress';
  await issue.save();
  await IssueUpdate.create({ issueId: issue._id, updatedBy: req.user._id, previousStatus, newStatus: issue.status, comment: `Officer: ${stage}` });
  await issue.populate('reportedBy', 'name email');
  sendMail({ to: issue.reportedBy?.email, subject: `CivicTrack: ${stage} - ${issue.title}`, text: `Update on your complaint "${issue.title}": ${stage}.` });
  res.json({ success: true });
});