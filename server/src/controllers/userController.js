import User from '../models/User.js';
import Department from '../models/Department.js';
import Issue from '../models/Issue.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const ROLES = ['citizen', 'officer', 'admin'];

// Keep Department.officers in sync with User.department
const syncDepartment = async (userId, oldDept, newDept) => {
  if (oldDept && String(oldDept) !== String(newDept)) await Department.findByIdAndUpdate(oldDept, { $pull: { officers: userId } });
  if (newDept) await Department.findByIdAndUpdate(newDept, { $addToSet: { officers: userId } });
};

// GET /api/users?role=&search=
export const getUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.search?.trim()) {
    const rx = new RegExp(req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const data = await User.find(filter).populate('department', 'departmentName').sort('-createdAt');
  res.json({ success: true, data });
});

// POST /api/users  (admin creates officers / admins / citizens)
export const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, department } = req.body;
  if (!ROLES.includes(role)) throw new ApiError(400, 'Validation failed', [{ field: 'role', message: 'Invalid role' }]);
  if (role === 'officer' && !(await Department.exists({ _id: department }))) throw new ApiError(400, 'Validation failed', [{ field: 'department', message: 'Select a valid department' }]);

  const user = await User.create({ name, email, password, role, department: role === 'officer' ? department : null });
  await syncDepartment(user._id, null, user.department);
  res.status(201).json({ success: true, data: await user.populate('department', 'departmentName') });
});

// PUT /api/users/:id
export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  const { name, email, password, role, department } = req.body;
  const oldDept = user.department;

  if (name !== undefined) user.name = name;
  if (email !== undefined) user.email = email;
  if (password) user.password = password; // hashed by the pre-save hook
  if (role !== undefined) {
    if (!ROLES.includes(role)) throw new ApiError(400, 'Invalid role');
    if (user._id.equals(req.user._id) && role !== 'admin') throw new ApiError(400, 'You cannot remove your own admin role');
    user.role = role;
  }
  if (user.role === 'officer') {
    if (department !== undefined) user.department = department;
  } else {
    user.department = null;
  }
  await user.save();
  await syncDepartment(user._id, oldDept, user.department);
  res.json({ success: true, data: await user.populate('department', 'departmentName') });
});

// DELETE /api/users/:id
export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user._id.equals(req.user._id)) throw new ApiError(400, 'You cannot delete your own account');
  if (await Issue.exists({ reportedBy: user._id })) throw new ApiError(409, 'This user has reported complaints and cannot be deleted');

  await Issue.updateMany({ assignedOfficer: user._id }, { assignedOfficer: null });
  await syncDepartment(user._id, user.department, null);
  await user.deleteOne();
  res.json({ success: true, message: 'User deleted' });
});
