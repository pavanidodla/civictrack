import Issue from '../models/Issue.js';
import IssueUpdate from '../models/IssueUpdate.js';
import Department from '../models/Department.js';
import Category from '../models/Category.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { CATEGORIES, STATUSES, PRIORITIES, ASSIGNABLE_STATUSES, ROLE_TRANSITIONS } from '../utils/constants.js';
import { cloudinaryEnabled, uploadBuffer, deleteImage } from '../config/cloudinary.js';
import { notifySubmitted, notifyStatusChange } from '../utils/notify.js';
import { notifyAdmin } from '../utils/notifyAdmin.js';

import { dueDate, OPEN } from '../utils/sla.js';

const POPULATE = [
  { path: 'reportedBy', select: 'name email' },
  { path: 'assignedDepartment', select: 'departmentName' },
  { path: 'assignedOfficer', select: 'name email' },
];

const idOf = (v) => (v?._id ?? v)?.toString();

const scopeFilter = (user) => {
  if (user.role === 'admin') return {};
  if (user.role === 'officer') return { $or: [{ assignedDepartment: user.department }, { assignedOfficer: user._id }] };
  return { reportedBy: user._id };
};

const canAccess = (issue, user) => {
  if (user.role === 'admin') return true;
  if (user.role === 'citizen') return idOf(issue.reportedBy) === user._id.toString();
  return idOf(issue.assignedDepartment) === idOf(user.department) || idOf(issue.assignedOfficer) === user._id.toString();
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildFilter = (query, base = {}) => {
  const conds = [];
  if (Object.keys(base).length) conds.push(base);
  if (query.status) conds.push({ status: query.status });
  if (query.category) conds.push({ category: query.category });
  if (query.priority) conds.push({ priority: query.priority });
  if (query.search?.trim()) {
    const rx = new RegExp(escapeRegex(query.search.trim()), 'i');
    conds.push({ $or: [{ title: rx }, { description: rx }, { location: rx }, { area: rx }] });
  }
  return conds.length ? { $and: conds } : {};
};

const uploadFiles = async (files = []) => {
  if (!files.length) return [];
  if (!cloudinaryEnabled()) {
    console.warn('Cloudinary is not configured - image upload skipped');
    return [];
  }
  return Promise.all(files.map((f) => uploadBuffer(f.buffer)));
};

const validateIssue = (b, partial = false) => {
  const errors = [];
  const has = (k) => b[k] !== undefined;
  const str = (k) => (b[k] ?? '').toString().trim();
  const check = (k, ok, message) => {
    if ((!partial || has(k)) && !ok) errors.push({ field: k, message });
  };
  const lat = Number(b.latitude);
  const lng = Number(b.longitude);
  check('title', str('title').length >= 5 && str('title').length <= 100, 'Title must be 5-100 characters');
  check('description', str('description').length >= 10 && str('description').length <= 1000, 'Description must be 10-1000 characters');
  check('category', CATEGORIES.includes(b.category), 'Select a valid category');
  check('location', str('location').length > 0, 'Location is required');
  check('latitude', str('latitude') !== '' && Number.isFinite(lat) && lat >= -90 && lat <= 90, 'A valid latitude is required');
  check('longitude', str('longitude') !== '' && Number.isFinite(lng) && lng >= -180 && lng <= 180, 'A valid longitude is required');
  if (errors.length) throw new ApiError(400, 'Validation failed', errors);
};

const getAutoDepartment = async (category) => {
  const mapping = await Category.findOne({ categoryName: category });
  return mapping?.departmentId ?? null;
};

const loadIssue = async (id, user) => {
  const issue = await Issue.findById(id);
  if (!issue) throw new ApiError(404, 'Complaint not found');
  if (!canAccess(issue, user)) throw new ApiError(403, 'You do not have access to this complaint');
  return issue;
};

// POST /api/issues  (citizen)
export const createIssue = asyncHandler(async (req, res) => {
  validateIssue(req.body);
  const { title, description, category, location, area = '', latitude, longitude, priority = 'Medium' } = req.body;
  const autoDept = await getAutoDepartment(category);
  const autoStatus = autoDept ? 'Assigned' : 'Submitted';

  const imageFiles = req.file ? [req.file] : [];
  const [image = null] = await uploadFiles(imageFiles);

  const issue = await Issue.create({
    title,
    description,
    category,
    location,
    area,
    latitude,
    longitude,
    priority,
    image,
    reportedBy: req.user._id,
    assignedDepartment: autoDept,
    status: autoStatus,
    dueAt: dueDate(category),
  });
  await IssueUpdate.create({ issueId: issue._id, updatedBy: req.user._id, newStatus: autoStatus, comment: autoDept ? `Auto-assigned based on category "${category}"` : 'Complaint submitted' });
  const created = await issue.populate(POPULATE);
  notifySubmitted(created); // email the citizen (does not delay the response)
  if (autoDept) notifyStatusChange(created, { status: 'Assigned' });
  if (autoDept) {
    notifyAdmin(created, autoStatus, { comment: 'Auto-assigned based on category' });
  }
  res.status(201).json({ success: true, data: created });
});

const listIssues = (base) =>
  asyncHandler(async (req, res) => {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);
    const filter = buildFilter(req.query, base(req.user));
    const [data, total] = await Promise.all([
      Issue.find(filter).populate(POPULATE).sort('-createdAt').skip((page - 1) * limit).limit(limit),
      Issue.countDocuments(filter),
    ]);
    res.json({ success: true, data, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } });
  });

