import mongoose from 'mongoose';
import User from '../models/User.js';
import Department from '../models/Department.js';
import Category from '../models/Category.js';

// Categories mapped to a department (mirrors the seed data below)
const CATEGORY_DEPARTMENTS = [
  ['Roads and potholes', 'Roads & Transport'],
  ['Water supply and leakage', 'Water Supply Board'],
  ['Waste management', 'Sanitation & Waste'],
  ['Streetlights', 'Electrical & Lighting'],
  ['Drainage and sanitation', 'Drainage Department'],
  ['Public infrastructure', 'Public Works'],
  ['Other civic issues', 'Public Works'],
];
const DEPARTMENTS = [
  { departmentName: 'Roads & Transport', description: 'Roads, potholes and traffic infrastructure' },
  { departmentName: 'Water Supply Board', description: 'Water supply and pipeline leakage' },
  { departmentName: 'Sanitation & Waste', description: 'Garbage collection and waste management' },
  { departmentName: 'Electrical & Lighting', description: 'Streetlights and public lighting' },
  { departmentName: 'Drainage Department', description: 'Drains, sewage and sanitation' },
  { departmentName: 'Public Works', description: 'Public buildings, parks and other civic issues' },
];
const OFFICER_PASSWORD = 'Officer@123';
const CITIZEN = { name: 'Demo Citizen', email: 'citizen@civictrack.com', password: 'Citizen@123' };

// Create the user, or fix the role / department / password of an existing one
const upsertUser = async ({ name, email, password, role, department = null }) => {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) return User.create({ name, email, password, role, department });
  user.role = role;
  user.department = department;
  user.password = password; // hashed again by the pre-save hook
  await user.save();
  return user;
};

const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
const jitter = () => (Math.random() - 0.5) * 0.012;

export default async function ensureDefaultAccounts() {
  const { ADMIN_NAME = 'System Admin', ADMIN_EMAIL = 'admin@civictrack.com', ADMIN_PASSWORD = 'Admin@123' } = process.env;

  const logins = [];

  const admin = await upsertUser({ name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: 'admin' });
  logins.push({ role: 'admin', email: admin.email, password: ADMIN_PASSWORD });

  for (const d of DEPARTMENTS) {
    const dept = (await Department.findOne({ departmentName: d.departmentName })) || (await Department.create(d));
    const email = `officer.${d.departmentName.toLowerCase().replace(/[^a-z]+/g, '.').replace(/\.$/, '')}@civictrack.com`;
    const officer = await upsertUser({ name: `${d.departmentName} Officer`, email, password: OFFICER_PASSWORD, role: 'officer', department: dept._id });
    dept.officers.addToSet(officer._id);
    await dept.save();
    logins.push({ role: 'officer', email: officer.email, password: OFFICER_PASSWORD });
  }

  const citizen = await upsertUser({ ...CITIZEN, role: 'citizen' });
  logins.push({ role: 'citizen', email: citizen.email, password: CITIZEN.password });

  // Seed Category mappings (categoryName → departmentId)
  for (const [categoryName, deptName] of CATEGORY_DEPARTMENTS) {
    const dept = await Department.findOne({ departmentName: deptName });
    if (!dept) {
      console.warn(`Department "${deptName}" not found, skipping category "${categoryName}"`);
      continue;
    }
    const existingCategory = await Category.findOne({ categoryName });
    if (!existingCategory) {
      await Category.create({ categoryName, departmentId: dept._id });
      logins.push({ role: 'admin', email: '', password: '', categoryName });
    }
  }

  console.log(`\nDatabase: ${mongoose.connection.name}`);
  console.log('Default accounts ready. Log in with the button that matches the role:');
  console.table(logins);
  await mongoose.disconnect();
}