# CivicTrack - Local Issue Reporting and Resolution Platform

Citizens report public infrastructure problems (potholes, leaks, garbage, streetlights, drainage) with a photo and a map pin, and follow them to resolution. Department officers work the complaints assigned to them. Administrators assign, monitor and analyse everything.

> Full README sections (screenshots, testing results, Code0 experience) are completed in the documentation phase. This file covers setup and the essentials.

## Tech stack
MongoDB + Mongoose, Express, React (Vite), Node.js, Tailwind CSS 3, React Router, Axios, JWT, bcrypt (`bcryptjs`), Cloudinary, Leaflet + OpenStreetMap, Recharts, react-hot-toast.

## Quick start

**Prerequisites:** Node 18+, a MongoDB Atlas (or local) database. Cloudinary is optional for local use.

```bash
# 1. Backend
cd server
cp .env.example .env        # then fill MONGO_URI and JWT_SECRET (and Cloudinary keys)
npm install
npm run seed                # admin + 6 departments + 1 officer each
npm run seed -- --demo      # optional: demo citizen + 20 demo complaints for charts/map
npm run dev                 # http://localhost:5000

# 2. Frontend (new terminal)
cd client
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

Windows PowerShell: use `copy .env.example .env` instead of `cp`.

### Seeded logins
| Role | Email | Password |
|---|---|---|
| Admin | `admin@civictrack.com` (from `.env`) | `Admin@123` (from `.env`) |
| Officer | printed by the seed script, e.g. `officer.roads.transport@civictrack.com` | `Officer@123` |
| Citizen (demo flag) | `citizen@civictrack.com` | `Citizen@123` |

These are development credentials. Change them before any real deployment.

## Environment variables
| File | Variable | Purpose |
|---|---|---|
| server/.env | `PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN` | server + database + auth |
| server/.env | `CLIENT_URL` | allowed frontend origin(s), comma-separated (CORS) |
| server/.env | `CLOUDINARY_*` | image uploads (if blank, photos are skipped) |
| server/.env | `ADMIN_*` | first admin created by the seed script |
| client/.env | `VITE_API_URL` | API base URL |
| client/.env | `VITE_DEFAULT_LAT/LNG` | default map centre |

## Architecture
React (Vite) -> Axios (JWT header) -> Express routes -> middleware (`protect`, `authorize`, `multer`) -> controllers -> Mongoose models -> MongoDB. Images stream from memory to Cloudinary. Any error flows to one central error handler.

```
server/src  config/ models/ controllers/ routes/ middleware/ utils/ seed/
client/src  api/ context/ hooks/ routes/ layouts/ components/{layout,common,dashboard,issues,map}/ pages/{auth,citizen,officer,admin}/
```

## Data model
`User` (role, department) - `Department` (officers) - `Issue` (reportedBy, assignedDepartment, assignedOfficer, status, priority, lat/lng, area, resolvedAt) - `IssueUpdate` (issueId, updatedBy, previousStatus, newStatus, comment, images) = the timeline.

## Status rules
| Role | Allowed |
|---|---|
| Citizen | Resolved -> Reopened (own complaint, comment required) |
| Officer | Assigned -> In Progress -> Resolved; Reopened -> In Progress |
| Admin | Submitted/Under Review/Reopened -> Assigned (via assign), Under Review, Rejected (comment required), plus the officer moves |

## API
All routes except register/login need `Authorization: Bearer <token>`. Responses: `{ success, data }` or `{ success: false, message, errors? }`.

| Method | Endpoint | Access |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | public |
| GET | /api/auth/me | any |
| POST | /api/issues (multipart: `image`) | citizen |
| GET | /api/issues?status=&category=&priority=&search=&page=&limit= | role-scoped |
| GET | /api/issues/my-issues | citizen |
| GET | /api/issues/stats | role-scoped aggregates |
| GET | /api/issues/map | role-scoped |
| GET | /api/issues/updates/recent | citizen |
| GET | /api/issues/:id, /api/issues/:id/timeline | owner / assigned officer / admin |
| PUT | /api/issues/:id | owner, while Submitted |
| PATCH | /api/issues/:id/status (multipart: `images`) | per state machine |
| PATCH | /api/issues/:id/assign | admin |
| DELETE | /api/issues/:id | owner while Submitted, or admin |
| GET | /api/departments | any |
| POST/PUT/DELETE | /api/departments[/:id] | admin |
| GET/POST/PUT/DELETE | /api/users[/:id] | admin |

## Known limitations
- No edit-complaint screen in the UI (the `PUT` endpoint exists).
- JWT is kept in `localStorage` (httpOnly cookies would be safer).
- No email/push notifications; citizens see updates in the timeline and dashboard feed.
- No automated test suite yet; testing is manual (see `docs/TEST_CHECKLIST.md`).

## Future enhancements
Edit-complaint UI, notifications (email/in-app), rate limiting and `helmet`, refresh tokens, automated tests, multiple photos per complaint, map clustering.
