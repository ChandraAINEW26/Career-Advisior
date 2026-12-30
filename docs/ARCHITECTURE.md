# Architecture

```
Browser (React SPA) ──/api (JWT)──► Express 5 API ──► services ──► repositories ──► JSON files (data/runtime)
                                         │                         └─ swap: PostgreSQL implementation of Repository<T>
                                         └──► aiService ──► mock engines │ live provider (Anthropic / OpenAI / Azure) via fetch
```

## Backend (`backend/src`)
| Folder | Responsibility |
|---|---|
| `routes/index.ts` | HTTP surface; thin handlers (acts as the controller layer – `controllers/` is intentionally empty), applies `authenticate`, `requireRole`, `validate(schema)` |
| `services/*.service.ts` | Business rules: jobs & applications, resumes, coach, interviews, coding, prep/learning, community & mentors, calendar, notifications, profile/dashboard, auth, search, admin |
| `repositories/` | `Repository<T>` interface, `JsonRepository` (in-memory cache + atomic write, copy-from-seed on first use), `repo(name)` registry |
| `middleware/` | auth (JWT + session lookup), RBAC, security (helmet, CORS, rate limits, sanitiser), upload validation (multer memory storage + magic bytes), validation, error handler |
| `validators/schemas.ts` | zod schemas for all inputs |
| `ai/` | `index.ts` (`aiService.run(feature, mockFn, liveFn?)` → `{data, meta}`), `mock.ts` (deterministic engines: skill extraction, ATS, JD match, skill gap, answer evaluation, coach, plan builder, simulated execution), `live.ts` (provider adapters), `text.ts` |
| `config.ts`, `logger.ts`, `errors.ts` | env config, JSON logging, `AppError` helpers |

### Key design decisions
* **Provider-independent AI** – every AI feature has a mock implementation and an optional live one; responses carry `meta {mode, provider, simulated, label, fallbackReason}` which the UI renders as a badge. Failures in live mode fall back to mock and say so.
* **Sessions** – JWTs embed a session id that must exist in the `sessions` collection, so logout/password change revokes immediately.
* **Code execution** – the server never runs submitted code. JS is evaluated in a browser Web Worker (terminated on timeout) and the client reports per-test results; other languages use a heuristic simulator, flagged `executionMode: 'simulated'` in submissions and reports.
* **Auto Apply / calendar sync** – adapters record work in the platform only; replace the adapter bodies to integrate real services.
* **Seed vs runtime** – `data/seed` is read-only; `data/runtime` is created on first run and is what the app mutates.

## Frontend (`frontend/src`)
`pages/` route components · `layouts/` shells · `components/ui/` design-system primitives (Button, Card, Tabs, Modal, Drawer, Dropdown, Progress, ScoreRing, …) · `features/` cross-page units (job drawer/apply, resume preview, code runner) · `hooks/` (`useApi`, speech/recorder) · `services/api.ts` (typed fetch client, token store, 401 handling) · `store/` (zustand: auth, UI/toasts) · `utils/`.
Routes are lazy-loaded; Monaco and its workers load only on the code-test screen.

## Storage: JSON or PostgreSQL
`repo(name)` returns a `PostgresRepository` when `DATABASE_URL` is set, otherwise a `JsonRepository`; services are unchanged. Each collection is a table (`jobApplications` → `job_applications`) with `id`, `seq` (insertion order) and `data` (json). `app_files` holds uploads and `app_seeded_collections` records which seed files were loaded, so each loads once.
