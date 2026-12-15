import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema(
  {
    departmentName: { type: String, required: [true, 'Department name is required'], unique: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    officers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

export default mongoose.model('Department', departmentSchema);
