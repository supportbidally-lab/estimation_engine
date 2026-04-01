# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── estimator/          # React+Vite frontend (A2Z Millwork Smart Estimator)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts, run via `pnpm --filter @workspace/scripts run <script>`
├── pnpm-workspace.yaml     # pnpm workspace (artifacts/*, lib/*, lib/integrations/*, scripts)
├── tsconfig.base.json      # Shared TS options (composite, bundler resolution, es2022)
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck` (which runs `tsc --build --emitDeclarationOnly`). This builds the full dependency graph so that cross-package imports resolve correctly. Running `tsc` inside a single package will fail if its dependencies haven't been built yet.
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck; actual JS bundling is handled by esbuild/tsx/vite...etc, not `tsc`.
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array. `tsc --build` uses this to determine build order and skip up-to-date packages.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/` and use `@workspace/api-zod` for request and response validation and `@workspace/db` for persistence.

- Entry: `src/index.ts` — reads `PORT`, starts Express
- App setup: `src/app.ts` — mounts CORS, JSON/urlencoded parsing (100mb limit for base64 PDFs), routes at `/api`
- Routes: `src/routes/index.ts` mounts sub-routers; `src/routes/health.ts` exposes `GET /health`
- Estimator routes: `src/routes/estimator/` — `analyse.ts`, `generate.ts`, `email.ts`, `download.ts`, `deliverable.ts`
- Takeoff route: `src/routes/takeoff.ts` — standalone QTO tool with multer file upload, polling-based AI analysis, PDF/Excel download
- Takeoff services: `src/services/takeoffTypes.ts`, `src/services/takeoffPdf.ts`, `src/services/takeoffExcel.ts`
- Auth routes: `src/routes/auth.ts` — Replit OIDC login/logout/callback/user
- Stripe routes: `src/routes/stripe.ts` — checkout, subscription management, products, webhook
- Libraries: `src/lib/estimate.ts`, `src/lib/excel-builder.ts`, `src/lib/pdf-builder.ts`, `src/lib/pdf-deliverable.ts`, `src/lib/storage.ts`, `src/lib/stripeClient.ts`, `src/lib/stripeService.ts`, `src/lib/auth.ts`
- Middleware: `src/middlewares/authMiddleware.ts` — Replit Auth session validation, attaches `req.user` and `req.isAuthenticated()`
- Webhook handlers: `src/lib/webhookHandlers.ts` — Stripe webhook event processing
- Depends on: `@workspace/db`, `@workspace/api-zod`, `@anthropic-ai/sdk`, `exceljs`, `pdfkit`, `multer`, `resend`, `@swc/helpers`, `stripe`, `stripe-replit-sync`, `openid-client`
- esbuild externals: `pdfkit`, `fontkit`, `exceljs`, `multer`, `stripe-replit-sync`, `openid-client` (must stay external due to native modules/path traversal)
- `pnpm --filter @workspace/api-server run dev` — run the dev server
- `pnpm --filter @workspace/api-server run build` — production esbuild bundle (`dist/index.cjs`)

### `artifacts/estimator` (`@workspace/estimator`)

A2Z Millwork Design LLC Smart Estimator v2.0 — AI-Powered Commercial Estimating Platform with 6 deliverables:

**Platform Capabilities (Six AI Tools, One Upload):**
1. **Online Takeoff** — AI-powered quantity extraction from uploaded drawings
2. **Scope of Work Analysis** — Level → Room → Item breakdown with categories, quantities, units, base hours
3. **RFI Generation** — Auto-identifies missing info, ambiguous details, coordination gaps → exported as RFI log
4. **Detailed Project Report** — Executive summary, complexity rating, drawing coverage matrix, recommendations
5. **Online Estimation** — Ballpark cost range with adjustable multipliers → Excel workbook + PDF report
6. **Risk Analysis Report** — Flags coordination issues, material risks, long-lead items, MEP conflicts, constructability concerns

