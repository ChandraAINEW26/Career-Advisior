# Tests

Automated tests live next to the code they exercise:

| Suite | Location | Command |
|---|---|---|
| Backend API / integration / workflow tests (vitest + supertest, isolated seed copy per file) | `backend/tests/*.test.ts` | `npm test -w backend` |
| Frontend unit / component tests (vitest + Testing Library) | `frontend/src/__tests__/*.test.tsx` | `npm test -w frontend` |
| Everything (type-check → lint → tests → production build) | – | `npm run verify` |

`backend/tests/workflows.test.ts` contains one end-to-end test per business workflow (jobs → tailor → apply → track, resume → ATS → export, coach → learning, mock interview → report → prep plan, code test → report, community → mentor request, become a mentor, application → interview → calendar → notification).
