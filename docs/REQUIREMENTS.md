# Requirements

Source of truth: *Career Accelerator.pdf* (slides 8–36) plus the project brief. Status: ✅ implemented · 🟡 implemented as simulation (labelled in UI) · ⛔ out of scope for this build.

## Functional requirements

| # | Module | Requirement | Status |
|---|---|---|---|
| F1 | Auth | Sign in / register / forgot + reset password, remember-me, server-side revocable sessions, change password, session list/revoke | ✅ (reset token is returned in-response outside production; production would e-mail it 🟡) |
| F2 | Dashboard | Greeting banner with next best action, 5 KPI cards, recommended jobs (tabs, quick apply, review & tailor), resume card, career progress, quick access, recent activity, insight charts, career assessment modal | ✅ |
| F3 | Jobs | For You / India / Abroad / Saved / Auto Applied tabs with live counts; search, location/role/salary/type/experience/work-mode/min-match filters with removable chips; sort; pagination; select-all + Auto Apply; job details drawer with skill-match, similar jobs; apply modal with resume + cover letter choice; save/unsave | ✅ (Auto Apply 🟡) |
| F4 | Preferences | Roles, locations, salary, job type, work mode, industries, abroad, auto-apply enable / weekly limit / min match | ✅ |
| F5 | Calendar | Week/Month/Day FullCalendar, Job Interviews vs All Events, create/edit/delete, reminders, upcoming list, Outlook/Gmail connect + sync | ✅ (provider sync 🟡) |
| F6 | Resume Builder | My Resume editor (all sections, reorder, templates, multiple resumes, primary, duplicate, delete, upload), live preview, print/PDF, TXT export, ATS score + suggestions, AI summary/bullets/cover letter, Tailor (keyword selection → tailored copy), Compare with JD (5-factor match, matched/missing keywords) | ✅ (AI 🟡 in mock mode) |
| F7 | AI Career Coach | Chat with history, search, pin, delete, suggested prompts, attachments, profile/resume-aware replies | ✅ (mock engine 🟡, live optional) |
| F8 | Mock Interview | Setup (type/role/experience/mode), readiness check, spoken questions, live transcript, 3-min timer, pause/skip/stop&next/end, typed fallback, video preview, completion screen, previous interviews, retake | ✅ |
| F9 | Code Test | 32 problems with 164 test cases, role-based selection, Monaco editor, 4 languages, countdown, visible/hidden/custom tests, run/reset/format/submit, completion + report | ✅ (JS sandboxed; others 🟡) |
| F10 | Reports | Interview report (score, radar insights, strengths, per-question analysis, audio playback, suggested answers) and Code report (evaluation, test cases, complexity, feedback); unified list with filters/sort/pagination, retake, delete | ✅ |
| F11 | Interview Prep | AI plan from resume + reports (4 weeks), performance cards, topic library with filters/pagination, add resource (link or PDF/DOCX upload), progress tracking | ✅ |
| F12 | My Applications | Applied jobs table with stats, filters, status updates, withdraw/remove, timeline drawer, schedule interview; reports tab | ✅ |
| F13 | Community | Feed (create/edit/delete, comment, like, bookmark, share), filters, sidebar stories/requests | ✅ |
| F14 | Mentors | Find a Mentor (filters, popular tech, cards), profile page, connect with message, incoming/outgoing requests (accept/decline/cancel), Become a Mentor with eligibility rules and approval | ✅ (review automation 🟡) |
| F15 | Support | Notifications (read/unread/delete/bulk), Profile editor, Settings (notifications, privacy, AI mode, password, sessions), Learning & Upskilling (readiness, gaps, roadmap, resources, certifications), global search, quick actions | ✅ |

## Non-functional requirements

| Area | Implementation |
|---|---|
| Security | bcrypt password hashing, JWT + revocable sessions, RBAC (student / mentor / recruiter / college_admin / placement_officer), helmet headers, CORS allow-list, rate limiting (global + auth), zod validation on every write, HTML stripping, upload extension + MIME + magic-byte checks, no server-side code execution, no secrets in the browser |
| Reliability | Atomic JSON writes (tmp + rename), centralised error handler with stable error codes, idempotent completion endpoints |
| Observability | Structured JSON request/event logs |
| Accessibility | Semantic landmarks, labelled controls, `aria-*` for tabs/switches/timers/live regions, keyboard-operable dialogs/menus, visible focus, colour not the only status signal |
| Responsiveness | Collapsible sidebar, mobile drawer navigation, wrapping toolbars, scrollable tables |
| Maintainability | TypeScript strict on both sides; repository interface isolates storage (swap JSON for PostgreSQL by implementing `Repository<T>`); provider-independent AI service |
| Data | 34 seeded collections meeting all minimum volumes (asserted by tests); `npm run reset` |
