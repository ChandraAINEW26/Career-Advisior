# AI Career Accelerator

An end-to-end, enterprise-style career platform for students and freshers: job discovery with simulated auto-apply, interview calendar, AI resume builder (ATS scoring, JD comparison, tailoring), AI career coach, AI mock interviews (voice / video / text), online code tests, interview preparation plans, application tracking and a mentor community.

The UI replicates the supplied *Career Accelerator* prototype (persona **Arjun Reddy**, final-year B.Tech CSE, Hyderabad). Everything runs locally with **no paid services and no database** – AI runs in a clearly-labelled **Mock (simulated)** mode unless you add a provider key.

## Quick start

Requires Node.js 20.6+ (developed on Node 25) and npm 10+.

```bash
npm install
npm run dev
```

* Web app: http://localhost:5173 (Vite, proxies `/api` to the API)
* API: http://localhost:4000/api (health: `/api/health`)

**Demo login:** `arjun.reddy@example.com` / `Demo@1234` (the sign-in page also has a *Use demo account* button).
All seeded students share that password: `divya.sharma@example.com`, … Staff accounts: `tpo@careeraccelerator.example.com` (placement officer), `admin@careeraccelerator.example.com` (college admin), `recruiter@careeraccelerator.example.com`.

### Production build

```bash
npm run build      # type-checks and builds backend + frontend
JWT_SECRET=$(openssl rand -hex 32) NODE_ENV=production npm start   # serves API + SPA on :4000
```

### Reset demo data

```bash
npm run reset            # wipes data/runtime and copies data/seed back in
npm run seed:generate    # regenerate data/seed/*.json deterministically (dates are relative to "today")
```

### Quality gates

```bash
npm run typecheck && npm run lint && npm test && npm run build     # or: npm run verify
```

## Configuration

Copy `.env.example` to `.env`. Key settings:

| Variable | Purpose |
|---|---|
| `JWT_SECRET` | Required in production. |
| `AI_MODE` | `mock` (default, no keys) or `live`. |
| `AI_PROVIDER` | `anthropic`, `openai` or `azure`, with the matching `*_API_KEY` (+ endpoint/deployment for Azure). |
| `DATA_DIR` | Writable JSON store, default `data/runtime`. |

In live mode the Coach, resume summary / bullets / cover letter, interview answer evaluation and code feedback call the configured model; if a call fails the app falls back to the mock engine and the UI badge says so. ATS scoring, JD matching, skill-gap and job scoring are deterministic rule engines and are always labelled *Simulated*. API keys never reach the browser.

## What is real vs. simulated

| Area | Behaviour |
|---|---|
| Auth, sessions, RBAC, validation, persistence, CRUD, search, notifications, calendar, community, mentors | **Real** (JSON repositories persisted in `data/runtime`). |
| AI feedback / ATS / matching | **Simulated** by default (rule-based). Live LLM optional. |
| Auto Apply / Apply | Recorded **inside the platform only** – nothing is sent to employers. |
| Outlook / Gmail calendar sync | **Simulated** provider adapters (swap in OAuth + Graph/Google API). |
| Code execution | JavaScript runs in a **browser Web Worker sandbox** (4 s timeout). Python / Java / C++ results are **simulated** and labelled. The server never executes user code. |
| Voice interview | Browser Speech Synthesis / Recognition / MediaRecorder; automatic **text fallback** when unsupported or denied. |
| Resume upload | File type, size and magic bytes are validated; parsing is simulated from your profile. PDF export = browser *Print → Save as PDF*. |
| Mentor application | Automated eligibility check (simulated review). |

## Project layout

```
backend/   Express 5 + TypeScript API  (routes, services, repositories, middleware, validators, ai)
frontend/  React 19 + Vite + Tailwind  (pages, layouts, components/ui, features, hooks, services, store, utils)
data/seed  34 JSON collections (read-only seed)     data/runtime  writable copy (git-ignored)
scripts/   seed generator + reset
docs/      REQUIREMENTS, SCREEN_MAPPING, ARCHITECTURE, API, COMPLETION_REPORT
tests/     test index (suites live beside the code)
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/API.md](docs/API.md), [docs/SCREEN_MAPPING.md](docs/SCREEN_MAPPING.md), [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) and [docs/COMPLETION_REPORT.md](docs/COMPLETION_REPORT.md).

## Deploy to Render

`render.yaml` is a Render Blueprint. In Render choose **New → Blueprint**, select this repository and apply it (or open `https://render.com/deploy?repo=https://github.com/ChandraAINEW26/Career-Advisior`). The free plan has an ephemeral disk, so demo data resets to the seed on every restart; attach a persistent disk and set `DATA_DIR` for durable data.
