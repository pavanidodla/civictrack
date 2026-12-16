<!-- NOTE: sections marked [FILL IN] must be completed by you with what you actually did. Delete this comment before submitting. -->

# CivicTrack - Local Issue Reporting and Resolution Platform

CivicTrack connects citizens with local authorities to report, manage and resolve public infrastructure problems such as potholes, water leakage, overflowing garbage, broken streetlights and drainage issues. Citizens submit complaints with a photo and a map location and follow them to resolution. Department officers work the complaints assigned to them. Administrators assign complaints and monitor the whole process through live analytics.

**Live demo:** [FILL IN - deployed link, or remove this line]
**Video / screenshots:** see the Screenshots section.

## Problem statement
Citizens often cannot tell where to report a damaged road or a leaking pipe, and rarely learn what happened afterwards. Authorities receive scattered, incomplete reports. CivicTrack gives both sides one place to report, assign, track and close issues, with a full history of every status change.

## Features
**Citizen**
- Register / log in, report an issue with category, description, photo and map location
- Address search ("Find on map"), click-to-pin and draggable pin on an OpenStreetMap map
- My complaints with search and category/status filters, complaint timeline, reopen a resolved complaint
- Email notifications on submission and every status change

**Department officer**
- Sees only complaints assigned to their department
- Moves a complaint Assigned -> In Progress -> Resolved with progress notes and resolution photos

**Administrator**
- Dashboard with live statistics (pending / in progress / resolved), charts by status, category, month and area, and department performance (resolution rate, average time to resolve)
- Assign complaints to a department / officer, set priority, reject with a reason
- Manage departments, officers and users
- Map of all complaints

**Platform**
- JWT authentication, role-based authorization (separate Citizen / Officer / Admin login)
- Server-side validation, centralized error handling, correct HTTP status codes
- Status workflow enforced on the server (state machine)

## Technology stack
MongoDB, Mongoose, Express.js, React (Vite), Node.js, Tailwind CSS, React Router, Axios, JWT, bcryptjs, Multer, Cloudinary, Leaflet + OpenStreetMap, Recharts, Nodemailer, node:test + Supertest.

## Architecture
```
React (Vite)  --Axios + JWT-->  Express API  -->  MongoDB Atlas (Mongoose)
 Tailwind, Router               routes -> middleware (protect, authorize, multer)
 Recharts, Leaflet              -> controllers -> models
                                       |--> Cloudinary (images)
                                       |--> SMTP (email notifications)
```
MVC on the backend: models (schemas), controllers (logic), routes (URLs). Any error reaches one central error handler that returns `{ success: false, message, errors? }`.

```
civictrack/
  server/src   config/ models/ controllers/ routes/ middleware/ utils/ seed/
  server/tests api.test.js
  client/src   api/ context/ hooks/ routes/ layouts/ components/ pages/{auth,citizen,officer,admin}/
  docs/        DEVELOPMENT_LOG.md  TEST_CHECKLIST.md  screenshots/
```

### Data model
`User` (role, department) - `Department` (officers) - `Issue` (reportedBy, assignedDepartment, assignedOfficer, status, priority, latitude/longitude, area, resolvedAt) - `IssueUpdate` (issueId, updatedBy, previousStatus, newStatus, comment, images) which forms the timeline.

### Status workflow
| Role | Allowed |
|---|---|
| Citizen | Resolved -> Reopened (comment required) |
| Officer | Assigned -> In Progress -> Resolved; Reopened -> In Progress |
| Admin | Assign (Submitted / Under Review / Reopened -> Assigned), Under Review, Rejected (comment required), plus the moves above |

## Setup and installation
Prerequisites: Node.js 18+, a MongoDB Atlas (or local MongoDB) database. Cloudinary and SMTP are optional locally.

```bash
git clone https://github.com/<your-username>/civictrack.git
cd civictrack

# Backend
cd server
cp .env.example .env     # fill in the values (see table below)
npm install

# Frontend
cd ../client
cp .env.example .env
npm install
```

### Environment variables
| File | Variable | Purpose |
|---|---|---|
| server/.env | `PORT`, `NODE_ENV` | server port, `development` or `production` |
| server/.env | `MONGO_URI` | MongoDB connection string (include a database name) |
| server/.env | `JWT_SECRET`, `JWT_EXPIRES_IN` | token signing secret and lifetime |
| server/.env | `CLIENT_URL` | allowed frontend origin(s) for CORS; also used for links in emails |
| server/.env | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | photo uploads (skipped if blank) |
| server/.env | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | email notifications (skipped if blank) |
| server/.env | `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | the administrator account |
| client/.env | `VITE_API_URL` | backend API URL, e.g. `http://localhost:5000/api` |
| client/.env | `VITE_DEFAULT_LAT`, `VITE_DEFAULT_LNG` | default map centre |

