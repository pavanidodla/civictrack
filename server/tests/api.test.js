// Automated API tests: run against a SEPARATE test database (never your real data).
//   npm test
// Uses MONGO_URI_TEST if set, otherwise your MONGO_URI with the database name changed to "civictrack_test".
import 'dotenv/config';
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import User from '../src/models/User.js';
import Department from '../src/models/Department.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ||= 'test-secret';
// Make sure tests never send real emails or upload to Cloudinary
for (const k of ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']) delete process.env[k];

const testUri = () => {
  if (process.env.MONGO_URI_TEST) return process.env.MONGO_URI_TEST;
  const url = new URL(process.env.MONGO_URI);
  url.pathname = '/civictrack_test';
  return url.toString();
};

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const issueFields = (over = {}) => ({
  title: 'Deep pothole near bus stop',
  description: 'A deep pothole has formed and is dangerous for bikes.',
  category: 'Roads and potholes',
  location: 'Main Road, Madhapur',
  area: 'Madhapur',
  latitude: '17.4483',
  longitude: '78.3915',
  ...over,
});

describe('CivicTrack API', () => {
  let app;
  const tok = {}; // tokens: admin, officer1, officer2, citizenA, citizenB
  const id = {}; // ids: dept1, dept2, issue1, issue2, issue3, ...

  const as = (role, req) => req.set('Authorization', `Bearer ${tok[role]}`);
  const login = async (email, password, role) => (await request(app).post('/api/auth/login').send({ email, password, role })).body.token;
  const createIssue = (role, fields, withImage = false) => {
    let r = as(role, request(app).post('/api/issues'));
    Object.entries(fields).forEach(([k, v]) => (r = r.field(k, v)));
    return withImage ? r.attach('image', PNG, { filename: 'p.png', contentType: 'image/png' }) : r;
  };
  const setStatus = (role, issueId, status, comment = '') => as(role, request(app).patch(`/api/issues/${issueId}/status`)).field('status', status).field('comment', comment);

  before(async () => {
    await mongoose.connect(testUri());
    assert.ok(mongoose.connection.name.endsWith('_test'), 'Refusing to run: the database name must end with _test');
    await mongoose.connection.dropDatabase();
    ({ default: app } = await import('../src/app.js'));

    const d1 = await Department.create({ departmentName: 'Roads & Transport' });
    const d2 = await Department.create({ departmentName: 'Water Supply Board' });
    id.dept1 = d1._id.toString();
    id.dept2 = d2._id.toString();
    await User.create({ name: 'Test Admin', email: 'admin@test.com', password: 'Admin@123', role: 'admin' });
    const o1 = await User.create({ name: 'Roads Officer', email: 'officer1@test.com', password: 'Officer@123', role: 'officer', department: d1._id });
    await User.create({ name: 'Water Officer', email: 'officer2@test.com', password: 'Officer@123', role: 'officer', department: d2._id });
    id.officer1 = o1._id.toString();
    tok.admin = await login('admin@test.com', 'Admin@123');
    tok.officer1 = await login('officer1@test.com', 'Officer@123');
    tok.officer2 = await login('officer2@test.com', 'Officer@123');
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('basics', () => {
    it('health check responds', async () => {
      const res = await request(app).get('/api/health');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
    });
    it('unknown routes return a JSON 404', async () => {
      const res = await request(app).get('/api/nope');
      assert.equal(res.status, 404);
      assert.equal(res.body.success, false);
    });
  });

  describe('authentication', () => {
    it('registers a citizen and never returns the password', async () => {
      const res = await request(app).post('/api/auth/register').send({ name: 'Citizen A', email: 'a@test.com', password: 'Citizen@123' });
      assert.equal(res.status, 201);
      assert.equal(res.body.user.role, 'citizen');
      assert.ok(res.body.token);
      assert.equal(res.body.user.password, undefined);
      tok.citizenA = res.body.token;
      id.citizenA = res.body.user._id;
    });
    it('registers a second citizen', async () => {
      const res = await request(app).post('/api/auth/register').send({ name: 'Citizen B', email: 'b@test.com', password: 'Citizen@123' });
      assert.equal(res.status, 201);
      tok.citizenB = res.body.token;
    });
    it('ignores a role sent at registration (no self-made admins)', async () => {
      const res = await request(app).post('/api/auth/register').send({ name: 'Sneaky', email: 'sneaky@test.com', password: 'Secret@123', role: 'admin' });
      assert.equal(res.status, 201);
      assert.equal(res.body.user.role, 'citizen');
    });
    it('rejects a duplicate email with 409', async () => {
      const res = await request(app).post('/api/auth/register').send({ name: 'Again', email: 'a@test.com', password: 'Citizen@123' });
      assert.equal(res.status, 409);
    });
    it('returns field errors for invalid registration data', async () => {
      const res = await request(app).post('/api/auth/register').send({ name: 'a', email: 'nope', password: '1' });
      assert.equal(res.status, 400);
      assert.deepEqual(res.body.errors.map((e) => e.field).sort(), ['email', 'name', 'password']);
    });
    it('logs in with the right password', async () => {
      const res = await request(app).post('/api/auth/login').send({ email: 'a@test.com', password: 'Citizen@123', role: 'citizen' });
      assert.equal(res.status, 200);
      assert.ok(res.body.token);
    });
    it('rejects a wrong password with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({ email: 'a@test.com', password: 'wrong' });
      assert.equal(res.status, 401);
    });
    it('rejects the wrong login type with 403', async () => {
      const res = await request(app).post('/api/auth/login').send({ email: 'a@test.com', password: 'Citizen@123', role: 'admin' });
      assert.equal(res.status, 403);
    });
    it('/me needs a valid token', async () => {
      assert.equal((await request(app).get('/api/auth/me')).status, 401);
      assert.equal((await request(app).get('/api/auth/me').set('Authorization', 'Bearer garbage')).status, 401);
      const ok = await as('citizenA', request(app).get('/api/auth/me'));
      assert.equal(ok.status, 200);
      assert.equal(ok.body.user.email, 'a@test.com');
    });
  });

  describe('authorization', () => {
    it('blocks anonymous access to issues', async () => assert.equal((await request(app).get('/api/issues')).status, 401));
    it('blocks citizens from the users API', async () => assert.equal((await as('citizenA', request(app).get('/api/users'))).status, 403));
    it('blocks officers from creating departments', async () => assert.equal((await as('officer1', request(app).post('/api/departments').send({ departmentName: 'X' }))).status, 403));
    it('blocks admins from reporting complaints (citizens only)', async () => assert.equal((await createIssue('admin', issueFields())).status, 403));
  });

  describe('complaints', () => {
    it('rejects missing/invalid fields with 400', async () => {
      const res = await createIssue('citizenA', { title: 'abc', category: 'Nonsense', location: 'x', description: 'short' });
      assert.equal(res.status, 400);
      const fields = res.body.errors.map((e) => e.field);
      for (const f of ['title', 'description', 'category', 'latitude', 'longitude']) assert.ok(fields.includes(f), `missing error for ${f}`);
    });
    it('rejects a non-image upload', async () => {
      let r = as('citizenA', request(app).post('/api/issues'));
      Object.entries(issueFields()).forEach(([k, v]) => (r = r.field(k, v)));
      const res = await r.attach('image', Buffer.from('hello'), { filename: 'a.txt', contentType: 'text/plain' });
      assert.equal(res.status, 400);
    });
    it('creates a complaint with an image attached (stored without Cloudinary)', async () => {
      const res = await createIssue('citizenA', issueFields(), true);
      assert.equal(res.status, 201);
      assert.equal(res.body.data.status, 'Submitted');
      assert.equal(res.body.data.priority, 'Medium');
      assert.equal(res.body.data.reportedBy.email, 'a@test.com');
      id.issue1 = res.body.data._id;
    });
    it('writes the first timeline entry', async () => {
      const res = await as('citizenA', request(app).get(`/api/issues/${id.issue1}/timeline`));
      assert.equal(res.status, 200);
      assert.equal(res.body.data.length, 1);
      assert.equal(res.body.data[0].newStatus, 'Submitted');
    });
    it('my-issues lists only my complaints', async () => {
      assert.equal((await as('citizenA', request(app).get('/api/issues/my-issues'))).body.data.length, 1);
      assert.equal((await as('citizenB', request(app).get('/api/issues/my-issues'))).body.data.length, 0);
    });
    it("another citizen cannot open someone else's complaint", async () => {
      assert.equal((await as('citizenB', request(app).get(`/api/issues/${id.issue1}`))).status, 403);
    });
    it('a malformed id returns 400, and /stats is not mistaken for an id', async () => {
      assert.equal((await as('citizenA', request(app).get('/api/issues/abc'))).status, 400);
      const stats = await as('citizenA', request(app).get('/api/issues/stats'));
      assert.equal(stats.status, 200);
      assert.equal(stats.body.data.total, 1);
    });
    it('filters by category, status and search text', async () => {
      const second = await createIssue('citizenA', issueFields({ title: 'Streetlight broken near school', category: 'Streetlights', description: 'The light has been off for a week now.' }));
      id.issue2 = second.body.data._id;
      const get = (q) => as('citizenA', request(app).get(`/api/issues/my-issues${q}`));
      assert.equal((await get('')).body.pagination.total, 2);
      assert.equal((await get('?category=Streetlights')).body.data.length, 1);
      assert.equal((await get('?search=pothole')).body.data.length, 1);
      assert.equal((await get('?status=Resolved')).body.data.length, 0);
      assert.equal((await get('?limit=1')).body.pagination.pages, 2);
    });
    it('the owner can edit while Submitted; others cannot', async () => {
      const ok = await as('citizenA', request(app).put(`/api/issues/${id.issue2}`)).field('title', 'Streetlight broken near the school gate');
      assert.equal(ok.status, 200);
      assert.equal(ok.body.data.title, 'Streetlight broken near the school gate');
      assert.equal((await as('citizenB', request(app).put(`/api/issues/${id.issue2}`)).field('title', 'Hacked title here')).status, 403);
    });
    it('the owner can delete a Submitted complaint', async () => {
      assert.equal((await as('citizenA', request(app).delete(`/api/issues/${id.issue2}`))).status, 200);
      assert.equal((await as('citizenA', request(app).get(`/api/issues/${id.issue2}`))).status, 404);
    });
  });

  describe('assignment and status workflow', () => {
    it('admin sees all complaints', async () => assert.equal((await as('admin', request(app).get('/api/issues'))).body.pagination.total, 1));
    it('assignment needs a department', async () => assert.equal((await as('admin', request(app).patch(`/api/issues/${id.issue1}/assign`).send({}))).status, 400));
    it('rejects an officer from another department', async () => {
      const o2 = await User.findOne({ email: 'officer2@test.com' });
      const res = await as('admin', request(app).patch(`/api/issues/${id.issue1}/assign`).send({ departmentId: id.dept1, officerId: o2._id.toString() }));
      assert.equal(res.status, 400);
    });
    it('admin assigns the complaint to a department', async () => {
      const res = await as('admin', request(app).patch(`/api/issues/${id.issue1}/assign`).send({ departmentId: id.dept1, priority: 'High', comment: 'Urgent' }));
      assert.equal(res.status, 200);
      assert.equal(res.body.data.status, 'Assigned');
      assert.equal(res.body.data.priority, 'High');
      assert.equal(res.body.data.assignedDepartment.departmentName, 'Roads & Transport');
    });
    it('only the matching department officer can see it', async () => {
      assert.equal((await as('officer1', request(app).get('/api/issues'))).body.data.length, 1);
      assert.equal((await as('officer2', request(app).get('/api/issues'))).body.data.length, 0);
      assert.equal((await as('officer2', request(app).get(`/api/issues/${id.issue1}`))).status, 403);
      assert.equal((await setStatus('officer2', id.issue1, 'In Progress')).status, 403);
    });
    it('blocks invalid transitions', async () => {
      assert.equal((await setStatus('citizenA', id.issue1, 'In Progress')).status, 400); // citizen cannot
      assert.equal((await setStatus('officer1', id.issue1, 'Resolved')).status, 400); // cannot skip In Progress
    });
    it('officer moves it to In Progress and claims it', async () => {
      const res = await setStatus('officer1', id.issue1, 'In Progress', 'Crew sent');
      assert.equal(res.status, 200);
      assert.equal(res.body.data.status, 'In Progress');
      assert.equal(res.body.data.assignedOfficer._id, id.officer1);
    });
    it('officer resolves it (resolution time recorded)', async () => {
      const res = await setStatus('officer1', id.issue1, 'Resolved', 'Pothole filled');
      assert.equal(res.status, 200);
      assert.ok(res.body.data.resolvedAt);
    });
    it('reopening needs a comment, then works', async () => {
      assert.equal((await setStatus('citizenA', id.issue1, 'Reopened')).status, 400);
      const res = await setStatus('citizenA', id.issue1, 'Reopened', 'Still broken');
      assert.equal(res.status, 200);
      assert.equal(res.body.data.status, 'Reopened');
      assert.equal(res.body.data.resolvedAt, null);
    });
    it('rejecting needs a comment, then works', async () => {
      assert.equal((await setStatus('admin', id.issue1, 'Rejected')).status, 400);
      assert.equal((await setStatus('admin', id.issue1, 'Rejected', 'Duplicate report')).status, 200);
    });
    it('a citizen cannot delete a complaint that is no longer Submitted', async () => {
      assert.equal((await as('citizenA', request(app).delete(`/api/issues/${id.issue1}`))).status, 403);
    });
    it('the timeline records every change in order', async () => {
      const res = await as('citizenA', request(app).get(`/api/issues/${id.issue1}/timeline`));
      assert.deepEqual(res.body.data.map((u) => u.newStatus), ['Submitted', 'Assigned', 'In Progress', 'Resolved', 'Reopened', 'Rejected']);
    });
    it('the citizen sees updates made by others', async () => {
      const res = await as('citizenA', request(app).get('/api/issues/updates/recent'));
      assert.equal(res.status, 200);
      assert.ok(res.body.data.length >= 4);
    });
  });

  describe('dashboard statistics', () => {
    it('computes totals, statuses and department performance from the database', async () => {
      const issue3 = await createIssue('citizenA', issueFields({ title: 'Water leaking on the road', category: 'Roads and potholes' }));
      id.issue3 = issue3.body.data._id;
      await as('admin', request(app).patch(`/api/issues/${id.issue3}/assign`).send({ departmentId: id.dept1 }));
      await setStatus('officer1', id.issue3, 'In Progress');
      await setStatus('officer1', id.issue3, 'Resolved', 'Fixed');

      const res = await as('admin', request(app).get('/api/issues/stats'));
      assert.equal(res.status, 200);
      const d = res.body.data;
      assert.equal(d.total, 2);
      assert.equal(d.byStatus.Rejected, 1);
      assert.equal(d.byStatus.Resolved, 1);
      assert.equal(d.byCategory.find((c) => c.name === 'Roads and potholes').count, 2);
      assert.deepEqual(d.topAreas[0], { name: 'Madhapur', count: 2 });
      const dept = d.departments.find((x) => x.name === 'Roads & Transport');
      assert.equal(dept.total, 2);
      assert.equal(dept.resolved, 1);
      assert.equal(typeof dept.avgResolutionHours, 'number');
    });
    it('officer statistics are limited to their department', async () => {
      assert.equal((await as('officer1', request(app).get('/api/issues/stats'))).body.data.total, 2);
      assert.equal((await as('officer2', request(app).get('/api/issues/stats'))).body.data.total, 0);
    });
    it('the map endpoint returns coordinates', async () => {
      const res = await as('admin', request(app).get('/api/issues/map'));
      assert.equal(res.status, 200);
      assert.equal(typeof res.body.data[0].latitude, 'number');
    });
  });

  describe('departments and users (admin)', () => {
    it('creates, validates and updates departments', async () => {
      const created = await as('admin', request(app).post('/api/departments').send({ departmentName: 'Parks', description: 'Public parks' }));
      assert.equal(created.status, 201);
      id.dept3 = created.body.data._id;
      assert.equal((await as('admin', request(app).post('/api/departments').send({ departmentName: 'Parks' }))).status, 409);
      assert.equal((await as('admin', request(app).post('/api/departments').send({ departmentName: ' ' }))).status, 400);
      const upd = await as('admin', request(app).put(`/api/departments/${id.dept3}`).send({ description: 'Parks and gardens' }));
      assert.equal(upd.body.data.description, 'Parks and gardens');
    });
    it('cannot delete a department that is in use, but can delete an empty one', async () => {
      assert.equal((await as('admin', request(app).delete(`/api/departments/${id.dept1}`))).status, 409);
      assert.equal((await as('admin', request(app).delete(`/api/departments/${id.dept3}`))).status, 200);
    });
    it('creates an officer and links them to the department', async () => {
      const res = await as('admin', request(app).post('/api/users').send({ name: 'New Officer', email: 'new@test.com', password: 'Officer@123', role: 'officer', department: id.dept2 }));
      assert.equal(res.status, 201);
      id.newOfficer = res.body.data._id;
      const depts = await as('admin', request(app).get('/api/departments'));
      const water = depts.body.data.find((d) => d._id === id.dept2);
      assert.ok(water.officers.some((o) => o.email === 'new@test.com'));
    });
    it('an officer needs a department', async () => {
      const res = await as('admin', request(app).post('/api/users').send({ name: 'No Dept', email: 'nd@test.com', password: 'Officer@123', role: 'officer' }));
      assert.equal(res.status, 400);
    });
    it('protects against deleting yourself or users with complaints', async () => {
      const admin = await User.findOne({ email: 'admin@test.com' });
      assert.equal((await as('admin', request(app).delete(`/api/users/${admin._id}`))).status, 400);
      assert.equal((await as('admin', request(app).delete(`/api/users/${id.citizenA}`))).status, 409);
      assert.equal((await as('admin', request(app).delete(`/api/users/${id.newOfficer}`))).status, 200);
    });
  });
});