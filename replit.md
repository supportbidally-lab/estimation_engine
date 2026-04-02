# Overview

This project is an AI-Powered Commercial Estimating Platform named A2Z Millwork Smart Estimator v2.0, designed to automate and enhance the millwork and construction estimating process. It provides six AI-driven tools for quantity takeoff, scope analysis, RFI generation, detailed project reporting, cost estimation, and risk analysis through a unified interface. The platform aims to revolutionize the industry by enabling users to generate accurate bids quickly, identify potential issues, and manage project deliverables efficiently, ultimately reducing manual effort and securing more projects.

# User Preferences

I prefer concise and direct communication. When making changes, prioritize core functionality and architectural integrity. I value iterative development with clear explanations for significant modifications. Please ask for confirmation before implementing any major architectural changes or introducing new external dependencies.

# System Architecture

The project is a pnpm monorepo using TypeScript, separating deployable applications (`artifacts/`) from shared libraries (`lib/`) and utility scripts (`scripts/`). TypeScript with composite projects is enforced for efficient type-checking and builds.

## UI/UX Decisions

The frontend (`artifacts/estimator`) features a premium design with a Navy, Gold, and Cream color scheme. It includes a sticky header, a 3-column footer, and a sticky progress bar for a 5-step wizard flow. Custom utility classes and specific fonts (Playfair Display, DM Sans, DM Mono) are used for consistent branding and interactivity.

## Technical Implementations

-   **Monorepo Tool**: pnpm workspaces
-   **Node.js**: Version 24
-   **TypeScript**: Version 5.9
-   **API Framework**: Express 5 for the backend server (`artifacts/api-server`).
-   **Database**: PostgreSQL with Drizzle ORM and Drizzle Kit for migrations.
-   **Validation**: Zod (v4) for API request/response validation, integrated with `drizzle-zod`.
-   **API Codegen**: Orval generates React Query hooks and Zod schemas from an OpenAPI specification.
-   **Build Tool**: esbuild for backend services (CJS), Vite for the frontend.
-   **AI Integration**: Anthropic AI via Replit AI Integrations proxy for project analysis, scope extraction, RFI generation, risk analysis, and report generation.
-   **Email Service**: Resend for HTML emails with attachments.
-   **File Upload**: `multer` for multipart form data uploads (e.g., PDF files).
-   **PDF/Excel Generation**: `pdfkit` and `exceljs` for detailed reports and summaries.

## Feature Specifications

### A2Z Millwork Smart Estimator v2.0 (Frontend: `artifacts/estimator`)

This React+Vite frontend provides:
-   **Seven AI-Powered Tools**: Online Takeoff, Scope of Work Analysis, RFI Generation, Detailed Project Report, Online Estimation, Risk Analysis Report, and Online Bid Creator, guided by a 5-step wizard flow.
-   **User Interface**: Landing page, dedicated service pages, a Learning Center, and account management with project history.
-   **Company Profile Setup (`/setup`)**: A 6-step wizard for company details, specialties, operations, software, pricing, and past project history.
-   **Custom Parameters (`/custom-parameters`)**: Allows users to request, manage, and set values for account-specific parameters.
-   **Deliverables**: Options for downloading comprehensive PDF/Excel reports and individual deliverable files.

### API Server (`artifacts/api-server`)

The Express API server handles:
-   **Core Estimator Endpoints**: For AI analysis, estimate calculation, report generation, and deliverable downloading.
-   **Tool-Specific Endpoints**: Dedicated API routes for Takeoff, Scope of Work, RFI Log, Project Intelligence Report, and Bid Creator, supporting background AI analysis, status polling, and various download formats (PDF, Excel, CSV).
-   **User & Company Management**: Endpoints for managing user projects, company profiles, and custom parameters.
-   **Authentication**: Replit OIDC for user login, logout, and session management.
-   **Health Check**: A `GET /health` endpoint.

## Business Model — Tiered Pricing

Three tiers control bid priority in the DB-backed job queue (lower priority number = processed first):
-   **Community Queue** (free): 3 bids/week, priority=100, 3-5 hr turnaround
-   **Fast Track** ($9.99/bid or $499/mo for 60 bids): priority=50, 15-45 min turnaround
-   **Elite Club** ($17.99/bid or $999/mo for 120 bids): priority=10, 15-30 min guaranteed

