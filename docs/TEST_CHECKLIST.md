# Manual test checklist (tick each one after YOU have run it)

## Authentication and authorization
- [ ] Register a citizen with valid data -> lands on the citizen dashboard
- [ ] Register with a duplicate email -> error shown
- [ ] Register with a short password / bad email -> field errors
- [ ] Log in with a wrong password -> "Invalid email or password"
- [ ] Refresh the page while logged in -> still logged in
- [ ] Citizen opens /departments or /users -> redirected to dashboard
- [ ] Call `GET /api/users` with a citizen token -> 403
- [ ] Call `GET /api/issues` with no token -> 401
- [ ] Citizen A requests citizen B's issue id -> 403

## Complaints
- [ ] Submit a complaint with a photo (Cloudinary configured) -> image visible on the detail page
- [ ] Submit without a map pin -> blocked with an error
- [ ] Submit a file over 5MB / a non-image -> rejected
- [ ] Complaint appears in My complaints, status Submitted, timeline has 1 entry
- [ ] Search, status filter and category filter narrow the list; Clear resets
- [ ] Delete a Submitted complaint -> confirmation modal, then removed

## Assignment and status flow
- [ ] Admin moves Submitted -> Under Review
- [ ] Admin assigns to a department (+ officer) -> status Assigned, timeline updated
- [ ] Officer of that department sees it; an officer of another department does not
- [ ] Officer: In Progress with a note, then Resolved with a photo
- [ ] Citizen sees each change in the timeline and "Latest updates"
- [ ] Citizen reopens a Resolved complaint (comment required) -> Reopened
- [ ] Admin rejects without a comment -> blocked
- [ ] Try an invalid transition via API (e.g. Submitted -> Resolved) -> 400

## Dashboards
- [ ] Admin stat cards and charts change after creating/updating complaints (no hard-coded numbers)
- [ ] Department performance table shows assigned/resolved counts
- [ ] Map shows pins; popup links to the detail page
- [ ] Officer and citizen dashboards show only their own scope
