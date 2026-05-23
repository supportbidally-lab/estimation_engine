# Overview

A2Z Millwork Smart Estimator v2.0 is an AI-Powered Commercial Estimating Platform designed to automate and enhance millwork and construction estimating. It provides AI-driven tools for quantity takeoff, scope analysis, RFI generation, detailed project reporting, cost estimation, and risk analysis through a unified interface. The platform aims to generate accurate bids quickly, identify potential issues, and manage project deliverables efficiently, significantly reducing manual effort and increasing project acquisition.

# User Preferences

I prefer concise and direct communication. When making changes, prioritize core functionality and architectural integrity. I value iterative development with clear explanations for significant modifications. Please ask for confirmation before implementing any major architectural changes or introducing new external dependencies.

# System Architecture

The project is structured as a pnpm monorepo using TypeScript, separating deployable applications from shared libraries and utility scripts.

## UI/UX Decisions

The frontend features a premium design with a Navy, Gold, and Cream color scheme, including a sticky header, a 3-column footer, and a sticky progress bar for a 5-step wizard flow. Custom utility classes and specific fonts (Playfair Display, DM Sans, DM Mono) ensure consistent branding and interactivity.

## Technical Implementations

-   **Monorepo, Node.js & TypeScript**: pnpm workspaces, Node.js 24, TypeScript 5.9.
-   **API Framework**: Express 5 for the backend.
-   **Database**: PostgreSQL with Drizzle ORM and Drizzle Kit for migrations.
-   **Validation**: Zod (v4) for API request/response validation.
-   **API Codegen**: Orval generates React Query hooks and Zod schemas from an OpenAPI specification.
-   **Build Tools**: esbuild for backend, Vite for frontend.
-   **AI Integration**: Anthropic AI via Replit AI Integrations proxy for project analysis, including context injection and specific item naming examples.
-   **7-Layer Domain Intelligence**: Post-AI-extraction processing pipeline enriches analysis results with cabinet code decoding, zone classification, complexity scoring, per-item confidence scoring, flag generation, cross-batch deduplication, hardware estimation, and sanity checks. A domain knowledge engine provides AWI standards, regional labor rates, labor hours database, drawing notation decoder, and standard cabinet dimensions.
-   **RS Means-Calibrated Cost Engine**: Data-driven cost estimation from a manufacturer's perspective, including manufacturing cost breakdowns per line item (Raw Materials, Hardware, Finish Materials, CNC Machine Time, Labor) and 13 indirect cost categories. Results are organized by Area/Room.
-   **Email Service**: Resend for HTML emails.
-   **File Upload**: `multer` for multipart form data.
-   **Report Generation**: `pdfkit` and `exceljs` for PDF/Excel reports.
-   **Takeoff System**: A 9-step AI master prompt drives the takeoff process from a millwork manufacturer's perspective, generating detailed schedules for hardware, materials, room finishes, and drawing indexes. Outputs include a multi-sheet Excel workbook and a multi-section PDF report.
-   **A2Z Estimation Workbook Export**: Both `/api/takeoff/download-excel` and `/api/scope/download-excel` produce a populated copy of the A2Z Estimation Workbook (`src/assets/A2Z_workbook_template.xlsx`, 19 sheets) via `services/workbookExport.ts`. The builder loads the template (bundled to `dist/assets` by `build.mjs`), populates `00 Inputs` (B6–B12) with project metadata and `05 Scope Hierarchy` (rows 5–44, capped at 40 to match the template's hardcoded SUM ranges; truncation note at R46 when exceeded), and writes inches→mm for W/H/D columns. All downstream sheets (`06 Cabinet Schedule` through `13 Final Estimate`) cascade automatically from Inputs + Scope Hierarchy via INDEX/MATCH/SUMPRODUCT against `04 Library Reference`; `calcProperties.fullCalcOnLoad = true` forces Excel to recompute on open. Product ID column (E) is gated by `looksLikeLibrarySku` (matches `^[A-Z]{2,5}-[A-Za-z0-9][A-Za-z0-9-]*$`, rejects UUIDs and SOW/JOB/ITEM/LINE/TASK/REQ/RFI prefixes) so only true library SKUs flow through and trigger formula lookups; non-SKU IDs and labels are captured in Notes for the estimator to fill the yellow editable cell from the library in Excel. Takeoff mapping checks `item_name` first then `item_number` since `item_number` is normalized upstream to a row index. Legacy `generateTakeoffExcel`/`generateScopeExcel` retained but no longer wired to the download routes.
-   **Authentication**: Replit OIDC for user login.
-   **Account Management**: Comprehensive tabbed dashboard with Stripe billing portal integration, credit tracking, session management, profile editing, and transaction history.

## Feature Specifications

-   **A2Z Millwork Smart Estimator v2.0 (Frontend)**: React+Vite frontend offering seven AI-Powered Tools (Online Takeoff, Scope of Work Analysis, RFI Generation, Detailed Project Report, Online Estimation, Risk Analysis Report, Online Bid Creator) guided by a 5-step wizard. Includes a landing page, service pages, a comprehensive Learning Center, account management, and project history.
-   **Learning Center**: Multi-section educational hub with Quick Start Guide, AI Tools deep dives, Video Tutorials, Best Practices, FAQ, and Glossary.
-   **Company Profile Setup**: 6-step wizard for company details.
-   **Custom Parameters**: User-managed account-specific parameters.
-   **Deliverables**: Comprehensive PDF/Excel reports and individual file downloads.
-   **Pricing Scenarios**: Formula-based pricing structures with configurable labor rates, markups, and conditions.
-   **Flow Templates / Estimation Pipelines**: Customizable estimation pipelines for sequencing analysis steps.
-   **Pricing Databases**: Users can upload custom pricing data via CSV or manual entry.
-   **Bid Templates**: Creation of bid documents from built-in themes or uploaded templates.
-   **Service Templates**: Per-service-type report templates with customizable sections.
-   **Company Branding**: Upload company logo, set brand colors, fonts, and taglines.
-   **OTP Verification**: Email and phone verification via 6-digit OTP codes.
-   **Special Offers & Referrals**: Referral program with unique codes and special offers system with promo codes.
-   **A2Z Millwork Strategic Collaboration**: Branded partnership section detailing A2Z Millwork Design LLC's role, showcasing project-based and retainer model plans.
-   **Team Management**: Full team management with RBAC (Owner, Admin, Estimator, Viewer roles), granular permissions, and invitation system.
-   **Be an Estimator**: Freelancer-style marketplace for estimators to create profiles, upload portfolios, and apply for jobs assigned by the Bidally team.
-   **Schedule a Meeting**: Meeting booking page with various meeting types and form for details, sending notifications and confirmation emails.
-   **Dropbox Integration (multi-tenant)**: Each signed-in user can link their own Dropbox account via OAuth 2.0 (PKCE-less, offline access). Per-user tokens stored in `user_dropbox_tokens` and auto-refreshed. Surfaces in three places: (1) Account → Settings "Connect Dropbox" card, (2) Step 2 Upload "Import from Dropbox" picker that pulls drawings into the same analyse pipeline, (3) Step 5 Results "Save to Dropbox" buttons on PDF and Excel deliverables (uploads to `/Bidally/<projectName>/...`). Endpoints under `/api/dropbox/*`: `GET /status`, `GET /connect`, `GET /callback`, `POST /disconnect`, `GET /files?path=`, `POST /import`, `POST /export`. Requires env vars `DROPBOX_APP_KEY` and `DROPBOX_APP_SECRET` from a Dropbox app (scoped access, OAuth redirect URI `https://<host>/api/dropbox/callback`, scopes `files.content.read files.content.write files.metadata.read account_info.read`). Server returns 503 if not configured; UI shows a friendly "not enabled" notice.

### API Server

The Express API server manages core estimator endpoints for AI analysis, estimate calculation, report generation, and deliverable downloading, alongside user and company management. It integrates Replit OIDC for authentication and implements a tiered pricing model with Stripe for purchases and subscriptions.

## SEO/AEO/GEO Optimization

-   **SEO Infrastructure**: `react-helmet-async` for dynamic meta tags, structured data (JSON-LD) for Organization, SoftwareApplication, and WebSite schemas.
-   **AEO/GEO**: FAQ structured data for AI answer engines, AI crawler-friendly robots.txt.
-   **Hidden A2Z Linkup**: Footer microdata and JSON-LD for A2Z Millwork Design LLC.
-   **Performance**: Route-level lazy loading, Vite manual chunks, font preloading, preconnect hints.
-   **Static Assets**: robots.txt, sitemap.xml, branded favicon.svg.

## System Design Choices

-   **Monorepo Strategy**: Centralized dependency management.
-   **Database Schema**: Comprehensive tables for users, sessions, projects, company profiles, and various templates using `jsonb` for complex data structures.
-   **AI Analysis Output**: Standardized JSON schema for AI results.
-   **Bid Creator Enhancements**: Supports pricing database uploads, prompt-based analysis, and four compliance cost strategies. Includes a comprehensive Pricing & Formulation Engine with 18 industry-standard parameters, configurable with OTP-verified reset to defaults.
-   **Pricing Tiers**: 4-tier pricing system (Community Queue, Fast Track, Elite Club, AI + Human Estimator) with varying job queue priority and feature access.
-   **Security**: SSRF protection and input validation.
-   **Centralized Brand Theme**: `lib/brandTheme.ts` resolves company-profile branding (navy/gold colors, company name, tagline) consumed by all PDF/Excel deliverable builders.
-   **Deliverable Validation**: `lib/deliverableValidation.ts` validates inputs to estimate and takeoff deliverable endpoints (`/api/generate`, `/api/takeoff/download-{pdf,excel,csv}`); structured 400 responses replace silent 500s on missing fields.
-   **PDF Pagination**: takeoff PDF rows pre-measure their height (header/footer-aware) before page-break checks so long AI-generated descriptions wrap across pages without overlap or truncation.
-   **AI Schema Hardening**: Zod schemas (`TakeoffResponseSchema`, `EstimateScopeSchema`) validate Claude responses; shared `lib/pdfChunking.ts` enforces consistent multi-page chunking across both takeoff and analyse routes.
-   **Rules-Based Pricing Engine (Bidally v2)**: Deterministic per-line cost calculator (`lib/estimationEngine.ts`) implementing a 9-step manufacturer math: AWI cost multiplier → material (boxes + edge banding + 10% waste) → hardware by AWI tier + 5% loss → finish $/sqm with 15% waste → accessories by cabinet class → labor with 42% burden, optional union (+80%), prevailing wage (+72%), 20% rush, complexity, and zone multipliers, applying 0.85 install factor. Rates cached for 1 hour via `lib/rateLoader.ts`. Verification (post-XLSX import): HOS-GR-001 (workbook spec — Premium AWI, Std Midwest, no union/prevailing/rush) → $2,198.45 sell.
-   **AI Product Selector**: `lib/aiSelector.ts` uses Claude Sonnet 4 to parse natural-language project descriptions into structured cabinet requirements, then resolves each via deterministic library search (category → AWI → tokens, with cascading fallbacks). Endpoints `/ai/generate-scope`, `/ai/enhance-description`, `/ai/optimize-scope` (AWI step-down + low-priority qty reduction). Falls back to keyword search if Claude is unavailable or returns invalid JSON.
-   **Cabinet Library Importer**: `scripts/src/importCabinetLibrary.ts` (CSV, run `pnpm --filter @workspace/scripts run import:library -- <path/to.csv> [--dry-run]`) and `scripts/src/importCabinetLibraryXlsx.ts` (XLSX from the A2Z Estimation Workbook sheet `04 Library Reference`, run `pnpm --filter @workspace/scripts run import:library:xlsx -- <abs-path/to.xlsx> [--dry-run] [--sheet "<name>"]`) idempotently upsert cabinet products on `productId`. Production library currently has 949 products imported from the A2Z workbook spanning Residential (587), Hospitality (74), Healthcare (54), Education (54), Retail (51), Commercial Office (68), and Specialty/Custom (61). Header-driven with snake_case/camelCase aliases for CSV; the XLSX importer reads the fixed 24-column layout starting at row 4 and skips `━` section dividers.
-   **Scope Builder UI**: `/estimate` route exposes a 3-panel (Project Tree | Room Detail | Live Cost Summary) Scope Builder with project-creation modal offering Manual and AI Quick-Start tabs, debounced library product search filtered by category, per-line AWI override + qty, and live total recalc via `/estimate/calculate-project`. AbortController cancels in-flight AI requests on modal close.
-   **Auth & Validation Hardening**: Project-scoped read endpoints (`/estimate/project/:id/summary`) enforce `req.isAuthenticated()` + ownership check against `rules_projects.userId`. AI endpoints use Zod enums for projectType / awiGrade / laborZone and map known domain errors (`Unknown AWI grade`, etc.) to HTTP 400 instead of 500.

# External Dependencies

-   **AI Integrations**: Anthropic AI (via Replit AI Integrations proxy)
-   **Email Service**: Resend
-   **Database**: PostgreSQL
-   **ORM**: Drizzle ORM
-   **Validation**: Zod
-   **PDF Generation**: `pdfkit`, `fontkit`
-   **Excel Generation**: `exceljs`
-   **File Uploads**: `multer`
-   **Authentication**: OpenID Connect (`openid-client`)
-   **Frontend State Management**: React Query
-   **Payment Processing**: Stripe (via Replit Stripe integration)
-   **Cloud Storage**: Dropbox (per-user OAuth; requires `DROPBOX_APP_KEY` + `DROPBOX_APP_SECRET`)
-   **UI Components/Animation**: `react-dropzone`, `react-hook-form`, `framer-motion`