# Certification & Verification API Documentation

Base URL:
- **Local:** `http://127.0.0.1:4174` (proxied at `/api` in Vite dev)
- **Production (Vercel same-origin):** `https://sql-learning-platform-lac.vercel.app` (routes `/api/*` via `api/index.mjs` and `vercel.json`; leave `VITE_API_BASE_URL` unset)
- **Production (Optional standalone backend, e.g. Render):** Configure `VITE_API_BASE_URL` on Vercel to your backend URL (no trailing slash).

Session header used for candidate-scoped endpoints:
```http
X-User-Token: <client-generated-hex-token>
```

---

## Endpoints

| Method | Path | Auth / Scope | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check (`{ ok, dbReady, dialect, issuer, bankSize, uptimeSeconds }`, where `dialect` is `'postgres'` or `'sqlite'`). |
| `POST` | `/api/users/sync` | `X-User-Token` | Registers/loads user record and merges completed lesson slugs. |
| `GET` | `/api/certification/status` | `X-User-Token` | Returns lesson completion %, exam eligibility (`27/27`), config, topics, profile, and latest certificate. |
| `POST` | `/api/candidates` | `X-User-Token` | Creates or updates `CandidateProfiles` with server-side validation. |
| `POST` | `/api/exams/start` | `X-User-Token` | Returns `403` unless `27/27` lessons complete; starts randomized 40-question / 100-mark / 60-min attempt. |
| `GET` | `/api/exams/history` | `X-User-Token` | Lists candidate's attempts, scores, pass/fail status, and issued certificate IDs. |
| `GET` | `/api/exams/:attemptId` | `X-User-Token` | Returns active randomized questions (with `optionIndices` and **no correct answers or expected SQL leaked**); auto-submits if expired. |
| `PUT` | `/api/exams/:attemptId/answer` | `X-User-Token` | Auto-saves selected MCQ index, practical SQL draft, and flagged state. |
| `POST` | `/api/exams/:attemptId/run-sql` | `X-User-Token` | Runs read-only practical SQL preview safely against isolated Dataset A (`ecommerce`). |
| `POST` | `/api/exams/:attemptId/submit` | `X-User-Token` | Grades all 35 MCQs + 5 practicals server-side (Dataset A + hidden Dataset B), prevents double submission, issues certificate only if `>= 75%`. |
| `GET` | `/api/exams/:attemptId/results` | `X-User-Token` | Returns complete score summary, 9-topic performance report, and practical test-case results. |
| `GET` | `/api/certificates/:certificateId` | Public ID | Returns certificate display metadata (no email or phone). |
| `GET` | `/api/verify/:certificateId` | Public | Verifies certificate ID against registry, logs check in `CertificateVerification`, and **strictly excludes email and phone**. Returns `404` for invalid IDs. |

---

## Database & Runtime Notes

- **Dual-Mode Persistence (`server/db.mjs`):** Uses PostgreSQL when `DATABASE_URL_POOLED`, `DATABASE_URL`, or `POSTGRES_URL` is set (checked in that order), with SSL enabled automatically for non-localhost URLs. When all three are unset, it falls back to local SQLite (`sql.js`) at `SQLITE_DB_PATH` (default `server/data/certification.sqlite`).
- **No Secret Exposure:** `/api/health` and all public endpoints never return connection strings, credentials, or stack traces in production.
