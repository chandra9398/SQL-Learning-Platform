# Structured Queries — SQL Learning Platform

An original, interactive visual SQL learning studio inspired by the editorial-engineering experience of Well-Structured Queries — rebuilt with **React 19**, **TypeScript**, **Vite**, **Tailwind CSS**, **Framer Motion**, **Zustand**, **React Flow**, **i18next** (6 languages with first-class Telugu), and an **Express 5 + SQLite (`sql.js`)** certification backend.

![Learning Studio](docs/screenshots/learning-studio.png)

| Bilingual Certificate (English + తెలుగు) | English Certificate | Mobile Telugu |
| :---: | :---: | :---: |
| ![Bilingual Certificate](docs/screenshots/certificate-bilingual-en-te.png) | ![English Certificate](docs/screenshots/certificate-english.png) | ![Mobile Telugu](docs/screenshots/mobile-telugu.png) |

Every step links three live zones together:

```text
DATABASE  →  SQL QUERY  →  QUERY RESULT  →  APPLICATION UI (shop.app)
```

Hover any row in the database table, query result slab, app preview, or right-hand Result set panel to trace its exact lineage across the entire pipeline.

---

## Features

- **9 Chapters · 27 Lessons · 108 Guided Steps**:
  1. Database Fundamentals
  2. SELECT Queries
  3. Filtering and Sorting
  4. SQL Joins (INNER, LEFT, RIGHT, FULL OUTER, CROSS, Multi-Table & Self-Join)
  5. Aggregation (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`, `GROUP BY`, `HAVING`)
  6. Subqueries and CTEs (`EXISTS`, `NOT EXISTS`, `WITH`, `WITH RECURSIVE`, `UNION`, `INTERSECT`, `EXCEPT`)
  7. Window Functions (`OVER()`, `PARTITION BY`, `ROW_NUMBER`, `RANK`, `DENSE_RANK`, running totals, `LAG`, `LEAD`)
  8. Indexes and Query Performance (B-tree seeks, composite indexes, `EXPLAIN QUERY PLAN`)
  9. Transactions and Database Design (`INSERT`, `UPDATE`, `DELETE`, ACID `BEGIN`/`COMMIT`/`ROLLBACK`, normalization)
- **Real In-Browser SQL Execution (`sql.js`)**: Runs SQLite 3 inside WebAssembly safely in the browser—zero production DB exposure. Write/transaction lessons execute inside ephemeral scratch clones.
- **Interactive Database & Schema Explorer (`/tables` & `/tables/:id`)**: React Flow ER relationship diagram for `ecommerce` (`products`, `customers`, `orders`, `order_items`, `employees`), PK/FK badges, column inspector, clickable row tracing showing linked foreign-key records across tables.
- **Isolated SQL Lab (`/practice`)**: Syntax-highlighted SQL editor, `Ctrl+Enter` execution, presets, live `EXPLAIN QUERY PLAN`, schema sidebar, query history, and one-click Reset DB.
- **10 Graded SQL Challenges (`/challenges`)**: Live verification against canonical expected outputs in clean SQLite clones, hints, solution reveal, and persisted completion badges.
- **Cheatsheets (`/cheatsheets`)** & **Progress Tracker (`/progress`)**: Filterable one-page syntax references with clipboard copy and persistent local-storage progress tracking.
- **Polish & Accessibility**: Warm light & dark themes, Inter Variable & JetBrains Mono Variable fonts, slide-over or pinnable course sidebar, global search palette (`Ctrl+K` or `/`), interface localization (`EN`, `ES`, `FR`, `DE`, `HI`, `JA`), settings popover (density, execution-order bar, auto-fit camera, reduced motion, reset progress), responsive mobile layout, and keyboard shortcuts (`ArrowLeft`/`ArrowRight`, `P` autoplay, `R` replay, `F` reset view).

---

## Requirements

- Node.js `>= 20` (tested on Node `v26.13.0`)
- npm `>= 10`

---

## Installation & Local Development

```bash
npm install
npm run dev
```

The `postinstall` script (`scripts/copy-wasm.mjs`) copies `sql-wasm.wasm` from `node_modules/sql.js/dist/sql-wasm.wasm` into `public/sql-wasm.wasm` so the SQLite engine runs offline with zero external CDN requests.

---

## Testing & Verification

```bash
# TypeScript strict check + production Vite build
npm run build

# Verify every executable lesson query, order total audit, and challenge solution against real sql.js
npm run verify:sql

# Run full-stack Express + SQLite certification server (serves API + built dist/ at http://127.0.0.1:4174)
npm run server

# Verify end-to-end Phase 13 certification exam, anti-cheat grading, certificate issuance, and public verification
npm run verify:exam

# Verify 6-language i18n key parity + 100% Telugu coverage (108 steps + 50 exam questions)
npm run verify:i18n
```

---

## Phase 14 — Multilingual Language Support (6 Languages, First-Class Telugu)

- **Framework & Font Bundling:** Powered by `i18next` + `react-i18next` with locally self-hosted Unicode Indic webfonts (`@fontsource/noto-sans-telugu`, `@fontsource/noto-sans-devanagari`, `@fontsource/noto-sans-tamil`, `@fontsource/noto-sans-kannada`, `@fontsource/noto-sans-malayalam`) so complex-script ligatures render offline and export cleanly into PNG/PDF certificates with zero CORS issues.
- **Supported Languages (`src/locales/{en,te,hi,ta,kn,ml}/{common,lessons,exams,certificates}.json`):**
  1. English (`en`, default)
  2. Telugu (`te` — **తెలుగు**, full coverage across UI, all 9 chapters, all 27 lessons, all 108 guided steps, all 50 exam questions/options/explanations, results, and certificates)
  3. Hindi (`hi` — **हिन्दी**)
  4. Tamil (`ta` — **தமிழ்**)
  5. Kannada (`kn` — **ಕನ್ನಡ**)
  6. Malayalam (`ml` — **മലയാളം**)
- **SQL Preserved Verbatim:** SQL keywords, queries, table names, and column names always stay unchanged in English across all languages.
- **Multilingual & Bilingual Certificates:** Choose any of the 6 languages OR **English + తెలుగు (Bilingual)** on the certificate view — keeping the exact same Certificate ID, Verification Code, and QR verification URL while exporting crisp PDF and PNG files.

---

## Phase 13 — SQL Final Examination & Certification System

- **Backend API (`server/index.mjs`) + SQLite Persistence (`server/db.mjs` → `server/data/certification.sqlite`)**:
  - Models: `Users`, `CandidateProfiles`, `ExamQuestions`, `ExamAttempts`, `ExamAnswers`, `Certificates`, `CertificateVerification`.
  - **50-Question Bank (`server/questionBank.mjs`)**: 42 MCQs (`2 marks` each) + 8 Practical SQL coding questions (`6 marks` each). Each attempt draws a fresh randomized set of **35 MCQs + 5 Practicals = 40 questions / 100 marks** (`60 minutes`, `75%` pass threshold, no negative marking) with randomized option order and zero answer leaks.
  - **Isolated Server-Side SQL Grading (`server/sqlGrader.mjs`)**: Blocks DDL/writes/`PRAGMA`/multi-statement/hardcoded-literal cheating and executes practical submissions inside ephemeral SQLite clones against both Dataset A (visible) and hidden Dataset B.
- **Frontend Routes**:
  - `/certification` — Dashboard (locked behind 27/27 lesson completion with `SQL CERTIFICATION` menu inside the course sidebar).
  - `/certification/register` — Candidate Information Form with review & confirmation step.
  - `/certification/exam/:attemptId` — Live exam studio (countdown timer, 40-question navigator, auto-save, mark-for-review, SQL editor with preview, double-submit guard, auto-submit on expiry).
  - `/certification/results/:attemptId` — Automatic evaluation, 6-KPI summary, 9-topic performance chart, improvement feedback, and practical test-case report.
  - `/certification/certificate/:certificateId` — Responsive landscape A4 certificate (`ivory/navy/gold`), real scannable QR code, **Download PDF (`jsPDF`)**, **Download PNG (`html-to-image`)**, **Print (`@media print` A4 landscape)**, **Copy Verification Link**, **Share**, and **Add to LinkedIn** modal.
  - `/certification/history` — Personal attempt history, results links, certificates, and retake workflow.
  - `/verify/:certificateId` — Public certificate verification registry (strictly omits email and phone numbers).
- **Important Note:** Issued certificates are independent educational credentials created by **Structured Queries** and do not claim government accreditation, university recognition, or third-party licensure.

---

## Project Structure

```text
src/
  components/
    animations/          # FlowCanvas (pan/zoom/SVG links), StepCard
    application-preview/ # AppPreviewSlab (shop.app live preview)
    common/              # Logo, ToastHost
    database/            # TableSlab, BTreeViz, QueryPlanViz, SchemaGraph (React Flow)
    layout/              # AppHeader, CourseDrawer, SearchPalette, LanguageMenu, SettingsPopover
    navigation/          # StepsBar
    query-results/       # ResultSlab, ResultCard
    sql-editor/          # SqlCard, SqlPlaygroundEditor
  data/
    chapters/            # 9 curriculum chapters
    datasets/            # Canonical ecommerce SQLite DDL + seed SQL
    lessons/             # 27 full lessons (108 guided steps)
    schemas/             # Table & FK relationship metadata
    challenges.ts        # 10 graded SQL challenges
    cheatsheets.ts       # 9 chapter cheatsheets
    i18n.ts              # Localized UI chrome (6 languages)
  engine/
    sql/                 # sqliteEngine.ts, highlighter.ts, validator.ts
    visualization/       # provenance.ts (cross-panel row lineage)
  hooks/                 # useKeyboardShortcuts, useMediaQuery
  pages/                 # Home, LessonPage, TablePage, PracticePage, ChallengesPage, CheatsheetsPage, ProgressPage, NotFound
  store/                 # useAppStore.ts (Zustand + persist)
  styles/                # tokens.css, app.css
  types/                 # Shared TypeScript interfaces
```

---

## Deployment

> **Live Website URL:** *Add your deployed Vercel URL here once deployed (e.g., `https://sql-learning-platform.vercel.app`).*

### Environment Variables
Copy `.env.example` to `.env` for local overrides (never commit `.env`):
- **Frontend (Vercel):** `VITE_API_BASE_URL` → your deployed Render backend URL (no trailing slash).
- **Backend (Render):** `NODE_ENV=production`, `HOST=0.0.0.0`, `ALLOWED_ORIGINS`, `SQLITE_DB_PATH=/var/data/certification.sqlite`.

### 1. Backend API (Render — Persistent SQLite)
A ready-to-use Blueprint is included in [`render.yaml`](render.yaml):
1. Connect your `SQL-Learning-Platform` GitHub repo on [Render](https://render.com).
2. Deploy via **Blueprint** (creates `sql-learning-platform-api` with a **1 GB persistent disk** at `/var/data`, health check `/api/health`, and `node server/index.mjs`).
3. Set `ALLOWED_ORIGINS` to your deployed Vercel frontend URL.
4. Full API contract: [`API.md`](API.md).

### 2. Frontend (Vercel — SPA + WASM)
[`vercel.json`](vercel.json) configures build command (`npm run build`), output directory (`dist`), SPA route rewrites, security headers, and `/sql-wasm.wasm` MIME/caching headers:
1. Import `SQL-Learning-Platform` on [Vercel](https://vercel.com).
2. Add environment variable `VITE_API_BASE_URL` pointing to your Render backend URL.
3. Deploy — every push to `main` triggers automatic CI (`.github/workflows/ci.yml`) and automatic Vercel + Render deployment.

---

## License

Licensed under the [MIT License](LICENSE). All sample datasets, lesson content, and visual assets are original. Certificates issued by this platform are independent educational credentials and do not claim government, university, or third-party accreditation.
