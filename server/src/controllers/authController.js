import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import generateToken from '../utils/generateToken.js';

const publicUser = (u) => ({ _id: u._id, name: u.name, email: u.email, role: u.role, department: u.department, createdAt: u.createdAt });
const sendAuth = (res, user, status = 200) =>
  res.status(status).json({ success: true, token: generateToken(user._id), user: publicUser(user) });

// POST /api/auth/register  - public registration ALWAYS creates a citizen
export const register = asyncHandler(async (req, res) => {
  const { name = '', email = '', password = '' } = req.body;
  const errors = [];
  if (name.trim().length < 2) errors.push({ field: 'name', message: 'Name must be at least 2 characters' });
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.push({ field: 'email', message: 'Please provide a valid email' });
  if (password.length < 6) errors.push({ field: 'password', message: 'Password must be at least 6 characters' });
  if (errors.length) throw new ApiError(400, 'Validation failed', errors);

  if (await User.findOne({ email: email.toLowerCase() })) throw new ApiError(409, 'An account with this email already exists');
  const user = await User.create({ name, email, password, role: 'citizen' });
  sendAuth(res, user, 201);
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email = '', password = '', role } = req.body;
  if (!email || !password) throw new ApiError(400, 'Email and password are required');

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) throw new ApiError(401, 'Invalid email or password');

  // Each login button sends the role it is for; reject accounts of a different type
  if (role && user.role !== role) {
    throw new ApiError(403, `This account is not registered as ${role === 'admin' ? 'an admin' : `a ${role}`}. Please choose the correct login type.`);
  }

  await user.populate('department', 'departmentName');
  sendAuth(res, user);
});

// GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  await req.user.populate('department', 'departmentName');
  res.json({ success: true, user: publicUser(req.user) });
});