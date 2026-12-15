// Usage:  npm run seed            -> admin + departments + one officer per department
//         npm run seed -- --demo  -> also a demo citizen and ~20 DEMO complaints (for charts/map)
import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Department from '../models/Department.js';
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
const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
const jitter = () => (Math.random() - 0.5) * 0.012;

const run = async () => {
  await connectDB();

  // Admin
  const { ADMIN_NAME = 'System Admin', ADMIN_EMAIL = 'admin@civictrack.com', ADMIN_PASSWORD = 'Admin@123' } = process.env;
  let admin = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });
  if (!admin) admin = await User.create({ name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: 'admin' });
  console.log(`Admin ready: ${ADMIN_EMAIL}`);

  // Departments + one officer each
  const deptByCategory = {};
  const officerByDept = {};
  for (const d of DEPARTMENTS) {
    const dept = (await Department.findOne({ departmentName: d.departmentName })) || (await Department.create({ departmentName: d.departmentName, description: d.description }));
    d.categories.forEach((c) => (deptByCategory[c] = dept));

    const email = `officer.${d.departmentName.toLowerCase().replace(/[^a-z]+/g, '.').replace(/\.$/, '')}@civictrack.com`;
    let officer = await User.findOne({ email });
    if (!officer) {
      officer = await User.create({ name: `${d.departmentName} Officer`, email, password: OFFICER_PASSWORD, role: 'officer', department: dept._id });
      dept.officers.addToSet(officer._id);
      await dept.save();
    }
    officerByDept[dept._id] = officer;
    console.log(`Officer ready: ${email}`);
  }

  if (process.argv.includes('--demo')) {
    let citizen = await User.findOne({ email: CITIZEN.email });
    if (!citizen) citizen = await User.create({ ...CITIZEN, role: 'citizen' });
    console.log(`Demo citizen ready: ${CITIZEN.email}`);

    await Issue.deleteMany({ title: /\[DEMO\]/ });
    const statuses = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved', 'Resolved', 'Reopened', 'Rejected'];
    for (let i = 0; i < 20; i++) {
      const category = rand(CATEGORIES);
      const [area, lat, lng] = rand(SPOTS);
      const status = rand(statuses);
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
    console.log('20 demo complaints created (titles start with [DEMO])');
  }

  console.log(`\nLogins -> admin: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD} | officers: see above / ${OFFICER_PASSWORD}`);
  await mongoose.disconnect();
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