Annual plans available with credit carry-over. Credits stored in `user_credits` table; transactions in `credit_transactions`. Tier logic in `artifacts/api-server/src/services/tierService.ts`. Pricing API at `/api/pricing/*` (routes in `artifacts/api-server/src/routes/pricing.ts`). Frontend pricing page at `/pricing` (`artifacts/estimator/src/pages/Pricing.tsx`) with 5-section comparison table (Pricing & Volume, Speed & Processing, AI Analysis & Reports, Downloads & Delivery, Account & Support). Stripe Checkout used for purchases via dynamic `price_data`.

### Stripe Integration

-   **Connection**: Replit Stripe integration (`stripe-replit-sync`). Connection ID: `connection:conn_stripe_01KN0P2GPCTPCZ6VH88NJ6A17J`.
-   **Initialization** (`artifacts/api-server/src/index.ts`): `runMigrations` → `findOrCreateManagedWebhook` → `syncBackfill` (fire-and-forget).
-   **Webhook** (`artifacts/api-server/src/app.ts`): `POST /api/stripe/webhook` registered BEFORE `express.json()` middleware with `express.raw()`.
-   **Webhook Handlers** (`artifacts/api-server/src/lib/webhookHandlers.ts`): Processes `checkout.session.completed` (provisions credits via `addCredits`) and `invoice.paid` (handles subscription renewals). Delegates data sync to `stripe-replit-sync`.
-   **Stripe Routes** (`artifacts/api-server/src/routes/stripe.ts`): Mounted at `/api/stripe/*` — subscription info, checkout, customer portal, products listing.
-   **Pricing Routes** (`artifacts/api-server/src/routes/pricing.ts`): Mounted at `/api/pricing/*` — tier info, credits, purchase (creates Stripe Checkout sessions with inline `price_data`), credit provisioning.
-   **Seeded Products** (`scripts/src/seed-products.ts`): Fast Track and Elite Club products with per-bid, monthly, and annual prices in Stripe. Run via `pnpm --filter @workspace/scripts exec tsx src/seed-products.ts`.
-   **Payment Flow**: Pricing page → `/api/pricing/purchase` → Stripe Checkout → webhook `checkout.session.completed` → `addCredits()` → user credits table updated.

**Tier Differentiation (Competitive):**
- Community (free): Summary-only scope, basic PDF, no RFI/risk/project intel reports, no Excel/CSV, Bidally branding, last 5 projects, community forum support
- Fast Track: Full detailed scope, all reports (RFI, risk, project intel), Excel/CSV, professional PDF, email delivery, no branding, unlimited history, priority email support
- Elite: Premium PDF formatting, custom company branding on reports, multi-project batch uploads, API access, dedicated account manager, phone support

**Account Creation Prompt:** After AI analysis completes (Step 3), unauthenticated users see an "Unlock Your Full Analysis" card promoting account creation with benefits grid (Full Detailed Scope, RFI & Risk Reports, Project Intelligence, Priority Processing). The "Continue" button changes to "Continue as Guest" with a note about summary-only access. Implemented in `Step3Analysis.tsx`.

### Pricing Scenarios & Flow Templates

-   **Pricing Scenarios** (`/scenarios`): Formula-based pricing structures for bid creation. Each scenario has configurable labor rate, labor burden, material markup, overhead, profit, contingency, rush multiplier, complexity factor, custom formulas (apply operations to specific cost fields), and conditions (rush, union, prevailing wage, weekend, night shift, plus custom conditions with multipliers). Users can set one as default and duplicate existing scenarios.
-   **Flow Templates / Estimation Pipelines** (`/flows`): Customizable estimation pipelines where users control the sequence, data sources, and scenario combinations. Pipeline steps by category:
    - **Input**: Document Analysis (AI extraction from drawings)
    - **Pricing**: Pricing Lookup (built-in DB / custom DB / compare both), Scenario Comparison (select multiple pricing scenarios, side-by-side mode)
    - **Analysis**: Scope of Work, RFI Log, Risk Analysis
    - **Output**: Project Intelligence Report, Bid Assembly (configurable: include scope/RFI in bid)
    Each step is toggleable, reorderable, and configurable. Pricing Lookup lets users choose between built-in pricing, their own pricing database, or compare both side-by-side. Scenario Comparison links to user's pricing scenarios for cost variation analysis.
-   **DB Tables**: `pricing_scenarios` (userId, name, description, isDefault, formulas JSONB, conditions JSONB) and `flow_templates` (userId, name, description, steps JSONB with per-step config, scenarioIds JSONB, isDefault).
-   **API Routes**: `/api/scenarios/*` and `/api/flows/*` — full CRUD + duplicate endpoints. `/api/flows/services` returns pipeline step definitions with categories and config schemas.

### Pricing Databases & Bid Templates