// GET /api/issues  (role-scoped)
export const getIssues = listIssues(scopeFilter);
// GET /api/issues/my-issues  (citizen)
export const getMyIssues = listIssues((user) => ({ reportedBy: user._id }));

// GET /api/issues/map  - lightweight list for the map
export const getMapIssues = asyncHandler(async (req, res) => {
  const filter = buildFilter({ status: req.query.status, category: req.query.category }, scopeFilter(req.user));
  const data = await Issue.find(filter).select('title category status priority location latitude longitude').sort('-createdAt').limit(500);
  res.json({ success: true, data });
});

// GET /api/issues/stats  - everything computed from MongoDB with one aggregation
export const getStats = asyncHandler(async (req, res) => {
  const [facet] = await Issue.aggregate([
    { $match: scopeFilter(req.user) },
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        byCategory: [{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }],
        byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
        topAreas: [
          { $match: { area: { $nin: [null, ''] } } },
          { $group: { _id: '$area', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 6 },
        ],
        trend: [
          { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, count: { $sum: 1 } } },
          { $sort: { _id: -1 } },
          { $limit: 6 },
          { $sort: { _id: 1 } },
        ],
        departments: [
          { $match: { assignedDepartment: { $ne: null } } },
          {
            $group: {
              _id: '$assignedDepartment',
              total: { $sum: 1 },
              resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
              avgMs: { $avg: { $cond: [{ $ne: ['$resolvedAt', null] }, { $subtract: ['$resolvedAt', '$createdAt'] }, null] } },
            },
          },
          { $lookup: { from: 'departments', localField: '_id', foreignField: '_id', as: 'dept' } },
          {
            $project: {
              _id: 0,
              name: { $arrayElemAt: ['$dept.departmentName', 0] },
              total: 1,
              resolved: 1,
              avgResolutionHours: { $round: [{ $divide: ['$avgMs', 3600000] }, 1] },
            },
          },
          { $sort: { total: -1 } },
        ],
      },
    },
  ]);

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  facet.byStatus.forEach((r) => (byStatus[r._id] = r.count));
  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
  const rename = (rows) => rows.map((r) => ({ name: r._id, count: r.count }));

  res.json({
    success: true,
    data: {
      total,
      byStatus,
      byCategory: rename(facet.byCategory),
      byPriority: rename(facet.byPriority),
      topAreas: rename(facet.topAreas),
      trend: rename(facet.trend),
      departments: facet.departments,
    },
  });
});

// GET /api/issues/updates/recent  (citizen) - latest status changes on my complaints
export const getRecentUpdates = asyncHandler(async (req, res) => {
  const ids = await Issue.find({ reportedBy: req.user._id }).distinct('_id');
  const data = await IssueUpdate.find({ issueId: { $in: ids }, updatedBy: { $ne: req.user._id } })
    .sort('-createdAt')
    .limit(6)
    .populate('issueId', 'title')
    .populate('updatedBy', 'name role');
  res.json({ success: true, data });
});

