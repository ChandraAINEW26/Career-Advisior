# API reference

Base URL `/api`. JSON in/out. Auth: `Authorization: Bearer <token>` from `/auth/login`. Errors: `{ "error": { "code", "message", "details?" } }` with codes `VALIDATION_ERROR` (400), `UNAUTHORIZED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `CONFLICT` (409), `RATE_LIMITED` (429), `INTERNAL_ERROR` (500), plus `BAD_REQUEST`, `BAD_JSON`, `PAYLOAD_TOO_LARGE`, `UPLOAD_ERROR`. List endpoints return `{ items, page, pageSize, total, pages, … }`.

| Group | Endpoints |
|---|---|
| Public | `GET /health`, `POST /auth/login`, `POST /auth/register`, `POST /auth/forgot-password`, `POST /auth/reset-password` |
| Session | `GET /auth/me`, `POST /auth/logout`, `GET /auth/sessions`, `DELETE /auth/sessions/:id`, `POST /auth/change-password` |
| Admin (placement officer / college admin / recruiter) | `GET /admin/overview`, `GET /admin/students` |
| Meta | `GET /ai/status`, `GET /dashboard`, `GET /search?q=`, `GET /meta/skills`, `GET /meta/companies` |
| Profile | `GET/PUT /profile`, `POST /profile/career-assessment`, `POST /profile/job-result`, `GET /profile/skill-gap`, `GET/PUT /preferences`, `GET/PUT /settings` |
| Jobs | `GET /jobs?tab=foryou|india|abroad|saved|auto&q&location&role&salaryMin&salaryMax&type&experience&workMode&minMatch&sort&page`, `GET /jobs/saved`, `GET /jobs/:id`, `POST|DELETE /jobs/:id/save` |
| Applications | `POST /applications`, `POST /applications/auto-apply`, `GET /applications`, `GET /applications/:id`, `PATCH /applications/:id/status`, `POST /applications/:id/withdraw`, `POST /applications/:id/schedule-interview`, `DELETE /applications/:id` |
| Resumes | `GET/POST /resumes`, `POST /resumes/upload`, `GET/PUT/DELETE /resumes/:id`, `POST /resumes/:id/{duplicate,primary,analyze,compare,tailor}`, `POST /resumes/:id/ai/{summary,bullets,skills,cover-letter}`, `GET /resumes/:id/export?format=txt|json`, `GET/POST/DELETE /cover-letters` |
| Coach | `GET /coach/prompts`, `GET/POST /coach/sessions`, `PATCH/DELETE /coach/sessions/:id`, `GET /coach/sessions/:id/messages`, `POST /coach/attachments`, `POST /coach/messages` |
| Interviews | `GET /interviews/options`, `GET/POST /interviews/sessions`, `GET /interviews/sessions/:id`, `POST …/answers`, `PATCH …/progress`, `POST …/complete`, `GET /interviews/reports`, `GET/DELETE /interviews/reports/:id`, `POST /interviews/reports/:id/retake`, `GET /reports` (unified) |
| Coding | `GET /coding/languages`, `GET /coding/problems`, `GET /coding/problems/:id`, `POST /coding/sessions`, `GET /coding/sessions/:id`, `POST /coding/run` (simulated), `POST /coding/sessions/:id/submissions`, `POST /coding/sessions/:id/complete`, `GET /coding/reports`, `GET/DELETE /coding/reports/:id`, `POST /coding/reports/:id/retake` |
| Prep & learning | `GET /prep/plan`, `POST /prep/plan/generate`, `GET/POST /prep/resources`, `DELETE /prep/resources/:id`, `PUT /prep/resources/:id/progress`, `GET /learning` |
| Community | `GET /community/{categories,sidebar}`, `GET/POST /community/posts`, `GET/PUT/DELETE /community/posts/:id`, `POST /community/posts/:id/{like,bookmark,share,comments}`, `DELETE /community/comments/:id` |
| Mentors | `GET /mentors`, `GET /mentors/:id`, `POST /mentors/:id/connect`, `GET /mentor-requests/{incoming,outgoing}`, `POST /mentor-requests/:id/respond`, `DELETE /mentor-requests/:id`, `POST /mentor/eligibility`, `POST /mentor/apply`, `GET /mentor/application` |
| Calendar | `GET/POST /calendar/events`, `GET/PUT/DELETE /calendar/events/:id`, `GET /calendar/sync`, `POST /calendar/sync/:provider/connect`, `POST|DELETE /calendar/sync/:provider` |
| Notifications | `GET /notifications`, `GET /notifications/unread-count`, `POST /notifications/read-all`, `PATCH|DELETE /notifications/:id` |

AI-backed responses include `meta: { mode: 'mock'|'live', provider, simulated, label, fallbackReason? }`.
