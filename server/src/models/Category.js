import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    categoryName: {
      type: String,
      required: [true, 'Category name is required'],
      unique: true,
      trim: true,
      maxlength: 80,
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department reference is required'],
    },
  },
  { timestamps: true }
);

// Index for fast lookup by category name
categorySchema.index({ categoryName: 1 }, { unique: true });

export default mongoose.model('Category', categorySchema);