// GET /api/issues/:id
export const getIssue = asyncHandler(async (req, res) => {
  const issue = await loadIssue(req.params.id, req.user);
  res.json({ success: true, data: await issue.populate(POPULATE) });
});

// GET /api/issues/:id/timeline
export const getTimeline = asyncHandler(async (req, res) => {
  await loadIssue(req.params.id, req.user);
  const data = await IssueUpdate.find({ issueId: req.params.id }).sort('createdAt').populate('updatedBy', 'name role');
  res.json({ success: true, data });
});

// PUT /api/issues/:id  (owner, only while Submitted)
export const updateIssue = asyncHandler(async (req, res) => {
  const issue = await loadIssue(req.params.id, req.user);
  if (idOf(issue.reportedBy) !== req.user._id.toString()) throw new ApiError(403, 'Only the reporter can edit this complaint');
  if (issue.status !== 'Submitted') throw new ApiError(400, 'A complaint can only be edited while it is still Submitted');

  validateIssue(req.body, true);
  ['title', 'description', 'category', 'location', 'area', 'latitude', 'longitude'].forEach((k) => {
    if (req.body[k] !== undefined) issue[k] = req.body[k];
  });
  if (req.file) {
    const [image] = await uploadFiles([req.file]);
    if (image) {
      await deleteImage(issue.image?.publicId);
      issue.image = image;
    }
  }
  await issue.save();
  res.json({ success: true, data: await issue.populate(POPULATE) });
});

// DELETE /api/issues/:id  (owner while Submitted, or admin)
export const deleteIssue = asyncHandler(async (req, res) => {
  const issue = await loadIssue(req.params.id, req.user);
  const isOwner = idOf(issue.reportedBy) === req.user._id.toString();
  if (req.user.role === 'officer') throw new ApiError(403, 'Officers cannot delete complaints');
  if (req.user.role === 'citizen' && (!isOwner || issue.status !== 'Submitted'))
    throw new ApiError(403, 'You can only delete your own complaint while it is still Submitted');

  const updates = await IssueUpdate.find({ issueId: issue._id });
  await Promise.all([
    deleteImage(issue.image?.publicId),
    ...updates.flatMap((u) => u.images.map((i) => deleteImage(i.publicId))),
  ]);
  await IssueUpdate.deleteMany({ issueId: issue._id });
  await issue.deleteOne();
  res.json({ success: true, message: 'Complaint deleted' });
});

// PATCH /api/issues/:id/status
export const updateStatus = asyncHandler(async (req, res) => {
  const { status, comment = '' } = req.body;
  const issue = await loadIssue(req.params.id, req.user);

  if (!STATUSES.includes(status)) throw new ApiError(400, 'Invalid status');
  const allowed = ROLE_TRANSITIONS[req.user.role]?.[issue.status] || [];
  if (!allowed.includes(status)) throw new ApiError(400, `You cannot change a complaint from "${issue.status}" to "${status}"`);
  if (['Rejected', 'Reopened'].includes(status) && !comment.trim()) throw new ApiError(400, `A comment is required when marking a complaint as ${status}`);

  if (status === 'Resolved' && cloudinaryEnabled() && !req.files?.length) throw new ApiError(400, 'Attach an "after" photo as proof of resolution');
  const images = await uploadFiles(req.files);
  const previousStatus = issue.status;

  issue.status = status;
  if (status === 'Resolved') issue.resolvedAt = new Date();
  if (status === 'Resolved') Object.assign(issue, { confirmedAt: null, votes: [] });
  if (status === 'Reopened') issue.visit = undefined;
  if (status === 'Reopened') Object.assign(issue, { resolvedAt: null, confirmedAt: null, rating: undefined, escalated: false, dueAt: dueDate(issue.category) });
  if (req.user.role === 'officer' && !issue.assignedOfficer) issue.assignedOfficer = req.user._id; // officer claims it
  await issue.save();

  await IssueUpdate.create({ issueId: issue._id, updatedBy: req.user._id, previousStatus, newStatus: status, comment, images });
  const updated = await issue.populate(POPULATE);
  notifyStatusChange(updated, { status, comment, images }); // email the citizen
  res.json({ success: true, data: updated });
});