**5-Step Wizard Flow:**
1. **Step 1 (Project Info)**: Form with first name, last name, email, phone, company, role, project name
2. **Step 2 (Upload)**: Drag-drop file upload for architectural PDFs + optional sample shop drawings; 3 sample projects available
3. **Step 3 (AI Analysis)**: Animated analysis with lifestyle scenes, calls `POST /api/analyse` → Claude AI extracts full project intelligence
4. **Step 4 (Parameters)**: Detailing level, urgency, AWI grade, software selection
5. **Step 5 (Reports)**: Tabbed results view (Overview/RFIs/Risks/Downloads) with estimate range, 6 deliverable status badges, combined PDF/Excel download, 6 individual deliverable PDF downloads, email package

**Landing Page Sections:**
- Hero with deliverable pills and "Start Your Project Analysis" CTA
- ServicesSection — 6 AI tool cards in grid
- HowItWorks — 3-step process (Upload → AI Analyzes → Download Reports)
- CTA section with "Start Free Analysis" button

**Pages:**
- `/` — Home (landing + wizard)
- `/takeoff` — Standalone Takeoff tool (4-step wizard: Project Info → Upload → AI Analysis → Results with PDF/Excel download)
- `/scope-of-work` — Dedicated Scope of Work service page with focused hero + full wizard
- `/rfi-log` — Dedicated RFI Generation service page with focused hero + full wizard
- `/project-report` — Dedicated Project Report service page with focused hero + full wizard
- `/estimation` — Dedicated Online Estimation service page with focused hero + full wizard
- `/risk-analysis` — Dedicated Risk Analysis service page with focused hero + full wizard
- `/learn` — Tutorial videos page with category filtering (Scope of Work / Online Takeoff / Estimation)
- `/account` — Account management with clickable project cards linking to detail pages; shows "All deliverables" badge for projects with scope data
- `/project/:id` — Project detail page with stats (items, hours, price range), 6 deliverable download cards, email status; auth-gated with ownership checks

