# Overview

This project is a pnpm workspace monorepo utilizing TypeScript, designed for an AI-Powered Commercial Estimating Platform named A2Z Millwork Smart Estimator v2.0. The platform aims to revolutionize the millwork and construction estimating process by providing six AI-driven tools accessible through a unified interface.

The core purpose is to automate and enhance various stages of project estimation, from quantity takeoff and scope analysis to RFI generation, detailed project reporting, cost estimation, and risk analysis. This comprehensive suite of tools helps users quickly generate accurate bids, identify potential issues, and manage project deliverables efficiently.

The business vision is to become a leading solution in the construction tech industry, offering unparalleled efficiency and accuracy in millwork estimating, thereby enabling businesses to secure more projects and reduce manual effort.

# User Preferences

I prefer concise and direct communication. When making changes, prioritize core functionality and architectural integrity. I value iterative development with clear explanations for significant modifications. Please ask for confirmation before implementing any major architectural changes or introducing new external dependencies.

# System Architecture

The project is structured as a pnpm monorepo, separating deployable applications (`artifacts/`) from shared libraries (`lib/`) and utility scripts (`scripts/`). TypeScript is enforced across the monorepo with composite projects for efficient type-checking and build processes.

## UI/UX Decisions

The frontend (`artifacts/estimator`) employs a premium design aesthetic using a Navy, Gold, and Cream color scheme. It features a sticky header, a 3-column footer, and a sticky progress bar for the 5-step wizard flow. Custom utility classes like `.navy-gradient`, `.gold-gradient`, `.animate-fade-up`, and `.card-hover` are used for consistent branding and interactive elements. Headings use Playfair Display, body text uses DM Sans, and monospace text uses DM Mono.

## Technical Implementations

- **Monorepo Tool**: pnpm workspaces
- **Node.js**: Version 24
- **TypeScript**: Version 5.9, using composite projects and `emitDeclarationOnly` for declaration files during type-checking.
- **API Framework**: Express 5 for the backend server (`artifacts/api-server`).
- **Database**: PostgreSQL with Drizzle ORM for data persistence. Drizzle Kit is used for migrations.
- **Validation**: Zod (v4) for API request/response validation, integrated with `drizzle-zod`.
- **API Codegen**: Orval is used to generate React Query hooks and Zod schemas from an OpenAPI specification (`lib/api-spec`).
- **Build Tool**: esbuild for CJS bundling of backend services, and Vite for the frontend.
- **AI Integration**: Utilizes Anthropic AI via Replit AI Integrations proxy for project analysis, extracting structured scope JSON, RFIs, risk analysis, and project reports from uploaded architectural drawings.
- **Email Service**: Resend for sending branded HTML emails with PDF/Excel attachments.
- **File Upload**: `multer` for handling multipart form data uploads (e.g., PDF files for takeoff).
- **PDF/Excel Generation**: `pdfkit` and `exceljs` for creating detailed project reports, takeoffs, and estimation summaries.

## Feature Specifications

### A2Z Millwork Smart Estimator v2.0 (Frontend: `artifacts/estimator`)

This React+Vite frontend powers the core platform, offering:

-   **Seven AI-Powered Tools**: Online Takeoff, Scope of Work Analysis, RFI Generation, Detailed Project Report, Online Estimation, Risk Analysis Report, and Online Bid Creator.
-   **5-Step Wizard Flow**: Guides users through project information, file upload, AI analysis, parameter selection, and report generation/download.
-   **Landing Page**: Features service descriptions, "How It Works" section, and a call-to-action for starting analysis.
-   **Dedicated Service Pages**: Each of the six AI tools has a dedicated page with a focused hero section and the full wizard experience.
-   **Learning Center**: A tutorial videos page with category filtering.
-   **Account Management**: Users can view project history and details, with company profile status card showing setup progress.
-   **Company Profile Setup (`/setup`)**: 6-step checkpoint wizard — Company Details, Millwork Specialties, Operations & Capabilities, Software & Tools, Pricing & Rates, Past Project History. Auto-detects experience level (established/growing/emerging/newbie). Requires minimum 5 past projects for full calibration. Progress saved per step.
-   **Custom Parameters (`/custom-parameters`)**: Per-account custom parameter requests. Users can request missing parameters (with name, description, category, data type, unit), see suggestions, track status (requested→approved→active), and set values for approved parameters. Status-based server-side enforcement prevents value changes on pending/rejected params and deletion of active/approved params.
-   **Deliverables**: Provides multiple download options for comprehensive PDF/Excel reports, including combined and individual deliverable files.

### API Server (`artifacts/api-server`)

The Express API server handles:

