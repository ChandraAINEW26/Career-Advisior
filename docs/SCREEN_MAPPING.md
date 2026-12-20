# Screen mapping (PDF slide → route → implementation)

| PDF slide | Screen | Route | Implementation |
|---|---|---|---|
| 11 | Sign In / Register / Forgot Password | `/login` `/register` `/forgot-password` | `pages/Login.tsx`, `Register.tsx`, `ForgotPassword.tsx`, `layouts/AuthLayout.tsx` |
| 12 | Dashboard | `/dashboard` | `pages/Dashboard.tsx` |
| 13 | Job Discovery + Auto Apply | `/jobs`, `/jobs?tab=…&job=<id>` | `pages/Jobs.tsx`, `features/jobs/JobParts.tsx` (drawer, apply, schedule) |
| 14 | Interview Calendar | `/calendar` | `pages/Calendar.tsx` |
| 15 | Resume Builder – My Resume | `/resume-builder` | `pages/ResumeBuilder.tsx` (`MyResume`), `features/resume/ResumePreview.tsx` |
| 16 | Resume Builder – Tailor Resume | `/resume-builder?tab=tailor&jobId=` | `ResumeBuilder.tsx` (`Tailor`) |
| 17 | Resume Builder – Compare with JD | `/resume-builder?tab=compare&jobId=` | `ResumeBuilder.tsx` (`Compare`) |
| 18 | AI Career Coach | `/career-coach` | `pages/Coach.tsx` |
| 20 | Mock Interview – configuration | `/mock-interview` | `pages/MockInterview.tsx` |
| 21 | Mock Interview – start / readiness | `/mock-interview/start` | `pages/StartInterview.tsx` |
| 22 | Mock Interview – audio in progress | `/mock-interview/session/:id` | `pages/InterviewSession.tsx` |
| 23 | Mock Interview – completion | `/mock-interview/completed/:id` | `pages/InterviewComplete.tsx` |
| 25 | Code Test – introduction | `/mock-interview?tab=code` | `MockInterview.tsx` (`CodeIntro`) |
| 26 | Code Test – interactive | `/code-test/session/:id` | `pages/CodeSession.tsx`, `features/code/*` (Monaco + Web Worker) |
| 27 | Code Test – completion | `/code-test/completed/:id` | `pages/CodeComplete.tsx` |
| 29 | Mock Interview Report | `/reports/interview/:id` | `pages/InterviewReport.tsx` |
| 30 | Code Test Report | `/reports/code/:id` | `pages/CodeReport.tsx` |
| 31 | AI Interview Preparation | `/interview-prep` | `pages/InterviewPrep.tsx` |
| 32 | My Applications – Applied Jobs | `/applications` | `pages/Applications.tsx` (`Applied`) |
| 33 | My Interview Preparation Reports | `/applications?tab=reports` | `Applications.tsx` (`Reports`) |
| 34 | Mentor Community Feed | `/community` | `pages/Community.tsx` (`Feed`) |
| 35 | Become a Mentor | modal on `/community` | `Community.tsx` (`BecomeMentor`) |
| 36 | Find a Mentor | `/community?tab=mentors`, `/mentors/:id` | `Community.tsx` (`Mentors`), `pages/MentorProfile.tsx` |
| – | Saved Jobs | `/saved-jobs` | `Jobs.tsx` (`saved` prop) |
| – | Notifications | `/notifications` | `pages/Notifications.tsx` |
| – | Profile / Settings / Job Preferences | `/profile` `/settings` `/preferences` | `Profile.tsx`, `Settings.tsx`, `Preferences.tsx` |
| – | Learning & Upskilling | `/learning` | `pages/Learning.tsx` |

Shared chrome (gradient header, global search ⌘K, Quick Actions, AI button, notification bell with badge, profile menu, collapsible sidebar) lives in `layouts/AppLayout.tsx`. Illustrations (robot, waveform, stairs, confetti) are inline SVG components in `components/Illustrations.tsx` – no screenshots are used as backgrounds.

**Intentional deviations from the prototype:** KPI values are computed from data (e.g. 12 applications rather than the slide's 145) so every number is consistent across screens; text is English only; "Download resume as PDF" uses the browser's *Print → Save as PDF*.