- Branding: Navy (#0D2B45), Gold (#C9A84C), Cream (#faf8f3); premium theme with navy-gradient, gold-gradient, glass-card utilities
- Fonts: Playfair Display (headings), DM Sans (body), DM Mono (monospace)
- Theme utilities: `.navy-gradient`, `.gold-gradient`, `.text-gold-gradient`, `.divider-gold`, `.card-hover`, `.animate-fade-up`, `.animate-shimmer`, `.animate-gold-pulse`, `.border-gold-subtle`
- Layout: Sticky Header (72px) with A2Z branding + Learn nav link + contact info; 3-column Footer with company/contact/locations; Sticky ProgressBar with gold fill and step numbers
- Rate constants: RATE_LOW=$38/hr, RATE_HIGH=$65/hr
- Sample Projects: 3 demo datasets (K-12 School, Boutique Hotel, Residential Reno) in `src/lib/sample-projects.ts` — each includes full scope, RFIs, risk analysis, and project report data
- Dependencies: `react-dropzone`, `react-hook-form`, `framer-motion`, `@hookform/resolvers`, `zod`
- Uses generated hooks from `@workspace/api-client-react`

### API Endpoints (Estimator)

- `POST /api/analyse` — Send base64 arch/sample files to Claude AI, returns structured scope JSON with Level→Room→Item + RFIs + Risk Analysis + Project Report
- `POST /api/generate` — Takes scope + project info + params, returns estimate calc + Excel (base64) + PDF (base64) + server-side download URLs; PDF now includes RFI Log, Risk Analysis, and Detailed Project Report sections
- `POST /api/generate-deliverable` — Generates individual PDF for a single deliverable type (takeoff, scope, rfi, project-report, estimation, risk-analysis); returns download URL
- `GET /api/download/:id` — Serves stored files (PDF/Excel) with proper content-type headers; files expire after 30 minutes
- `POST /api/email` — Sends branded HTML email with PDF/Excel attachments via Resend; BCC to amanpratap002@gmail.com
- `POST /api/generate` also auto-sends email if `projectInfo.email` is provided, and auto-saves project record to DB

### API Endpoints (Takeoff)

- `POST /api/takeoff/analyse` — Multipart form upload (multer) of architectural PDFs; returns `{jobId}` and runs background AI analysis
- `GET /api/takeoff/status/:jobId` — Poll for takeoff analysis progress; returns items/meta when complete
- `POST /api/takeoff/download-pdf` — Generates landscape PDF takeoff report with category summaries and detailed BOM
- `POST /api/takeoff/download-excel` — Generates multi-sheet Excel workbook (Summary + Full BOM + per-category sheets)

### API Endpoints (Projects)

- `GET /api/projects` — Returns authenticated user's project history with `hasScopeData` flag
- `GET /api/projects/:id` — Returns full project detail with scopeData, estimateParams, projectInfoData; auth + ownership enforced

### API Endpoints (Auth)

- `GET /api/auth/login` — Redirects to Replit OIDC login
- `GET /api/auth/callback` — OIDC callback, creates session
- `GET /api/auth/logout` — Destroys session
- `GET /api/auth/user` — Returns current user info

### Billing / Stripe

Stripe integration has been disabled — all features are free. The Stripe routes, webhook handler, initialization code, and Pricing page have been removed. The `stripe-replit-sync` and `stripe` packages remain installed but are not imported at runtime.

### Database Schema

- `users` — id, replitId, username, email, profileImage, stripeCustomerId, stripeSubscriptionId, timestamps
- `sessions` — id, userId, expiresAt, timestamps
- `projects` — id, userId (nullable), projectName, clientEmail, clientCompany, uploadedFiles (json), totalItems, totalBaseHours, priceLow, priceHigh, status, emailId, emailRefNum, scopeData (jsonb), estimateParams (jsonb), projectInfoData (jsonb), timestamps
- `stripe.*` — Stripe sync tables (accounts, products, prices, customers, subscriptions, etc.) managed by stripe-replit-sync

### AI Analysis Output Schema

The `POST /api/analyse` endpoint returns JSON with:
- `projectType`, `buildingLevels`, `drawingTypesFound`, `detailingLevel`, `detailingReason`
- `totalItems`, `totalBaseHours`, `scopeSummary` (by category)
- `projectCrux` — Executive summary
- `keyRisks` — Simple risk flags
- `rfis[]` — RFI items with id, subject, description, drawingRef, priority (High/Medium/Low), discipline
- `riskAnalysis[]` — Risk items with id, title, description, severity (Critical/High/Medium/Low), category, mitigation
- `projectReport` — executiveSummary, complexityRating, complexityFactors, drawingCoverage, recommendations
- `levels[]` → `rooms[]` → `items[]` (item, category, unit, qty, baseHours, drawingRefs, notes)

### Environment Variables

- `AI_INTEGRATIONS_ANTHROPIC_BASE_URL` — Replit AI Integrations proxy URL (auto-set)
- `AI_INTEGRATIONS_ANTHROPIC_API_KEY` — Replit AI Integrations API key (auto-set)
- `RESEND_API_KEY` — User-provided Resend API key for email functionality
- `SESSION_SECRET` — Session secret

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL. Exports a Drizzle client instance and schema models.

- `src/index.ts` — creates a `Pool` + Drizzle instance, exports schema
- `src/schema/index.ts` — barrel re-export of all models
- `src/schema/<modelname>.ts` — table definitions with `drizzle-zod` insert schemas (no models definitions exist right now)
- `drizzle.config.ts` — Drizzle Kit config (requires `DATABASE_URL`, automatically provided by Replit)
- Exports: `.` (pool, db, schema), `./schema` (schema only)

Production migrations are handled by Replit when publishing. In development, we just use `pnpm --filter @workspace/db run push`, and we fallback to `pnpm --filter @workspace/db run push-force`.

### `lib/api-spec` (`@workspace/api-spec`)

Owns the OpenAPI 3.1 spec (`openapi.yaml`) and the Orval config (`orval.config.ts`). Running codegen produces output into two sibling packages:

1. `lib/api-client-react/src/generated/` — React Query hooks + fetch client
2. `lib/api-zod/src/generated/` — Zod schemas

Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas from the OpenAPI spec (e.g. `HealthCheckResponse`). Used by `api-server` for response validation.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks and fetch client from the OpenAPI spec (e.g. `useHealthCheck`, `healthCheck`).

### `scripts` (`@workspace/scripts`)

Utility scripts package. Each script is a `.ts` file in `src/` with a corresponding npm script in `package.json`. Run scripts via `pnpm --filter @workspace/scripts run <script>`. Scripts can import any workspace package (e.g., `@workspace/db`) by adding it as a dependency in `scripts/package.json`.
