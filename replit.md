# Overview

A2Z Millwork Smart Estimator v2.0 is an AI-Powered Commercial Estimating Platform designed to automate and enhance millwork and construction estimating. It provides six AI-driven tools for quantity takeoff, scope analysis, RFI generation, detailed project reporting, cost estimation, and risk analysis through a unified interface. The platform's core purpose is to enable users to generate accurate bids quickly, identify potential issues, and manage project deliverables efficiently, significantly reducing manual effort and increasing project acquisition.

# User Preferences

I prefer concise and direct communication. When making changes, prioritize core functionality and architectural integrity. I value iterative development with clear explanations for significant modifications. Please ask for confirmation before implementing any major architectural changes or introducing new external dependencies.

# System Architecture

The project is structured as a pnpm monorepo using TypeScript, separating deployable applications (`artifacts/`) from shared libraries (`lib/`) and utility scripts (`scripts/`).

## UI/UX Decisions

The frontend (`artifacts/estimator`) features a premium design with a Navy, Gold, and Cream color scheme, including a sticky header, a 3-column footer, and a sticky progress bar for a 5-step wizard flow. Custom utility classes and specific fonts (Playfair Display, DM Sans, DM Mono) ensure consistent branding and interactivity.

## Technical Implementations

-   **Monorepo Tool**: pnpm workspaces
-   **Node.js**: Version 24, TypeScript: Version 5.9
-   **API Framework**: Express 5 for the backend (`artifacts/api-server`)
-   **Database**: PostgreSQL with Drizzle ORM and Drizzle Kit for migrations.
-   **Validation**: Zod (v4) for API request/response validation.
-   **API Codegen**: Orval generates React Query hooks and Zod schemas from an OpenAPI specification.
-   **Build Tools**: esbuild for backend, Vite for frontend.
-   **AI Integration**: Anthropic AI via Replit AI Integrations proxy. The analysis prompt is structured with project context injection, specific item naming examples, and sample file awareness. Max tokens set to 32000. Failed analyses return an honest "insufficient data" response instead of hardcoded fallback data. Diagnostic logging captures raw response length, parse status, and token usage per batch.
-   **7-Layer Domain Intelligence**: Post-AI-extraction processing pipeline (`postProcessing.ts`) enriches analysis results with: cabinet code decoding (B36, W3042, T84, VB24 etc.), zone classification (wet area, public, high-traffic), complexity scoring (Simple/Medium/Complex/High_Custom), per-item confidence scoring (High/Medium/Low/Flagged), flag generation (missing specs, wet area warnings, exclusion notations), cross-batch deduplication, hardware estimation, and sanity checks. Domain knowledge engine (`domainKnowledge.ts`) provides AWI standards, regional labor rates (8 metro areas), labor hours database (11 categories), drawing notation decoder (14 notations), and standard cabinet dimensions.
-   **RS Means-Calibrated Cost Engine (Manufacturer's Perspective)**: Data-driven cost estimation from a **manufacturer's point of view** (`costDatabase.ts` + `costEngine.ts`). 75+ RS Means-calibrated cost entries across 15 millwork categories. Smart matching engine, auto-unit selection (EA/LF/SF/CF), AWI grade multipliers, and complexity multipliers. **Manufacturing cost breakdown per line item**: Raw Materials & Substrate, Hardware (hinges, slides, pulls — rate varies by category 1-25%), Finish Materials (paint, stain, lacquer — 5-15% of material), CNC Machine Time ($85/hr, 0.1-1.2 hrs/unit by category), Labor (Shop/Fabrication + Finishing + CNC + Field Install). **Results organized by Area/Room** (not cabinetry type) with room number, level, and per-room subtotals. AI extraction prompt uses manufacturer's vocabulary: materialSpec, hardware list, finishType, cncRequired, shopHours, finishHours, installHours. **13 indirect cost categories**: Sales Tax, Transportation, Equipment, Supervision, Engineering, Permits, Insurance, Bond, Fuel Surcharge, Material Escalation, Mobilization, Cleanup, Dumpster. Cost buildup: Direct Costs → Indirect Costs → OH/Profit/Contingency → Grand Total.
-   **Email Service**: Resend for HTML emails.
-   **File Upload**: `multer` for multipart form data.
-   **Report Generation**: `pdfkit` and `exceljs` for PDF/Excel reports.
-   **Takeoff System (Manufacturer's Perspective, Level → Room → Item)**: 9-step AI master prompt (Scan/Classify → Metadata → Millwork Notes → Identify Areas → Item-by-Item → Hardware Schedule → Material Specs → Room Finish → Executive Summary) written from a millwork manufacturer's perspective — drives shop drawing development, material procurement, CNC programming, and fabrication scheduling. TakeoffItem has 26 fields including `item_number`, `scope_of_work`, `room_number`, `hardware`, `drawing_scale`, `section_detail_ref`, `fabrication_type`, `complexity`. Supporting schedules: HardwareScheduleItem (manufacturer/model/finish/application/where_used), MaterialSpecItem (10 fields), RoomFinishItem (11 fields), DrawingIndexItem (7 fields). **Excel workbook**: 7 sheets (Cover Page, Takeoff Summary, Detailed Takeoff with 22 columns incl. Fabrication Type/Complexity/AWI Grade, Hardware Schedule, Material Specifications, Room Finish Schedule, Drawing Index) with navy headers, Calibri font, dynamic row heights, full text wrapping. **PDF report**: 7-section (Cover, TOC, Executive Summary, Project Overview + Millwork Notes, Summary by Area, Detailed Takeoff with Fab Type column, Hardware Schedule, Material Specs, Drawing Index) with dynamic row height calculation using `heightOfString()`, vertical cell gridlines, navy color scheme. Frontend results: Level/Room accordion with 12 columns including Fabrication Type badges (color-coded: Custom=purple, Off-the-Shelf=green, Modified=blue), full text wrapping on Description/Hardware cells.
-   **Authentication**: Replit OIDC for user login.
-   **Account Management**: Comprehensive tabbed account dashboard (Overview, Billing & Plans, Usage, Security, Settings) with Stripe billing portal integration, credit tracking, session management, profile editing, and transaction history.

## Feature Specifications

### A2Z Millwork Smart Estimator v2.0 (Frontend: `artifacts/estimator`)

This React+Vite frontend offers seven AI-Powered Tools (Online Takeoff, Scope of Work Analysis, RFI Generation, Detailed Project Report, Online Estimation, Risk Analysis Report, Online Bid Creator) guided by a 5-step wizard. It includes a landing page, service pages, a comprehensive Learning Center (`/learn`), account management, and project history. Key features include:

-   **Learning Center (`/learn`)**: Multi-section educational hub with 6 navigable sections: Quick Start Guide (5-step onboarding), AI Tools (deep dives on all 6 tools with feature lists and links), Video Tutorials (12 videos across 4 categories with filter), Best Practices (6 expert tips), FAQ (10 expandable questions with ARIA accordion), and Glossary (12 millwork estimation terms with show/hide toggle). Smooth-scroll anchor navigation. SEO-optimised.

-   **Company Profile Setup (`/setup`)**: A 6-step wizard for company details.
-   **Custom Parameters (`/custom-parameters`)**: User-managed account-specific parameters.
-   **Deliverables**: Comprehensive PDF/Excel reports and individual file downloads.
-   **Pricing Scenarios (`/scenarios`)**: Formula-based pricing structures with configurable labor rates, markups, and conditions.
-   **Flow Templates / Estimation Pipelines (`/flows`)**: Customizable estimation pipelines for sequencing analysis steps (Input, Pricing, Analysis, Output).
-   **Pricing Databases (`/pricing-db`)**: Users can upload custom pricing data via CSV or manual entry, overriding built-in databases.
-   **Bid Templates (`/bid-templates`)**: Creation of bid documents from built-in themes or uploaded templates, with configurable sections.
-   **Service Templates (`/service-templates`)**: Per-service-type report templates with customizable sections, themes, and visibility controls.
-   **Company Branding (`/branding`)**: Upload company logo, set brand colors, fonts, and taglines with live previews.
-   **OTP Verification (`/verify`)**: Email and phone verification via 6-digit OTP codes. HMAC-hashed code storage, timing-safe comparison, atomic attempt counting (max 5), 60s resend cooldown, 5-min expiry, target binding at check time. Phone OTP delivered via email until SMS provider configured.
-   **Special Offers & Referrals (`/offers`)**: Referral program with unique BID-XXXXXXXX codes. Referrer earns 2 credits, referee earns 3 credits per successful referral. Special offers system with promo codes (WELCOME5, FIRSTFREE, BUNDLE25, ANNUAL2FREE, ELITEWEEK, BATCH5). Transactional redemption with DB uniqueness constraints, tier-restriction enforcement, and start/expiry date validation. Tables: `referral_codes`, `referral_usages`, `special_offers`, `offer_redemptions`.
-   **A2Z Millwork Strategic Collaboration (`/offers` section)**: Branded partnership section showing A2Z Millwork Design LLC as the engineering force behind Bidally AI. Two-column layout with Project-Based plans (Starter $499, Pro $1,299, Enterprise $2,999 per project) and Retainer Model plans (Growth $3,499/mo, Scale $6,499/mo, Enterprise Custom). AWI Gold Partner branding, collaboration stats, and CTA to support@bidally.ai.
-   **Team Management (`/team`)**: Full team management with RBAC. 4 roles (Owner, Admin, Estimator, Viewer), 15 granular permissions across 3 groups (Team Management, Projects & Estimates, Configuration). Features: create/manage teams, invite members via email with token-based flow, accept/decline invitations, role assignment, custom permission matrix, team settings, danger zone for team deletion. Security: privilege escalation prevention (owner-only perms blocked for non-owners), email verification on invitation accept/decline, max-member enforcement at both invite and accept time. DB tables: `teams`, `team_members`, `team_invitations`. API: `/api/teams` with 15+ endpoints.
-   **Be an Estimator (`/be-an-estimator`)**: Freelancer-style marketplace where estimators can create professional profiles, upload portfolio projects, list expertise/certifications/software skills, and browse jobs assigned by the Bidally team. Features: 5-tab interface (Overview, Profile, Portfolio, Jobs, Applications), profile completion tracker, multi-select specialties/certifications/software/project-types, portfolio CRUD with tags, job application with cover letter and proposed rate. Jobs are posted and assigned exclusively by Bidally team (not user-posted). DB tables: `estimator_profiles`, `portfolio_items`, `estimator_jobs`, `job_applications`. API: `/api/estimator-marketplace` with profile, portfolio, jobs, and applications endpoints.
-   **Schedule a Meeting (`/meeting`)**: Full meeting booking page with 3 meeting types (Video Call 30min, Phone Call 15min, In-Depth Consultation 60min). Form collects name, email, phone, company, topic (10 categories), preferred date/time (CST), and additional details. Submits to `/api/meetings/schedule` which sends both an internal notification to support@bidally.ai and a branded confirmation email to the requester via Resend. Right sidebar shows availability hours, email/phone contact, and A2Z Millwork branding. Header features highlighted "Book a Meeting" CTA button.

### API Server (`artifacts/api-server`)

The Express API server manages:

-   **Core Estimator Endpoints**: For AI analysis, estimate calculation, report generation, and deliverable downloading.
-   **Tool-Specific Endpoints**: Supporting background AI analysis, status polling, and various download formats.
-   **User & Company Management**: Endpoints for managing user projects, company profiles, and custom parameters.
-   **Authentication**: Replit OIDC.
-   **Tiered Pricing**: Implements a three-tier pricing model (Community, Fast Track, Elite) controlling job queue priority and feature access, integrated with Stripe for purchases and subscription management.

## SEO/AEO/GEO Optimization

-   **SEO Infrastructure**: `react-helmet-async` for dynamic per-page meta tags (title, description, canonical, OG, Twitter cards). SEOHead component used on all indexed pages.
-   **Structured Data (JSON-LD)**: Organization schema (with A2Z Millwork as parentOrganization), SoftwareApplication schema, WebSite schema. FAQ schema on homepage only.
-   **AEO/GEO**: FAQ structured data for AI answer engines, AI crawler-friendly robots.txt (GPTBot, Google-Extended, ChatGPT-User, Anthropic-AI all allowed).
-   **Hidden A2Z Linkup**: Footer microdata (schema.org Organization with parentOrganization), JSON-LD parentOrganization/sameAs, and subtle footer links to a2zmillwork.com.
-   **Speed**: Route-level lazy loading via React.lazy/Suspense, Vite manual chunks (vendor/query/ui), font preloading with display=swap, preconnect hints.
-   **Static Assets**: robots.txt, sitemap.xml (10 indexed URLs), branded favicon.svg.

## System Design Choices

-   **Monorepo Strategy**: Centralized dependency management.
-   **Database Schema**: Comprehensive tables for users, sessions, projects, company profiles, pricing scenarios, flow templates, pricing databases, bid templates, and service templates, utilizing `jsonb` for complex data structures.
-   **AI Analysis Output**: Standardized JSON schema for AI results.
-   **Bid Creator Enhancements**: Supports pricing database uploads, prompt-based analysis mode for text-based scope descriptions, and four compliance cost strategies (Bond, Prevailing Wage, Union Labor, Liquidated Damages) with configurable multipliers/rates that automatically adjust the cost buildup. Comprehensive **Pricing & Formulation Engine** with 18 industry-standard parameters across 4 categories (Labor Rates, Material & Production, Indirect Costs, Markup & Profit), each displaying its calculation formula, description, typical range, default value, and "modified" indicator. Parameters include labor burden, sales tax, small tools, supervision, permit fees, fuel surcharge, design fee, and overtime reference multiplier. **Reset All to Default** button requires OTP email verification (6-digit code, 5-minute expiry, max 5 attempts) before resetting parameters.
-   **Pricing Tiers**: 4-tier pricing system — Community Queue (free, 3/week), Fast Track ($9.99/bid or $499/mo), Elite Club ($17.99/bid or $999/mo), and AI + Human Estimator ($3,500/mo — dedicated human estimator, consultation meeting, unlimited estimates, all Elite features included; self-service purchase blocked, requires scheduling a meeting).
-   **Security**: SSRF protection for website fetching and input validation for branding and templates.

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
-   **UI Components/Animation**: `react-dropzone`, `react-hook-form`, `framer-motion`