// PATCH /api/issues/:id/assign  (admin)
export const assignIssue = asyncHandler(async (req, res) => {
  const { departmentId, officerId, priority, comment = '' } = req.body;
  const issue = await Issue.findById(req.params.id);
  if (!issue) throw new ApiError(404, 'Complaint not found');
  if (!ASSIGNABLE_STATUSES.includes(issue.status)) throw new ApiError(400, `A complaint that is "${issue.status}" cannot be assigned`);

  const department = departmentId && (await Department.findById(departmentId));
  if (!department) throw new ApiError(400, 'A valid department is required');

  let officer = null;
  if (officerId) {
    officer = await User.findOne({ _id: officerId, role: 'officer', department: department._id });
    if (!officer) throw new ApiError(400, 'Selected officer does not belong to this department');
  }
  if (priority !== undefined && priority !== '' && !PRIORITIES.includes(priority)) throw new ApiError(400, 'Invalid priority');

  const previousStatus = issue.status;
  issue.assignedDepartment = department._id;
  issue.assignedOfficer = officer?._id ?? null;
  if (priority) issue.priority = priority;
  issue.status = 'Assigned';
  await issue.save();

  const note = `Assigned to ${department.departmentName}${officer ? ` (${officer.name})` : ''}${comment.trim() ? `. ${comment.trim()}` : ''}`;
  await IssueUpdate.create({ issueId: issue._id, updatedBy: req.user._id, previousStatus, newStatus: 'Assigned', comment: note });
  const updated = await issue.populate(POPULATE);
  notifyStatusChange(updated, { status: 'Assigned', comment: comment.trim() }); // email the citizen
  res.json({ success: true, data: updated });
});

// GET /api/issues/nearby - open complaints of the same category within about 200 m
export const getNearby = asyncHandler(async (req, res) => {
  const { category } = req.query;
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!CATEGORIES.includes(category) || !Number.isFinite(lat) || !Number.isFinite(lng)) throw new ApiError(400, 'Category and location are required');
  const near = (v) => ({ $gte: v - 0.002, $lte: v + 0.002 });
  const data = await Issue.find({ category, status: { $in: OPEN }, latitude: near(lat), longitude: near(lng), reportedBy: { $ne: req.user._id } }).limit(5);
  res.json({ success: true, data: data.map((i) => ({ _id: i._id, title: i.title, location: i.location, status: i.status, supporters: i.supporters.length, supported: i.supporters.some((s) => s.equals(req.user._id)) })) });
});

// POST /api/issues/:id/support
export const supportIssue = asyncHandler(async (req, res) => {
  const issue = await Issue.findOneAndUpdate({ _id: req.params.id, status: { $in: OPEN }, reportedBy: { $ne: req.user._id } }, { $addToSet: { supporters: req.user._id } }, { new: true });
  if (!issue) throw new ApiError(400, 'This complaint cannot be supported');
  res.json({ success: true, supporters: issue.supporters.length });
});

// PATCH /api/issues/:id/confirm - reporter accepts the fix and rates it
export const confirmFix = asyncHandler(async (req, res) => {
  const issue = await loadIssue(req.params.id, req.user);
  const rating = Number(req.body.rating);
  if (issue.status !== 'Resolved' || !Number.isInteger(rating) || rating < 1 || rating > 5) throw new ApiError(400, 'Rate a resolved complaint from 1 to 5');
  Object.assign(issue, { rating, confirmedAt: new Date() });
  await issue.save();
  res.json({ success: true });
});

// GET /api/issues/queue - open complaints ordered by priority score
export const getQueue = asyncHandler(async (req, res) => {
  const all = await Issue.find({ $and: [scopeFilter(req.user), { status: { $in: OPEN } }] });
  res.json({ success: true, data: all.sort((a, b) => b.score - a.score).slice(0, 5) });
});