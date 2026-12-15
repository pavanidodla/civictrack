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
    resolvedAt: { type: Date, default: null }, // lets us compute real resolution time
  },
  { timestamps: true }
);

issueSchema.index({ status: 1, category: 1 });
issueSchema.index({ reportedBy: 1 });
issueSchema.index({ assignedDepartment: 1 });
issueSchema.index({ createdAt: -1 });

export default mongoose.model('Issue', issueSchema);
