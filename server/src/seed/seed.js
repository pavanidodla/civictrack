// Usage:  npm run seed            -> admin + departments + one officer per department
//         npm run seed -- --demo  -> also a demo citizen and 28 DEMO complaints (for charts/map)
import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Department from '../models/Department.js';
import Category from '../models/Category.js';
import Issue from '../models/Issue.js';
import IssueUpdate from '../models/IssueUpdate.js';
import { CATEGORIES, PRIORITIES } from '../utils/constants.js';

const DEPARTMENTS = [
  { departmentName: 'Roads & Transport', description: 'Roads, potholes and traffic infrastructure', categories: ['Roads and potholes'] },
  { departmentName: 'Water Supply Board', description: 'Water supply and pipeline leakage', categories: ['Water supply and leakage'] },
  { departmentName: 'Sanitation & Waste', description: 'Garbage collection and waste management', categories: ['Waste management'] },
  { departmentName: 'Electrical & Lighting', description: 'Streetlights and public lighting', categories: ['Streetlights'] },
  { departmentName: 'Drainage Department', description: 'Drains, sewage and sanitation', categories: ['Drainage and sanitation'] },
  { departmentName: 'Public Works', description: 'Public buildings, parks and other civic issues', categories: ['Public infrastructure', 'Other civic issues'] },
];
const OFFICER_PASSWORD = 'Officer@123';
const CITIZEN = { name: 'Demo Citizen', email: 'citizen@civictrack.com', password: 'Citizen@123' };

const SPOTS = [
  ['Kukatpally', 17.4948, 78.3996], ['Madhapur', 17.4483, 78.3915], ['Secunderabad', 17.4399, 78.4983],
  ['Gachibowli', 17.4401, 78.3489], ['Ameerpet', 17.4375, 78.4483], ['Uppal', 17.4062, 78.5591],
];
const TITLES = {
  'Roads and potholes': ['Deep pothole on main road', 'Road surface broken near junction'],
  'Water supply and leakage': ['Pipeline leaking for two days', 'No water supply since morning'],
  'Waste management': ['Garbage bin overflowing', 'Waste not collected this week'],
  Streetlights: ['Streetlight not working', 'Row of lights flickering at night'],
  'Drainage and sanitation': ['Blocked drain causing overflow', 'Open manhole cover missing'],
  'Public infrastructure': ['Damaged footpath tiles', 'Broken bench in public park'],
  'Other civic issues': ['Stray dog menace near school', 'Illegal posters on public wall'],
};

// Create the user, or make sure an existing one has the right role, department and password.
// NOTE: running the seed therefore resets the passwords of these demo accounts.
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

const run = async () => {
  await connectDB();

  // Admin
  const { ADMIN_NAME = 'System Admin', ADMIN_EMAIL = 'admin@civictrack.com', ADMIN_PASSWORD = 'Admin@123' } = process.env;
  const logins = [];
  const admin = await upsertUser({ name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: 'admin' });
  logins.push({ role: 'admin', email: admin.email, password: ADMIN_PASSWORD });

  // Departments + one officer each
  const deptByCategory = {};
  const officerByDept = {};
  for (const d of DEPARTMENTS) {
    const dept = (await Department.findOne({ departmentName: d.departmentName })) || (await Department.create({ departmentName: d.departmentName, description: d.description }));
    d.categories.forEach((c) => (deptByCategory[c] = dept));

    const email = `officer.${d.departmentName.toLowerCase().replace(/[^a-z]+/g, '.').replace(/\.$/, '')}@civictrack.com`;
    const officer = await upsertUser({ name: `${d.departmentName} Officer`, email, password: OFFICER_PASSWORD, role: 'officer', department: dept._id });
    dept.officers.addToSet(officer._id);
    await dept.save();
    officerByDept[dept._id] = officer;
    logins.push({ role: 'officer', email: officer.email, password: OFFICER_PASSWORD });
  }

  // Seed Category mappings (categoryName → departmentId)
  for (const d of DEPARTMENTS) {
    const dept = await Department.findOne({ departmentName: d.departmentName });
    if (!dept) continue;
    for (const categoryName of d.categories) {
      const existingCategory = await Category.findOne({ categoryName });
      if (!existingCategory) {
        await Category.create({ categoryName, departmentId: dept._id });
        logins.push({ role: 'admin', email: '', password: '', categoryName });
      }
    }
  }

  if (process.argv.includes('--demo')) {
    const citizen = await upsertUser({ ...CITIZEN, role: 'citizen' });
    logins.push({ role: 'citizen', email: citizen.email, password: CITIZEN.password });

    await Issue.deleteMany({ title: /\[DEMO\]/ });
    const statuses = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved', 'Resolved', 'Reopened', 'Rejected'];
    const COUNT = 28;
    for (let i = 0; i < COUNT; i++) {
      const category = CATEGORIES[i % CATEGORIES.length]; // every department receives complaints
      const [area, lat, lng] = rand(SPOTS);
      const status = i < CATEGORIES.length ? 'Assigned' : statuses[i % statuses.length]; // each officer starts with one Assigned complaint
      const createdAt = new Date(Date.now() - Math.random() * 90 * 86400000);
      const assigned = ['Assigned', 'In Progress', 'Resolved', 'Reopened'].includes(status);
      const dept = deptByCategory[category];
      const officer = officerByDept[dept._id];

      const issue = await Issue.create({
        title: `[DEMO] ${rand(TITLES[category])}`,
        description: 'Demo complaint created by the seed script for testing dashboards and the map.',
        category, location: `${area}, Hyderabad`, area,
        latitude: lat + jitter(), longitude: lng + jitter(),
        status, priority: rand(PRIORITIES), reportedBy: citizen._id,
        assignedDepartment: assigned ? dept._id : null,
        assignedOfficer: assigned ? officer._id : null,
        resolvedAt: status === 'Resolved' ? new Date(createdAt.getTime() + (1 + Math.random() * 5) * 86400000) : null,
        createdAt,
      });
      await IssueUpdate.create({ issueId: issue._id, updatedBy: citizen._id, newStatus: 'Submitted', comment: 'Complaint submitted', createdAt });
      if (status !== 'Submitted') {
        await IssueUpdate.create({ issueId: issue._id, updatedBy: assigned ? officer._id : admin._id, previousStatus: 'Submitted', newStatus: status, comment: `Demo update: ${status}`, createdAt: new Date(createdAt.getTime() + 3600000) });
      }
    }
    console.log(`${COUNT} demo complaints created (titles start with [DEMO])`);
  }

  console.log(`\nConnected database: ${mongoose.connection.name}`);
  console.log('Accounts ready (use the matching login button):');
  console.table(logins);
  await mongoose.disconnect();
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});