-   **Estimator Endpoints**: `POST /api/analyse` (AI analysis), `POST /api/generate` (estimate calculation, report generation, email), `POST /api/generate-deliverable` (individual deliverable PDFs), `GET /api/download/:id` (file serving), `POST /api/email` (email sending).
-   **Takeoff Endpoints**: `POST /api/takeoff/analyse` (background AI takeoff with confidence scoring, hardware schedule, missing info alerts, assumptions log), `GET /api/takeoff/status/:jobId` (poll takeoff status), `POST /api/takeoff/download-pdf` (enhanced PDF with confidence summary, missing info alerts, assumptions log, hardware schedule pages), `POST /api/takeoff/download-excel` (enhanced Excel with confidence color coding, cost column, hardware schedule tab, assumptions tab), `POST /api/takeoff/download-csv` (CSV export compatible with Cabinet Vision/Microvellum).
-   **Scope of Work Endpoints**: `POST /api/scope/analyse` (background AI scope extraction with 12 categories, inclusion/exclusion marking, conflict detection, clarifications), `GET /api/scope/status/:jobId` (poll scope analysis status), `POST /api/scope/download-reference-pdf` (branded scope reference PDF with cover, color legend, summary, room sections, conflicts page), `POST /api/scope/download-excel` (scope summary Excel with items, summary by category, by room, clarifications, conflicts worksheets), `POST /api/scope/download-clarifications` (RFI-ready clarification PDF).
-   **RFI Log Endpoints**: `POST /api/rfi/analyse` (background AI RFI generation with 13 scope categories, directed-to recommendations, issue type classification, priority assignment, suggested questions), `GET /api/rfi/status/:jobId` (poll RFI analysis status), `POST /api/rfi/download-pdf` (branded RFI PDF with cover, summary, scope-segregated RFI sections), `POST /api/rfi/download-excel` (RFI Excel with full log, summary, To Architect, To General Contractor worksheets).
-   **Project Intelligence Report Endpoints**: `POST /api/project-report/analyse` (background AI 10-section intelligence report with project identity, scope intelligence, drawing quality, risk & flag analysis, specification review, room-by-room summaries, coordination report, timeline & workload intelligence, questions & clarifications, executive summary), `GET /api/project-report/status/:jobId` (poll report status), `POST /api/project-report/download-pdf` (branded 10-section PDF with cover, TOC, executive summary, all sections with risk severity colors), `POST /api/project-report/download-excel` (8-worksheet Excel: Executive Summary, Sheet Index, Room Reports, Design/Coordination/Constructability/Commercial Risks, Specifications, Clarifications, Coordination, Timeline & Procurement).
-   **Bid Creator Endpoints**: `POST /api/bid/analyse` (background AI scope extraction with full category tree, quantity takeoff, hardware schedule, exclusions, clarifications, alternates, allowances, risk scoring from uploaded PDF drawings), `GET /api/bid/status/:jobId` (poll analysis status), `POST /api/bid/calculate` (pricing engine: material/labor/hardware rates with AWI grade, complexity, and hardware tier multipliers, waste factors, overhead/profit/escalation/bond/contingency/insurance/delivery calculations via `calculateBid()`), `POST /api/bid/download-bid-letter` (professional bid cover letter PDF with GC address block, lump sum box, alternates, exclusions, clarifications, drawing refs, signature block), `POST /api/bid/download-estimate` (landscape detailed estimate PDF by group/category with cost buildup summary), `POST /api/bid/download-scope` (formal scope document PDF: inclusions by group/category, exclusions, by-others, allowances, alternates, clarifications, schedule, payment terms), `POST /api/bid/download-takeoff-excel` (Quantity Takeoff Excel: 4 worksheets — line items, summary, by room, cost buildup with color-coded complexity and status), `POST /api/bid/download-hardware-excel` (Hardware Schedule Excel with lead time flagging).
-   **Project Management**: `GET /api/projects` (user projects), `GET /api/projects/:id` (project details).
-   **Company Profile**: `GET /api/company-profile` (get profile), `PUT /api/company-profile` (upsert with step-based field whitelisting).
-   **Custom Parameters**: `GET /api/custom-parameters` (list user's params), `POST /api/custom-parameters` (request new), `PUT /api/custom-parameters/:id` (update value for approved/active), `DELETE /api/custom-parameters/:id` (remove requested/rejected only).
-   **Authentication**: Replit OIDC login/logout/callback, user session management.
-   **Health Check**: `GET /health` endpoint.

## System Design Choices

-   **Monorepo Strategy**: Centralized dependency management and simplified cross-package imports.
-   **Database Schema**: `users`, `sessions`, `projects`, `company_profiles`, `custom_parameters` tables. `projects` table stores `scopeData`, `estimateParams`, and `projectInfoData` as `jsonb`. `company_profiles` stores company info, millwork specialties, operations config, software stack, pricing/rates, and past project history with checkpoint-based completion tracking.
-   **AI Analysis Output**: Standardized JSON schema for AI results, encompassing project metadata, scope breakdown (levels, rooms, items), RFIs, risk analysis, and an executive project report.
-   **Takeoff Types**: `TakeoffItem` includes confidence (High/Medium/Low), confidence_reason, fabrication_type (Custom/Off-the-Shelf/Modified Standard/Unknown), awi_grade_tag, revision_flag, and supports units EA/LF/SF/CF/SET. `TakeoffMeta` includes sheets_analyzed, title_block (project_name, architect, date, revision, sheet_numbers), missing_info_alerts (type, description, severity, sheet_ref), assumptions (item_ref, what_was_assumed, basis), and hardware_schedule (item_name, associated_cabinet, quantity, type, notes). 15 categories including "Blocking / Solid Components".
-   **Scope Types**: `ScopeItem` includes id, item_name, category (12 categories), location_room, location_level, description, material, finish, awi_grade, quantity, unit, sheet_ref_plan, sheet_ref_elevation, inclusion_status (included/excluded/by_others/needs_clarification), notes, special_conditions. `ScopeMeta` includes project_name, architect, date, revision, counts, sheets (SheetInfo), conflicts (ScopeConflict with severity Critical/Warning/Info), clarifications (ClarificationItem with priority High/Medium/Low). 12 scope categories with distinct color map. Background job-based analysis with polling.
-   **Expanded ProjectInfo**: `ProjectInfo` includes project_type, building_type, scope_inclusions (string[]), scope_exclusions, architect_name, general_contractor, bid_date, project_address, square_footage, num_floors, drawing_scale, linked_project_id. Sent to AI prompt as contextual guidance via `buildProjectContext()`. Takeoff Step 1 now features project selector (auto-fill from existing projects), scope inclusion pills, collapsible optional details section. Step 2 has essential vs optional file type guides.
-   **RFI Types**: `RfiItem` includes id, scope_category (13 categories including "General / Cross-Discipline"), issue_type (11 types: Missing View/Detail, Dimension Conflict, Material/Finish Unspecified, Scope Ambiguity, Coordination Gap, Code/Compliance, Hardware/Accessory, Structural/Blocking, MEP Conflict, Specification vs Drawing, Missing Information), subject, description, suggested_question, directed_to (Architect/General Contractor/Engineer/Owner/Design Team), why_directed_to, priority (Critical/High/Medium/Low), impact_if_unresolved, sheet_ref, detail_ref, location, related_spec_section. `RfiMeta` includes counts by priority, by_scope, by_directed_to, sheets_reviewed.
-   **Bid Creator Types**: `BidLineItem` includes id, item_name, item_type, category (40+ scope categories across Architectural Millwork, Casework & Cabinetry, Hardware, Plumbing groups), location_room, location_floor, complexity (Standard/Moderate/High/Custom/Curved/Carved with multipliers 1.0–3.0), material/finish specs, quantity, unit (EA/LF/SF/BF/SET), shop/finish/install hours per unit and total, material_extended (with waste), hardware_cost, subcontract_cost, line_total, inclusion_status (included/excluded/by_others/allowance/alternate). `CostBuildup` with direct (material/hardware/subcontract/shop_labor/finish_labor/field_labor/delivery), indirect (overhead/insurance/bond), markup (profit/escalation/contingency), base_bid (rounded to $50). `BidSettings` with awi_grade, primary_material/finish, hardware_tier, labor rates, overhead/profit/waste/contingency/delivery/insurance percentages. Bond pricing uses `projectInfo.bond_required` and `projectInfo.bond_rate`. `AIExtractedScope` is the AI output interface with items, hardware, exclusions, clarifications, alternates, allowances, drawing_refs, spec_sections, risk_factors, risk_score. 5-step wizard: Project Info → Upload → AI Analysis (poll 2500ms) → Pricing Config → Bid Review & Downloads.
-   **Project Report Types**: `ProjectReportResult` contains 10-section output: project_identity, sheet_analysis, scope_overview, zone_scopes, scope_complexity, drawing_completeness, drawing_consistency, sheet_clarity, design_risks/coordination_risks/constructability_risks/commercial_risks (RiskFlag[]), spec_review, finish_analysis, hardware_analysis, room_reports (RoomReport[]), coordination_items, shop_drawing_reqs, site_conditions, effort_estimation, schedule_intelligence, procurement_intelligence, clarifications (ClarificationItem[]), info_required, executive_summary. `ProjectReportMeta` includes aggregate scores (drawing_completeness_pct, scope_clarity_pct, risk_level, complexity). Risk severity: Critical/High/Medium/Low. Complexity: Simple/Medium/Complex/High Custom.
-   **Authentication**: Replit OIDC for secure user authentication and session management.
-   **Environment Variables**: Managed via Replit for API keys and sensitive configuration.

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
-   **Frontend State Management**: React Query (generated hooks via Orval)
-   **UI Components/Animation**: `react-dropzone`, `react-hook-form`, `framer-motion`
-   **Stripe**: Although installed, Stripe integration (`stripe`, `stripe-replit-sync`) is currently disabled and not used at runtime.