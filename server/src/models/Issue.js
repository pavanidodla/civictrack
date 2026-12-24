import mongoose from 'mongoose';
import { CATEGORIES, STATUSES, PRIORITIES } from '../utils/constants.js';

const imageSchema = new mongoose.Schema({ url: String, publicId: String }, { _id: false });

const issueSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, minlength: [5, 'Title must be at least 5 characters'], maxlength: [100, 'Title cannot exceed 100 characters'] },
    description: { type: String, required: [true, 'Description is required'], trim: true, minlength: [10, 'Description must be at least 10 characters'], maxlength: [1000, 'Description cannot exceed 1000 characters'] },
    category: { type: String, required: [true, 'Category is required'], enum: { values: CATEGORIES, message: 'Invalid category' } },
    image: { type: imageSchema, default: null },
    location: { type: String, required: [true, 'Location is required'], trim: true, maxlength: 250 },
    area: { type: String, trim: true, default: '' }, // locality, used for "frequently reported areas"
    latitude: { type: Number, required: [true, 'Latitude is required'], min: -90, max: 90 },
    longitude: { type: Number, required: [true, 'Longitude is required'], min: -180, max: 180 },
    status: { type: String, enum: STATUSES, default: 'Submitted' },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignedDepartment: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
    assignedOfficer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: Date, default: null },
    votes: [{ _id: false, user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, fixed: Boolean }],
    visit: { stage: String, at: Date },
    supporters: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    dueAt: { type: Date, default: null },
    escalated: { type: Boolean, default: false },
    confirmedAt: { type: Date, default: null },
    rating: { type: Number, min: 1, max: 5 }, // lets us compute real resolution time
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

// Higher score = handle first: severity + public support + age (+ overdue bonus)
issueSchema.virtual('score').get(function () {
  const severity = { Low: 10, Medium: 20, High: 35, Critical: 50 }[this.priority] || 0;
  const days = this.createdAt ? Math.floor((Date.now() - this.createdAt) / 86400000) : 0;
  return severity + (this.supporters?.length || 0) * 5 + days + (this.escalated ? 20 : 0);
});

issueSchema.index({ status: 1, category: 1 });
issueSchema.index({ reportedBy: 1 });
issueSchema.index({ assignedDepartment: 1 });
issueSchema.index({ createdAt: -1 });

export default mongoose.model('Issue', issueSchema);