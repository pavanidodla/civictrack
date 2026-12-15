import Department from '../models/Department.js';
import Issue from '../models/Issue.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

// GET /api/departments
export const getDepartments = asyncHandler(async (req, res) => {
  const data = await Department.find().populate('officers', 'name email').sort('departmentName');
  res.json({ success: true, data });
});

// POST /api/departments
export const createDepartment = asyncHandler(async (req, res) => {
  const { departmentName = '', description = '' } = req.body;
  if (!departmentName.trim()) throw new ApiError(400, 'Validation failed', [{ field: 'departmentName', message: 'Department name is required' }]);
  const data = await Department.create({ departmentName, description });
  res.status(201).json({ success: true, data });
});

// PUT /api/departments/:id
export const updateDepartment = asyncHandler(async (req, res) => {
  const dept = await Department.findById(req.params.id);
  if (!dept) throw new ApiError(404, 'Department not found');
  if (req.body.departmentName !== undefined) dept.departmentName = req.body.departmentName;
  if (req.body.description !== undefined) dept.description = req.body.description;
  await dept.save();
  res.json({ success: true, data: await dept.populate('officers', 'name email') });
});

// DELETE /api/departments/:id  (blocked while it is still in use)
export const deleteDepartment = asyncHandler(async (req, res) => {
  const dept = await Department.findById(req.params.id);
  if (!dept) throw new ApiError(404, 'Department not found');
  const [issues, officers] = await Promise.all([
    Issue.countDocuments({ assignedDepartment: dept._id }),
    User.countDocuments({ department: dept._id }),
  ]);
  if (issues || officers) throw new ApiError(409, `Cannot delete: ${issues} complaint(s) and ${officers} officer(s) still belong to this department`);
  await dept.deleteOne();
  res.json({ success: true, message: 'Department deleted' });
});
