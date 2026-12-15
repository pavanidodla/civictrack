import mongoose from 'mongoose';
import { STATUSES } from '../utils/constants.js';

const imageSchema = new mongoose.Schema({ url: String, publicId: String }, { _id: false });

// One row per status change = the complaint timeline / audit trail
const issueUpdateSchema = new mongoose.Schema(
  {
    issueId: { type: mongoose.Schema.Types.ObjectId, ref: 'Issue', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    previousStatus: { type: String, enum: STATUSES }, // omitted for the very first entry
    newStatus: { type: String, enum: STATUSES, required: true },
    comment: { type: String, trim: true, maxlength: 500, default: '' },
    images: { type: [imageSchema], default: [] }, // resolution photos
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

issueUpdateSchema.index({ issueId: 1, createdAt: 1 });

export default mongoose.model('IssueUpdate', issueUpdateSchema);