-   **Pricing Databases** (`/pricing-db`): Upload custom pricing data via CSV or enter items manually. Each database has categorized items with unit cost, labor hours, and material cost. CSV parser auto-detects columns (category, item/name, unit, cost/price, labor, material, notes). When "My Pricing DB" is selected in an estimation flow's Pricing Lookup step, these rates are used instead of the built-in database. If no custom database is uploaded, the built-in pricing database is used automatically.
-   **Bid Templates** (`/bid-templates`): Create bid documents from themes or upload existing templates (PDF/Word/Excel). Five built-in themes: Professional, Modern, Classic, Minimal, Corporate. Each template has configurable sections with editable tabs: Cover Page, Executive Summary, Scope of Work, Pricing Table, Project Timeline, Exclusions & Clarifications, Company Qualifications, Terms & Conditions, plus custom sections. Sections can be toggled on/off, reordered, and edited with default content/instructions that AI merges with project data during bid generation.
-   **DB Tables**: `pricing_databases` (userId, name, description, items JSONB, sourceFileName, itemCount, isDefault) and `bid_templates` (userId, name, description, theme, sections JSONB, isUploaded, uploadedFileName, uploadedFileData, isDefault).
-   **API Routes**: `/api/pricing-db/*` (CRUD + `/upload` for CSV parsing) and `/api/bid-templates/*` (CRUD + `/upload` for template files + `/themes` + `/default-sections` + duplicate).
-   **Account Integration**: All features accessible from the Account page sidebar via dedicated cards.

### Service Templates & Company Branding

-   **Service Templates** (`/service-templates`): Per-service-type report templates for each of the 6 analysis types (Online Takeoff, Scope of Work, RFI Log, Project Intelligence Report, Bid Document, Risk Analysis). Each template has customizable sections with toggle on/off, theme selection (Professional/Modern/Classic/Minimal/Corporate), visibility controls (company logo, company name, project name, date, ref number, client info, page numbers, watermark, confidential notice), upload existing templates (PDF/Word/Excel), and default-per-service-type.
-   **Company Branding** (`/branding`): Upload company logo (base64, max 2MB), set brand primary/accent colors via color picker, select brand font (Inter, Roboto, Playfair Display, Montserrat, Lato, Open Sans, Merriweather, Poppins, Georgia, Arial), set company tagline. Auto-fetch from company website (scrapes title, description, theme-color, OG image/favicon). Live preview of branding applied to report headers.
-   **DB Fields**: `company_profiles` extended with `logo_data`, `logo_file_name`, `brand_primary_color`, `brand_accent_color`, `brand_font`, `brand_tagline`. New table `service_templates` (userId, serviceType, name, description, theme, sections JSONB, visibility JSONB, isUploaded, uploadedFileName, uploadedFileData, isDefault).
-   **API Routes**: `/api/service-templates/*` (CRUD + `/upload` + `/themes` + `/service-types` + `/defaults/:serviceType` + duplicate) and `/api/company-profile/branding` (GET/PUT) + `/api/company-profile/fetch-website` (POST with SSRF protection).
-   **Security**: Website fetch endpoint has SSRF protection (blocks private IPs, localhost, internal/local domains, metadata endpoints). Branding and template inputs validated (file size limits, color format, font allowlist, name length limits). All mutation routes wrapped in try/catch.

## System Design Choices

-   **Monorepo Strategy**: Centralized dependency management and streamlined cross-package imports.
-   **Database Schema**: Tables for users, sessions, projects, company profiles, custom parameters, user_credits, and credit_transactions, with `jsonb` fields for complex data structures.
-   **AI Analysis Output**: Standardized JSON schema for AI results, including project metadata, scope breakdown, RFIs, risk analysis, and executive reports.
-   **Detailed Data Structures**: Comprehensive type definitions for Takeoff Items (with confidence, fabrication types, AWI grade), Scope Items (with inclusion status, conflicts, clarifications), RFI Items (with issue types, directed-to recommendations, priority), Bid Line Items (with complexity multipliers, cost buildup), and Project Report Results (10-section output with risk flags and aggregate scores).
-   **Bid Creator Enhancements**: Supports pricing database uploads for overriding AI-estimated costs with company-specific rates, a two-step token system for secure file downloads, and a prompt-based analysis mode (`/api/bid/analyse-prompt`) that lets users describe their scope in text instead of uploading drawings — the AI generates a full scope extraction, quantity takeoff, and pricing from the description.
-   **Authentication**: Replit OIDC for secure user authentication.
-   **Environment Variables**: Managed via Replit for secure configuration.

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
-   **UI Components/Animation**: `react-dropzone`, `react-hook-form`, `framer-motion`