## Running the application
```bash
# Terminal 1 - backend (http://localhost:5000)
cd server
npm run seed -- --demo     # optional: departments, officers and 28 demo complaints
npm run dev

# Terminal 2 - frontend (http://localhost:5173)
cd client
npm run dev
```
When `NODE_ENV` is not `production`, the backend also creates/repairs the demo accounts on start-up and prints them.

### Demo accounts (development only - change before any real deployment)
| Role | Email | Password |
|---|---|---|
| Admin | `admin@civictrack.com` | `Admin@123` |
| Officer (Roads) | `officer.roads.transport@civictrack.com` | `Officer@123` |
| Citizen | `citizen@civictrack.com` | `Citizen@123` |

Other officers follow the same pattern: `officer.water.supply.board@`, `officer.sanitation.waste@`, `officer.electrical.lighting@`, `officer.drainage.department@`, `officer.public.works@` (`@civictrack.com`).

## API documentation
All routes except register/login need `Authorization: Bearer <token>`.

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | public (login accepts an optional `role`) |
| GET | `/api/auth/me` | any |
| POST | `/api/issues` (multipart, `image`) | citizen |
| GET | `/api/issues?status=&category=&priority=&search=&page=&limit=` | role-scoped |
| GET | `/api/issues/my-issues`, `/api/issues/updates/recent` | citizen |
| GET | `/api/issues/stats`, `/api/issues/map` | role-scoped |
| GET | `/api/issues/:id`, `/api/issues/:id/timeline` | owner / assigned officer / admin |
| PUT | `/api/issues/:id` | owner, while Submitted |
| PATCH | `/api/issues/:id/status` (multipart, `images`) | per status workflow |
| PATCH | `/api/issues/:id/assign` | admin |
| DELETE | `/api/issues/:id` | owner while Submitted, or admin |
| GET | `/api/departments` | any |
| POST / PUT / DELETE | `/api/departments[/:id]` | admin |
| GET / POST / PUT / DELETE | `/api/users[/:id]` | admin |

Responses: `{ "success": true, "data": ... }` or `{ "success": false, "message": "...", "errors": [{ "field", "message" }] }`.

## Screenshots
[FILL IN - add your own images to `docs/screenshots/` and link them here. Suggested set:]
- Login page with the three login buttons
- Citizen dashboard and the Report an issue page (map + address search)
- Complaint detail with timeline
- Officer dashboard and the Update status panel
- Admin dashboard (charts and department performance), Departments and Users pages
- A notification email

```md
![Admin dashboard](docs/screenshots/admin-dashboard.png)
```

## Testing documentation
**Automated:** 46 API tests (Node's built-in test runner + Supertest) run against a separate `civictrack_test` database that is dropped afterwards. They cover registration and login, role-based authorization, complaint creation and validation, uploads, filtering/search/pagination, assignment, the full status workflow and invalid transitions, the timeline, dashboard statistics and department/user management.
```bash
cd server
npm test        # uses MONGO_URI_TEST, or MONGO_URI with the database renamed to civictrack_test
```
Result of my last run: [FILL IN - paste your own `npm test` summary line, e.g. "# tests 46 / # pass 46"].

**Manual:** see `docs/TEST_CHECKLIST.md` (UI flows, image upload with Cloudinary, emails, map).

### Bugs found and fixed
[FILL IN / edit to match what you actually experienced. Examples from this project:]
- Seeded demo accounts could not log in when an account with that email already existed: the seed script skipped existing users, so their old passwords stayed. Fixed by making the seed (and a start-up bootstrap) create-or-repair the demo accounts.
- The Roads officer dashboard was empty because demo complaints were assigned at random. Fixed by distributing demo complaints evenly across categories and departments.
- Typing an address did not move the map pin. Fixed by adding address search (Nominatim), a draggable pin and automatic address look-up from the pin.
- MongoDB Atlas connection failed with an SSL error until the IP address was allowed under Network Access.

## AI development experience (Code0)
[FILL IN - write this yourself, based on your DEVELOPMENT_LOG.md. Only describe what you really did.]

**How I used Code0:** [2-3 sentences]

| # | Task | How Code0 helped | What I verified myself | Outcome |
|---|------|------------------|------------------------|---------|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |

[If other AI tools were also used for parts of the project, state that here honestly.]

## Known limitations
- No "edit complaint" screen in the UI (the `PUT` endpoint exists and is tested).
- JWT is stored in `localStorage` (httpOnly cookies would be safer); no rate limiting or `helmet` yet.
- Emails are sent in the background without retries; they need valid SMTP credentials.
- Address search uses the free OpenStreetMap Nominatim service, which has usage limits and incomplete data for small streets.
- Complaints are not routed to departments automatically; an administrator assigns them.
- No automated front-end tests.

## Future enhancements
Edit-complaint screen, automatic routing by category, in-app notifications, rate limiting and security headers, refresh tokens, multiple photos per complaint, map clustering, front-end tests.