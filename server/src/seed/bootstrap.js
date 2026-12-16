// Runs every time the server starts (development only): makes sure the demo accounts exist
// with the documented passwords, so you can always log in. Never runs when NODE_ENV=production.
import mongoose from 'mongoose';
import User from '../models/User.js';
import Department from '../models/Department.js';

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

  console.log(`\nDatabase: ${mongoose.connection.name}`);
  console.log('Default accounts ready. Log in with the button that matches the role:');
  console.table(logins);
}