import Category from '../models/Category.js';
import Department from '../models/Department.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const populateDept = { path: 'departmentId', select: 'departmentName' };

export const getCategories = asyncHandler(async (req, res) => {
  const data = await Category.find().populate(populateDept).sort('categoryName');
  res.json({ success: true, data });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { categoryName = '', departmentId } = req.body;
  const name = categoryName.trim();
  if (!name) throw new ApiError(400, 'Validation failed', [{ field: 'categoryName', message: 'Category name is required' }]);
  if (!departmentId) throw new ApiError(400, 'Validation failed', [{ field: 'departmentId', message: 'Select a department' }]);

  const dept = await Department.findById(departmentId);
  if (!dept) throw new ApiError(400, 'Validation failed', [{ field: 'departmentId', message: 'Department not found' }]);

  const exists = await Category.findOne({ categoryName: name });
  if (exists) throw new ApiError(409, 'A mapping for this category already exists');

  const data = await Category.create({ categoryName: name, departmentId });
  res.status(201).json({ success: true, data: await data.populate(populateDept) });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const { categoryName, departmentId } = req.body;
  const cat = await Category.findById(req.params.id);
  if (!cat) throw new ApiError(404, 'Category mapping not found');

  if (categoryName !== undefined) {
    const name = categoryName.trim();
    if (!name) throw new ApiError(400, 'Validation failed', [{ field: 'categoryName', message: 'Category name is required' }]);
    const dup = await Category.findOne({ categoryName: name, _id: { $ne: cat._id } });
    if (dup) throw new ApiError(409, 'A mapping for this category already exists');
    cat.categoryName = name;
  }
  if (departmentId !== undefined) {
    const dept = await Department.findById(departmentId);
    if (!dept) throw new ApiError(400, 'Validation failed', [{ field: 'departmentId', message: 'Department not found' }]);
    cat.departmentId = departmentId;
  }
  await cat.save();
  res.json({ success: true, data: await cat.populate(populateDept) });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const cat = await Category.findById(req.params.id);
  if (!cat) throw new ApiError(404, 'Category mapping not found');
  await cat.deleteOne();
  res.json({ success: true, message: 'Category mapping deleted' });
});