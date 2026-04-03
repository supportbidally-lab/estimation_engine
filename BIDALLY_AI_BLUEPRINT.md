# BIDALLY AI - Complete Platform Blueprint

**Product:** Bidally AI (bidally.ai)
**Company:** A2Z Millwork Design LLC
**Version:** 2.0
**Document Date:** April 2026
**Classification:** Internal Technical Documentation

---

## TABLE OF CONTENTS

1. [Executive Summary](#1-executive-summary)
2. [System Architecture](#2-system-architecture)
3. [Technology Stack](#3-technology-stack)
4. [Authentication & Authorization](#4-authentication--authorization)
5. [Database Schema](#5-database-schema)
6. [AI Analysis Pipeline (7-Layer Architecture)](#6-ai-analysis-pipeline-7-layer-architecture)
7. [API Reference](#7-api-reference)
8. [Frontend Pages & Routes](#8-frontend-pages--routes)
9. [Pricing & Tier System](#9-pricing--tier-system)
10. [Credit System](#10-credit-system)
11. [Stripe Integration](#11-stripe-integration)
12. [Email & Notification System](#12-email--notification-system)
13. [Report Generation](#13-report-generation)
14. [Team Management & RBAC](#14-team-management--rbac)
15. [OTP Verification System](#15-otp-verification-system)
16. [Referral & Offers System](#16-referral--offers-system)
17. [Company Branding & Customization](#17-company-branding--customization)
18. [Templates & Configuration](#18-templates--configuration)
19. [Domain Knowledge Engine](#19-domain-knowledge-engine)
20. [SEO/AEO/GEO Optimization](#20-seoaeogeo-optimization)
21. [Security Architecture](#21-security-architecture)
22. [Deployment & Infrastructure](#22-deployment--infrastructure)
23. [Flow Charts](#23-flow-charts)
24. [Environment Variables & Secrets](#24-environment-variables--secrets)
25. [File Structure](#25-file-structure)
26. [Version History](#26-version-history)

---

## 1. EXECUTIVE SUMMARY

Bidally AI is an AI-powered millwork estimating platform built for commercial and residential construction estimators. It transforms architectural PDF drawings into detailed, priced bid packages using Anthropic Claude's vision capabilities, enhanced by a proprietary 7-layer domain intelligence system.

### Core Value Proposition
- Upload architectural PDFs and receive a complete millwork estimate in 15-45 minutes
- AI extracts every cabinet, countertop, trim piece, door, and specialty item
- Generates professional bid letters, takeoff spreadsheets, RFI logs, and risk reports
- 4-tier pricing from free Community Queue to white-glove AI + Human Estimator service

### Key Metrics
- 7 AI-powered analysis tools
- 14 drawing notation decoders
- 11 millwork category labor databases
- 8 regional labor rate markets
- 15+ report download formats (PDF, Excel, CSV)

---

## 2. SYSTEM ARCHITECTURE

### Architecture Overview

```
+------------------+       +--------------------+       +------------------+
|                  |       |                    |       |                  |
|   React + Vite   | <---> |   Express 5 API    | <---> |   PostgreSQL     |
|   Frontend       |  REST |   Server           |  ORM  |   Database       |
|   (estimator)    |       |   (api-server)     |       |   (Drizzle)      |
|                  |       |                    |       |                  |
+------------------+       +--------------------+       +------------------+
                                   |
                     +-------------+-------------+
                     |             |             |
              +------+----+ +-----+-----+ +-----+-----+
              | Anthropic  | |  Stripe   | |  Resend   |
              | Claude AI  | |  Payments | |  Email    |
              | (Vision)   | |           | |           |
              +------------+ +-----------+ +-----------+
```

### Monorepo Structure

```
workspace/
  artifacts/
    api-server/          # Express 5 backend (esbuild)
    estimator/           # React + Vite frontend
    mockup-sandbox/      # Component preview server (dev only)
  lib/
    db/                  # Drizzle ORM schema & migrations
  scripts/               # Utility scripts (seed data, etc.)
```

### Request Flow
1. User interacts with React frontend
2. Frontend sends API requests to Express server (path-based routing via proxy)
3. API server authenticates via session cookie, processes request
4. For AI analysis: job queued -> PDF chunked -> Claude Vision called -> results merged -> post-processed -> returned
5. For reports: scope data -> PDF/Excel generator -> file store -> download token -> streamed to client

---

## 3. TECHNOLOGY STACK

### Backend
| Component | Technology | Version |
|-----------|-----------|---------|
| Runtime | Node.js | 24 |
| Language | TypeScript | 5.9 |
| Framework | Express | 5 |
| Build Tool | esbuild | Latest |
| ORM | Drizzle ORM | Latest |
| Database | PostgreSQL | 16 |
| Validation | Zod | 4 |
| PDF Generation | pdfkit + fontkit | Latest |
| Excel Generation | exceljs | Latest |
| File Upload | multer | Latest |
| Logging | pino + pino-pretty | Latest |

### Frontend
| Component | Technology | Version |
|-----------|-----------|---------|
| Framework | React | 19 |
| Build Tool | Vite | Latest |
| Routing | wouter | Latest |
| State Management | React Query (TanStack) | Latest |
| Styling | Tailwind CSS | Latest |
| UI Components | Radix UI / shadcn | Latest |
| Animation | Framer Motion | Latest |
| Forms | react-hook-form | Latest |
| File Upload | react-dropzone | Latest |
| SEO | react-helmet-async | Latest |
| Fonts | Playfair Display, DM Sans, DM Mono | Google Fonts |

### External Services
| Service | Purpose | Integration Method |
|---------|---------|-------------------|
| Anthropic Claude | AI vision analysis | Replit AI Integrations proxy |
| Stripe | Payment processing | Replit Stripe integration |
| Resend | Transactional email | API key (RESEND_API_KEY) |
| Replit OIDC | User authentication | OpenID Connect with PKCE |

---

## 4. AUTHENTICATION & AUTHORIZATION

### Authentication Flow

```
User clicks "Sign In"
        |
        v
Browser redirects to Replit OIDC Provider
  (https://replit.com/oidc)
        |
        v
User authenticates with Replit account
        |
        v
Replit redirects to /api/callback with authorization code
        |
        v
Server exchanges code for tokens (Authorization Code + PKCE)
        |
        v
Server upserts user in 'users' table
        |
        v
Server creates session in 'sessions' table
  (32-byte random session ID)
        |
        v
Session ID set as httpOnly secure cookie ('sid')
        |
        v
User is authenticated
```

### Session Management
- **Storage:** Server-side in PostgreSQL `sessions` table
- **Session ID:** 32 bytes of cryptographic random data
- **Transport:** `httpOnly`, `secure` cookie named `sid`
- **Alternative Transport:** `Authorization: Bearer <sid>` header (for mobile/API access)
- **TTL:** 7 days default
- **Token Refresh:** `authMiddleware` automatically refreshes expired OIDC tokens using stored `refresh_token`

### Middleware Chain
1. `cors` - Cross-origin resource sharing
2. `cookie-parser` - Cookie parsing
3. `pino-http` - Request logging
4. `express.json()` - JSON body parsing (except Stripe webhook route)
5. `authMiddleware` - Session validation, token refresh, `req.user` population

### Mobile Authentication
- **Endpoint:** `POST /api/mobile-auth/token-exchange`
- **Flow:** Exchanges mobile authorization code for server session token
- **Logout:** `POST /api/mobile-auth/logout`

### Authorization Layers

#### Layer 1: Authentication Check
Every protected route checks `req.isAuthenticated()` before proceeding.

#### Layer 2: Tier-Based Feature Access
Controlled by `tierService.ts`:
- Community tier: 3 free bids/week, basic features
- Fast Track: Priority queue, full reports
- Elite: VIP priority, custom branding, API access
- AI + Human: Dedicated estimator, unlimited

#### Layer 3: Team RBAC
Controlled by `teams.ts` middleware:
- 4 roles: `owner`, `admin`, `estimator`, `viewer`
- 15 granular permissions across 3 groups
- Per-member permission overrides supported

---

## 5. DATABASE SCHEMA

### Entity Relationship Diagram

```
users (1) ----< (N) sessions
users (1) ----< (N) projects
users (1) ----< (N) user_credits
users (1) ----< (N) credit_transactions
users (1) ----< (N) verification_codes
users (1) ----< (N) company_profiles (1:1 via unique)
users (1) ----< (N) custom_parameters
users (1) ----< (N) pricing_scenarios
users (1) ----< (N) flow_templates
users (1) ----< (N) pricing_databases
users (1) ----< (N) bid_templates
users (1) ----< (N) service_templates
users (1) ----< (N) referral_codes (1:1)
users (1) ----< (N) referral_usages (as referrer OR referee)
users (1) ----< (N) offer_redemptions
users (1) ----< (N) teams (as owner)
users (1) ----< (N) team_members

teams (1) ----< (N) team_members
teams (1) ----< (N) team_invitations

analysis_jobs (standalone - background queue)
special_offers (standalone - promo system)
conversations (1) ----< (N) messages
```

### Table Definitions

#### `users`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | varchar | PK, default: gen_random_uuid() | User ID (from OIDC sub) |
| email | varchar | UNIQUE | User email |
| first_name | varchar | | First name |
| last_name | varchar | | Last name |
| profile_image_url | varchar | | Avatar URL |
| stripe_customer_id | varchar | | Stripe customer reference |
| stripe_subscription_id | varchar | | Active Stripe subscription |
| tier | varchar | NOT NULL, default: "community" | Current pricing tier |
| free_bids_used_this_week | integer | NOT NULL, default: 0 | Weekly free bid counter |
| free_bids_week_start | timestamp(tz) | | Week reset timestamp |
| email_verified | boolean | NOT NULL, default: false | Email verification status |
| phone_number | varchar | | Phone number |
| phone_verified | boolean | NOT NULL, default: false | Phone verification status |
| created_at | timestamp | NOT NULL, default: now() | Account creation |
| updated_at | timestamp | NOT NULL, default: now() | Last update |

#### `sessions`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| sid | varchar | PK | Session ID (32-byte random) |
| sess | jsonb | NOT NULL | Session data (tokens, user info) |
| expire | timestamp | NOT NULL, indexed | Expiration time |

#### `projects`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | integer | PK (identity) | Auto-increment ID |
| user_id | varchar | FK -> users.id | Project owner |
| project_name | varchar | NOT NULL | Project name |
| client_email | varchar | | Client contact email |
| client_company | varchar | | Client company name |
| uploaded_files | jsonb | | Array of file metadata |
| total_items | integer | | Extracted item count |
| total_base_hours | integer | | Total estimated hours |
| price_low | integer | | Low estimate range |
| price_high | integer | | High estimate range |
| status | varchar | default: "completed" | Project status |
| scope_data | jsonb | | Full AI analysis results |
| estimate_params | jsonb | | Estimation parameters used |
| project_info_data | jsonb | | User-provided project info |
| created_at | timestamp | NOT NULL, default: now() | Creation time |

#### `analysis_jobs`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | varchar | PK | Job UUID |
| service_type | varchar | NOT NULL, indexed | Job type (e.g., "estimator-analyse") |
| status | varchar | default: "queued", indexed | queued/running/complete/error |
| progress | integer | default: 0 | 0-100 percentage |
| current_step | varchar | | Human-readable status message |
| priority | integer | default: 100 | Queue priority (lower = higher) |
| result_data | jsonb | | Final analysis output |
| input_meta | jsonb | | Job input parameters |
| error | text | | Error message if failed |
| user_id | varchar | | Associated user |
| created_at | timestamp | NOT NULL, indexed | Job creation time |
| started_at | timestamp | | Processing start time |
| completed_at | timestamp | | Processing completion time |

#### `user_credits`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | integer | PK (identity) | Auto-increment ID |
| user_id | varchar | FK -> users.id, indexed | Credit owner |
| tier | varchar | NOT NULL | Associated tier |
| credits_remaining | integer | NOT NULL, default: 0 | Available credits |
| credits_total | integer | NOT NULL, default: 0 | Total credits purchased |
| subscription_type | varchar | | one-time/monthly/annual |
| billing_cycle | varchar | | Current billing cycle |
| stripe_subscription_id | varchar | | Stripe subscription reference |
| period_start | timestamp | | Billing period start |
| period_end | timestamp | | Billing period end |
| carry_over | boolean | NOT NULL, default: false | Credits carry to next period |
| active | boolean | NOT NULL, default: true, indexed | Whether bucket is active |

#### `credit_transactions`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | integer | PK (identity) | Auto-increment ID |
| user_id | varchar | FK -> users.id, indexed | Transaction owner |
| type | varchar | NOT NULL | purchase/consume/bonus/refund |
| amount | integer | NOT NULL | Credit amount (+/-) |
| tier | varchar | NOT NULL | Associated tier |
| balance_after | integer | | Balance after transaction |
| stripe_payment_id | varchar | | Stripe payment reference |
| description | text | | Human-readable description |
| job_id | varchar | | Associated analysis job |
| created_at | timestamp | NOT NULL, default: now(), indexed | Transaction time |

#### `company_profiles`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | integer | PK (identity) | Auto-increment ID |
| user_id | varchar | FK -> users.id, UNIQUE | Profile owner (one per user) |
| company_name | varchar | | Company name |
| labor_rate_low | integer | | Low labor rate ($/hr) |
| labor_rate_high | integer | | High labor rate ($/hr) |
| markup_percent | integer | | Default markup % |
| overhead_percent | integer | | Default overhead % |
| profit_percent | integer | | Default profit % |
| logo_data | text | | Base64 logo image |
| millwork_specialties | jsonb | | Array of specialties |
| past_projects | jsonb | | Portfolio data |
| created_at | timestamp | NOT NULL | Creation time |
| updated_at | timestamp | NOT NULL | Last update |

#### `verification_codes`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | integer | PK (identity) | Auto-increment ID |
| user_id | varchar | FK -> users.id, indexed | Code owner |
| type | varchar | NOT NULL | email/phone |
| target | varchar | NOT NULL, indexed | Email or phone number |
| code | varchar | NOT NULL | HMAC-hashed 6-digit code |
| expires_at | timestamp | NOT NULL | Code expiration (5 min) |
| verified | boolean | NOT NULL, default: false | Whether verified |
| attempts | integer | NOT NULL, default: 0 | Check attempts (max 5) |
| created_at | timestamp | NOT NULL, default: now() | Creation time |

#### `teams`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | integer | PK (identity) | Team ID |
| name | varchar | NOT NULL | Team display name |
| slug | varchar | UNIQUE | URL-safe identifier |
| owner_id | varchar | FK -> users.id | Team creator/owner |
| max_members | integer | default: 10 | Member limit |
| created_at | timestamp | NOT NULL | Creation time |
| updated_at | timestamp | NOT NULL | Last update |

#### `team_members`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | integer | PK (identity) | Membership ID |
| team_id | integer | FK -> teams.id (CASCADE) | Team reference |
| user_id | varchar | FK -> users.id | Member user |
| role | varchar | default: "viewer" | owner/admin/estimator/viewer |
| permissions | jsonb | | Custom permission overrides |
| joined_at | timestamp | NOT NULL | Join date |
| **UNIQUE** | | (team_id, user_id) | One membership per team |

#### `team_invitations`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | integer | PK (identity) | Invitation ID |
| team_id | integer | FK -> teams.id (CASCADE) | Target team |
| email | varchar | NOT NULL | Invitee email |
| role | varchar | default: "viewer" | Offered role |
| token | varchar | UNIQUE | Acceptance token |
| status | varchar | default: "pending" | pending/accepted/declined |
| invited_by | varchar | FK -> users.id | Inviter |
| created_at | timestamp | NOT NULL | Invitation date |
| expires_at | timestamp | | Expiration date |

#### `referral_codes`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | integer | PK (identity) | Code ID |
| user_id | varchar | FK -> users.id, UNIQUE | Code owner (one per user) |
| code | varchar | UNIQUE, NOT NULL | Format: BID-XXXXXXXX |
| created_at | timestamp | NOT NULL | Creation time |

#### `referral_usages`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | integer | PK (identity) | Usage ID |
| referral_code_id | integer | FK -> referral_codes.id | Code used |
| referrer_id | varchar | FK -> users.id | Person who shared |
| referee_id | varchar | FK -> users.id | Person who redeemed |
| referrer_credits | integer | NOT NULL, default: 2 | Credits earned by referrer |
| referee_credits | integer | NOT NULL, default: 3 | Credits earned by referee |
| created_at | timestamp | NOT NULL | Redemption time |

#### `special_offers`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | integer | PK (identity) | Offer ID |
| code | varchar | UNIQUE, NOT NULL | Promo code |
| title | varchar | NOT NULL | Display title |
| description | text | | Offer description |
| credits | integer | NOT NULL | Credits granted |
| tier | varchar | NOT NULL | Credited tier |
| max_redemptions | integer | | Total use limit |
| current_redemptions | integer | default: 0 | Current use count |
| tier_restriction | varchar | | Required user tier |
| starts_at | timestamp | | Availability start |
| expires_at | timestamp | | Expiration date |
| active | boolean | NOT NULL, default: true | Whether active |

#### `offer_redemptions`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | integer | PK (identity) | Redemption ID |
| offer_id | integer | FK -> special_offers.id | Redeemed offer |
| user_id | varchar | FK -> users.id | Redeeming user |
| created_at | timestamp | NOT NULL | Redemption time |
| **UNIQUE** | | (offer_id, user_id) | One redemption per user |

#### Template Tables (all follow same pattern)
Tables: `pricing_scenarios`, `flow_templates`, `pricing_databases`, `bid_templates`, `service_templates`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | integer | PK (identity) | Template ID |
| user_id | varchar | FK -> users.id | Owner |
| name | varchar | NOT NULL | Template name |
| description | text | | Description |
| config | jsonb | | Template configuration |
| is_default | boolean | default: false | System default flag |
| created_at | timestamp | NOT NULL | Creation time |
| updated_at | timestamp | NOT NULL | Last update |

---

## 6. AI ANALYSIS PIPELINE (7-LAYER ARCHITECTURE)

### Pipeline Overview

```
PDF Upload
    |
    v
[Stage 1] PDF Splitting (pdf-lib)
    |  Split into 5-page chunks
    v
[Stage 2] Batch Building
    |  Group chunks by MAX_BATCH_BYTES (2MB)
    v
[Stage 3] AI Vision Analysis (Claude Sonnet)
    |  Parallel batch processing with streaming
    |  System prompt: 270+ lines of millwork expertise
    v
[Stage 4] JSON Repair & Parsing
    |  Brace-balancing, truncation recovery
    v
[Stage 5] Result Merging
    |  Cross-batch level/room/item deduplication
    v
[Stage 6] 7-Layer Domain Intelligence Post-Processing
    |  (see layers below)
    v
[Stage 7] Final Response
    |  Enhanced scope + domainIntelligence metadata
    v
 Client Receives Results
```

### Layer 1: Document Intelligence
- PDF quality assessment (file size analysis)
- Sheet type classification (floor_plan, elevation, section, detail, finish_schedule, hardware_schedule, door_schedule, specification)
- Title block extraction (sheet number, title, scale, revision, date)
- Drawing set completeness scoring

### Layer 2: Vision Extraction
- Per-sheet-type system prompts (200+ lines)
- Residential vs. commercial auto-detection
- Room-by-room extraction (kitchen, bath, closets, living room, mudroom, stairs)
- Cabinet code recognition (B36, W3042, T84, VB24, SB36, DB18)
- Drawing notation awareness (TYP, SIM, NIC, OFCI, OFOI, BY GC)
- Dimension reading protocol (top-to-bottom elevation scanning)

### Layer 3: Domain Knowledge Engine
Located in `artifacts/api-server/src/data/domainKnowledge.ts`:

**Cabinet Code Decoder:**
| Code Pattern | Example | Decoded |
|-------------|---------|---------|
| B## | B36 | 36" Base Cabinet (34.5"H x 24"D) |
| W####  | W3042 | 30"W x 42"H Upper Cabinet (12"D) |
| T## | T84 | 24"W x 84"H Tall Cabinet (24"D) |
| VB## | VB24 | 24" Vanity Base (34"H x 21"D) |
| SB## | SB36 | 36" Sink Base Cabinet |
| DB## | DB18 | 18" Drawer Base Cabinet |

**Standard Cabinet Dimensions:**
| Type | Height | Depth | Toe Kick |
|------|--------|-------|----------|
| Base | 34.5" | 24" | 3.5"H x 3"D |
| Upper | 30/36/42" | 12" | Mount at 54" AFF |
| Tall | 84/90/96" | 24" | - |
| Vanity | 34" | 21" | ADA clearance: 27" |

**Drawing Notations (14 decoded):**
| Notation | Meaning | Action |
|----------|---------|--------|
| TYP | Typical — all similar conditions | Count all instances |
| SIM | Similar but not identical | Verify individually |
| NIC | Not in contract | Exclude from scope |
| OFCI | Owner furnished, contractor installed | Labor only, no material |
| OFOI | Owner furnished, owner installed | Exclude entirely |
| BY GC | General contractor scope | Exclude from millwork |
| BY OTH | By others | Exclude from millwork |
| FV | Field verify | Flag for field measurement |
| VIF | Verify in field | Flag for field measurement |
| TBD | To be determined | Include as allowance |
| EXIST | Existing — to remain | Exclude unless modified |
| NEW | New work | Include in scope |
| ALT | Alternate | Price separately |
| FF&E | Furniture, fixtures & equipment | Exclude — not millwork |

**Labor Hours Database (11 categories):**
| Category | Shop Hours | Field Hours | Unit |
|----------|-----------|-------------|------|
| Base Cabinets | 4.0 | 1.5 | EA |
| Upper Cabinets | 3.5 | 1.5 | EA |
| Tall Cabinets / Pantry | 6.0 | 2.0 | EA |
| Vanity Cabinets | 4.5 | 2.0 | EA |
| Countertops | 2.0 | 1.0 | LF |
| Millwork Trim / Moulding | 0.1 | 0.15 | LF |
| Paneling / Wainscoting | 0.15 | 0.2 | SF |
| Reception / Custom Casework | 12.0 | 4.0 | EA |
| Shelving / Bookcases | 3.0 | 1.0 | EA |
| Doors / Frames | 2.0 | 1.5 | EA |
| Specialty Millwork | 16.0 | 6.0 | EA |

**Regional Labor Rates ($/hour):**
| Market | Shop Rate | Field Rate | Union Premium | Prevailing Wage Premium |
|--------|-----------|-----------|---------------|------------------------|
| Austin, TX | $45 | $55 | 1.35x | 1.25x |
| Dallas, TX | $45 | $55 | 1.35x | 1.25x |
| Houston, TX | $44 | $54 | 1.35x | 1.25x |
| New York, NY | $75 | $95 | 1.45x | 1.40x |
| Los Angeles, CA | $65 | $82 | 1.42x | 1.38x |
| Chicago, IL | $60 | $75 | 1.40x | 1.35x |
| Toronto, ON | $55 | $68 | 1.38x | 1.30x |
| Windsor, ON | $48 | $58 | 1.38x | 1.30x |
| Default | $50 | $62 | 1.35x | 1.25x |

### Layer 4: Cross-Reference Validation
- Plan-to-elevation cross-referencing
- Dimension consistency checks (>2" difference flagged)
- TYP notation multiplication verification
- Cross-batch deduplication (scoped by level + room)

### Layer 5: Confidence Scoring
Per-item confidence (10-98 scale):

**Boost Factors:**
| Condition | Points |
|-----------|--------|
| Has drawing reference | +5 |
| Multiple drawing references | +5 |
| Quantity specified | +5 |
| Detailed notes (>10 chars) | +3 |
| Specific description (>30 chars) | +5 |
| Dimensions in description | +3 |

**Penalty Factors:**
| Condition | Points |
|-----------|--------|
| No drawing reference | -10 |
| Generic description (<15 chars) | -10 |
| Zero quantity | -15 |
| High complexity item | -5 |

**Confidence Levels:**
| Score Range | Level |
|-------------|-------|
| 85-98 | High |
| 65-84 | Medium |
| 40-64 | Low |
| 10-39 | Flagged |

### Layer 6: Human Review Queue
- Auto-approved: Confidence >= 75, no warnings or conflicts
- Needs review: Confidence 40-74 or has warning flags
- Critical review: Confidence < 40, critical flags, or dimension conflicts

### Layer 7: Learning & Feedback
- Correction recording with pattern storage
- Pattern-based auto-correction (threshold: 3+ corrections)
- Material and finish correction learning

### AI Configuration
| Parameter | Value |
|-----------|-------|
| Model | claude-sonnet-4-6 |
| Max Tokens | 32,000 |
| API Method | client.messages.stream() + finalMessage() |
| Base URL | AI_INTEGRATIONS_ANTHROPIC_BASE_URL |
| API Key | AI_INTEGRATIONS_ANTHROPIC_API_KEY |
| Pages Per Chunk | 5 |
| Max Batch Size | 2,000,000 bytes |
| Max Concurrent Jobs | 15 |

### AI Response Schema
```json
{
  "projectType": "Single-Family Residential",
  "buildingLevels": 2,
  "drawingTypesFound": ["Floor Plan", "Interior Elevation", "Section"],
  "detailingLevel": "Standard|Custom|Premium",
  "totalItems": 47,
  "totalBaseHours": 312,
  "scopeSummary": {
    "casework": { "count": 18, "hours": 120 },
    "millwork": { "count": 8, "hours": 45 },
    "trim": { "count": 12, "hours": 28 },
    "countertop": { "count": 4, "hours": 32 },
    "doors": { "count": 3, "hours": 15 },
    "specialty": { "count": 2, "hours": 72 }
  },
  "levels": [{
    "level": "Level 1",
    "rooms": [{
      "room": "Kitchen",
      "roomType": "Residential Kitchen",
      "items": [{
        "item": "12 LF Upper Cabinets - Maple Veneer, 42\"H",
        "category": "casework",
        "unit": "LF",
        "qty": 12,
        "baseHours": 8,
        "drawingRefs": ["A-501", "ID-201"],
        "notes": "Full overlay doors, soft-close hinges",
        "confidenceScore": 88,
        "confidenceLevel": "High",
        "complexityRating": "Medium",
        "flags": [],
        "zone": { "isWetArea": true }
      }]
    }]
  }],
  "rfis": [{ "id": "RFI-001", "subject": "...", "drawingRef": "..." }],
  "riskAnalysis": [{ "id": "RISK-001", "title": "...", "severity": "High" }],
  "projectReport": { "executiveSummary": "...", "complexityRating": "High" },
  "domainIntelligence": {
    "totalItemsProcessed": 47,
    "deduplicatedCount": 3,
    "flagsGenerated": 12,
    "criticalFlags": 1,
    "warningFlags": 8,
    "hardwareEstimate": { "hinges": 96, "pulls": 48, "summary": "..." },
    "sanityWarnings": ["..."],
    "confidenceDistribution": { "high": 28, "medium": 14, "low": 4, "flagged": 1 },
    "complexityDistribution": { "simple": 20, "medium": 18, "complex": 7, "highCustom": 2 }
  }
}
```

---

## 7. API REFERENCE

### Base URL
All endpoints are prefixed with `/api`.

### Authentication
All endpoints (except health check) require a valid session cookie (`sid`) or `Authorization: Bearer <sid>` header.

### Health
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/healthz` | No | System health check |

### Auth
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/auth/user` | Yes | Get current authenticated user |
| GET | `/api/login` | No | Initiate OIDC login flow |
| GET | `/api/callback` | No | OIDC callback handler |
| GET | `/api/logout` | Yes | Clear session and logout |
| POST | `/api/mobile-auth/token-exchange` | No | Exchange mobile auth code for session |
| POST | `/api/mobile-auth/logout` | Yes | Mobile-specific logout |

### Estimator (AI Analysis)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/analyse` | Yes | Start drawing analysis job |
| GET | `/api/analyse/status/:jobId` | Yes | Poll analysis job status |
| POST | `/api/generate` | Yes | Generate estimate from scope data |
| POST | `/api/generate-deliverable` | Yes | Generate specific deliverable by type |
| POST | `/api/email` | Yes | Send estimate via email |
| GET | `/api/download/:id` | Yes | Download generated file |

**POST `/api/analyse` Request Body:**
```json
{
  "archFiles": [{ "name": "plans.pdf", "type": "application/pdf", "data": "<base64>" }],
  "sampleFiles": [{ "name": "sample.jpg", "type": "image/jpeg", "data": "<base64>" }],
  "projectInfo": {
    "projectName": "Maple Creek Residence",
    "projectType": "Single-Family Residential",
    "location": "Austin, TX",
    "levels": "2",
    "squareFootage": "4500",
    "awiGrade": "Custom",
    "notes": "Focus on kitchen and master bath"
  }
}
```

**GET `/api/analyse/status/:jobId` Response:**
```json
{
  "status": "done|pending|running|error",
  "progress": 85,
  "message": "Applying domain intelligence post-processing...",
  "scope": { "...full analysis results..." }
}
```

### Takeoff
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/takeoff` | Yes | Start takeoff generation |
| GET | `/api/takeoff/status/:jobId` | Yes | Poll takeoff job status |
| POST | `/api/takeoff/download-pdf` | Yes | Generate takeoff PDF |
| POST | `/api/takeoff/download-excel` | Yes | Generate takeoff Excel |
| POST | `/api/takeoff/download-csv` | Yes | Generate takeoff CSV |

### Scope of Work
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/scope` | Yes | Start scope generation |
| GET | `/api/scope/status/:jobId` | Yes | Poll scope job status |
| POST | `/api/scope/download-reference-pdf` | Yes | Generate scope reference PDF |
| POST | `/api/scope/download-excel` | Yes | Generate scope Excel |
| POST | `/api/scope/download-clarifications` | Yes | Generate clarification list PDF |

### RFI Log
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/rfi` | Yes | Start RFI generation |
| GET | `/api/rfi/status/:jobId` | Yes | Poll RFI job status |
| POST | `/api/rfi/download-pdf` | Yes | Generate RFI PDF |
| POST | `/api/rfi/download-excel` | Yes | Generate RFI Excel |

### Project Intelligence Report
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/project-report` | Yes | Start report generation |
| GET | `/api/project-report/status/:jobId` | Yes | Poll report job status |
| POST | `/api/project-report/download-pdf` | Yes | Generate report PDF |
| POST | `/api/project-report/download-excel` | Yes | Generate report Excel |

### Bid Creator
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/bid` | Yes | Start bid generation |
| POST | `/api/bid/analyse-prompt` | Yes | Analyze text prompt for bid |
| GET | `/api/bid/status/:jobId` | Yes | Poll bid job status |
| POST | `/api/bid/calculate` | Yes | Calculate bid pricing |
| POST | `/api/bid/prepare-download` | Yes | Prepare bid files for download |
| GET | `/api/bid/download/:token` | Yes | Download prepared bid file |
| POST | `/api/bid/reset-defaults/send-otp` | Yes | Send OTP for parameter reset |
| POST | `/api/bid/reset-defaults/verify-otp` | Yes | Verify OTP and reset parameters |

**Bid Download Types:**
- `bid-letter` - Professional bid letter PDF
- `estimate` - Detailed estimate PDF
- `scope` - Scope of work PDF
- `takeoff-excel` - Quantity takeoff Excel
- `hardware-excel` - Hardware schedule Excel

### Pricing & Credits
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/pricing/tiers` | No | List all pricing tiers |
| GET | `/api/pricing/credits` | Yes | Get user's credit balance |
| POST | `/api/pricing/check-bid` | Yes | Check if user has credits |
| POST | `/api/pricing/consume-bid` | Yes | Deduct 1 credit for analysis |
| POST | `/api/pricing/purchase` | Yes | Initiate Stripe checkout |
| POST | `/api/pricing/provision-credits` | Yes | Admin credit provisioning |
| GET | `/api/pricing/wait-time/:tier` | No | Get estimated wait time |
| GET | `/api/pricing/transactions` | Yes | List credit transactions |

### Stripe
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/stripe/subscription` | Yes | Get subscription status |
| POST | `/api/stripe/checkout` | Yes | Create Stripe checkout session |
| POST | `/api/stripe/sync-subscription` | Yes | Manually sync subscription |
| POST | `/api/stripe/customer-portal` | Yes | Get customer portal URL |
| GET | `/api/stripe/products` | No | List Stripe products |
| GET | `/api/stripe/products-with-prices` | No | List products with prices |
| POST | `/api/stripe/webhook` | No | Stripe webhook receiver (raw body) |

### Teams
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/teams` | Yes | List user's teams |
| POST | `/api/teams` | Yes | Create a new team |
| GET | `/api/teams/roles` | Yes | List available roles |
| GET | `/api/teams/:teamId` | Yes | Get team details |
| PUT | `/api/teams/:teamId` | Yes | Update team settings |
| DELETE | `/api/teams/:teamId` | Yes | Delete team (owner only) |
| GET | `/api/teams/:teamId/members` | Yes | List team members |
| PUT | `/api/teams/:teamId/members/:memberId/role` | Yes | Update member role |
| PUT | `/api/teams/:teamId/members/:memberId/permissions` | Yes | Update member permissions |
| DELETE | `/api/teams/:teamId/members/:memberId` | Yes | Remove team member |
| GET | `/api/teams/:teamId/invitations` | Yes | List pending invitations |
| POST | `/api/teams/:teamId/invitations` | Yes | Invite user to team |
| POST | `/api/teams/invitations/:token/accept` | Yes | Accept invitation |
| POST | `/api/teams/invitations/:token/decline` | Yes | Decline invitation |
| DELETE | `/api/teams/:teamId/invitations/:invitationId` | Yes | Cancel invitation |

### Verification
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/verify/status` | Yes | Get verification status |
| POST | `/api/verify/send` | Yes | Send verification code |
| POST | `/api/verify/check` | Yes | Check verification code |
| POST | `/api/verify/update-phone` | Yes | Update phone number |

### Account
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/account/dashboard` | Yes | Account dashboard summary |
| GET | `/api/account/transactions` | Yes | Billing transaction history |
| GET | `/api/account/usage-stats` | Yes | Usage statistics |
| GET | `/api/account/active-sessions` | Yes | List active sessions |
| DELETE | `/api/account/sessions/:handle` | Yes | Terminate a session |
| PUT | `/api/account/profile` | Yes | Update profile |

### Projects
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/projects` | Yes | List user's projects |
| GET | `/api/projects/:id` | Yes | Get project details |

### Company Profile
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/company-profile` | Yes | Get company profile |
| PUT | `/api/company-profile` | Yes | Update company profile |
| GET | `/api/company-profile/branding` | Yes | Get branding settings |
| PUT | `/api/company-profile/branding` | Yes | Update branding |
| POST | `/api/company-profile/fetch-website` | Yes | Scrape website for profile data |

### Custom Parameters
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/custom-parameters` | Yes | List custom parameters |
| POST | `/api/custom-parameters` | Yes | Create parameter |
| PUT | `/api/custom-parameters/:id` | Yes | Update parameter |
| DELETE | `/api/custom-parameters/:id` | Yes | Delete parameter |

### Template CRUD (Pricing Scenarios, Flow Templates, Pricing Databases, Bid Templates, Service Templates)

All template routes follow the same pattern:

| Method | Endpoint Pattern | Description |
|--------|-----------------|-------------|
| GET | `/api/{resource}` | List all for user |
| GET | `/api/{resource}/:id` | Get by ID |
| POST | `/api/{resource}` | Create new |
| PUT | `/api/{resource}/:id` | Update |
| DELETE | `/api/{resource}/:id` | Delete |
| POST | `/api/{resource}/:id/duplicate` | Duplicate |

Resource paths: `/api/scenarios`, `/api/flows`, `/api/pricing-db`, `/api/bid-templates`, `/api/service-templates`

### Referrals & Offers
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/referrals/my-code` | Yes | Get user's referral code |
| POST | `/api/referrals/redeem` | Yes | Redeem a referral code |
| GET | `/api/referrals/offers` | Yes | List available offers |
| POST | `/api/referrals/redeem-offer` | Yes | Redeem a promo code |

### Meetings
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/meetings/schedule` | Yes | Schedule a meeting |

---

## 8. FRONTEND PAGES & ROUTES

### Route Map

| Route | Component | Description | Auth Required |
|-------|-----------|-------------|---------------|
| `/` | Home | Landing page + 5-step analysis wizard | No |
| `/learn` | Learn | Learning center with tutorials and FAQs | No |
| `/pricing` | Pricing | Subscription plans and tier comparison | No |
| `/account` | Account | User dashboard (5 tabs) | Yes |
| `/takeoff` | Takeoff | AI-powered quantity extraction tool | Yes |
| `/scope-of-work` | ScopeOfWork | Structured scope breakdown | Yes |
| `/rfi-log` | RfiLog | AI-generated RFI log | Yes |
| `/project-report` | ProjectReport | Executive summary report | Yes |
| `/bid-creator` | BidCreator | Professional bid package generator | Yes |
| `/estimation` | ServicePage | Estimation service page | Yes |
| `/risk-analysis` | ServicePage | Risk analysis service page | Yes |
| `/project/:id` | ProjectDetail | Saved project detail view | Yes |
| `/setup` | CompanySetup | 6-step company setup wizard | Yes |
| `/custom-parameters` | CustomParameters | Estimation parameter config | Yes |
| `/scenarios` | PricingScenarios | Pricing strategy comparison | Yes |
| `/flows` | FlowTemplates | Estimation pipeline templates | Yes |
| `/pricing-db` | PricingDatabases | Custom pricing data management | Yes |
| `/bid-templates` | BidTemplates | Bid document templates | Yes |
| `/service-templates` | ServiceTemplates | Service report templates | Yes |
| `/branding` | CompanyBranding | Company logo and styling | Yes |
| `/verify` | Verification | Email/phone verification | Yes |
| `/offers` | Offers | Referrals and promo codes | Yes |
| `/team` | Team | Team management and RBAC | Yes |
| `/meeting` | Meeting | Schedule a consultation | No |

### Home Page (5-Step Wizard)
```
Step 1: Project Information
  - Project name, type, location, levels, square footage
  - AWI grade selection, additional notes

Step 2: Upload Drawings
  - PDF drag-and-drop upload (react-dropzone)
  - Optional: sample/reference files for quality calibration
  - File type validation (PDF, images)

Step 3: AI Analysis
  - Progress bar with real-time status updates
  - Polling /api/analyse/status/:jobId every 2 seconds
  - Shows batch processing progress

Step 4: Review Results
  - Scope summary by category
  - Level/Room/Item hierarchy
  - RFI log preview
  - Risk analysis preview

Step 5: Download Deliverables
  - PDF Scope of Work
  - Excel Estimation Workbook
  - RFI Log (PDF/Excel)
  - Project Intelligence Report
  - Risk Analysis Report
```

### Account Dashboard (5 Tabs)
```
Tab 1: Overview
  - Recent projects
  - Current tier badge
  - Quick stats

Tab 2: Billing & Plans
  - Current subscription status
  - Stripe billing portal link
  - Plan comparison
  - Purchase credits

Tab 3: Usage
  - Credits remaining
  - Projects this month
  - Analysis statistics
  - Transaction history

Tab 4: Security
  - Active sessions list
  - Session termination
  - Verification status

Tab 5: Settings
  - Profile editing (name, email)
  - Phone number management
  - Account preferences
```

### Company Setup (6-Step Wizard)
```
Step 1: Company Information
Step 2: Operations & Capacity
Step 3: Millwork Specialties
Step 4: Software & Integrations
Step 5: Pricing & History
Step 6: Review & Save
```

---

## 9. PRICING & TIER SYSTEM

### Tier Comparison

| Feature | Community | Fast Track | Elite Club | AI + Human |
|---------|-----------|-----------|------------|------------|
| **Price** | Free | $9.99/bid or $499/mo | $17.99/bid or $999/mo | $3,500/mo |
| **Annual** | Free | $4,990/yr | $9,990/yr | $35,000/yr |
| **Credits/mo** | 3/week | 60 (monthly) | 120 (monthly) | Unlimited |
| **Credits/yr** | 3/week | 720 (annual) | 1,440 (annual) | Unlimited |
| **Turnaround** | 3-5 hours | 15-45 min | 15-30 min | Managed |
| **Queue Priority** | 100 (lowest) | 50 | 10 | 1 (highest) |
| **AI Takeoff** | Basic | Full | Full | Full |
| **Scope of Work** | Summary | Full detail | Full detail | Full detail |
| **RFI Log** | - | Full | Full | Full |
| **Risk Analysis** | - | Full | Full | Full |
| **Project Report** | - | Full | Full | Full |
| **Report Formats** | PDF only | PDF + Excel + CSV | PDF + Excel + CSV | PDF + Excel + CSV |
| **Bidally Branding** | Yes | Removed | Removed | Removed |
| **Custom Branding** | - | - | Logo + colors | Full white-label |
| **Project History** | Last 5 | Unlimited | Unlimited | Unlimited |
| **API Access** | - | - | Yes | Yes |
| **Human Estimator** | - | - | - | Dedicated |
| **Phone Support** | - | - | Yes | Priority |
| **Self-Purchase** | N/A | Yes | Yes | No (meeting required) |

### Tier Slug Mapping
```
TierSlug = "community" | "fast_track" | "elite" | "ai_human"
```

---

## 10. CREDIT SYSTEM

### Credit Lifecycle

```
Purchase Credits (Stripe Checkout)
        |
        v
Webhook: checkout.session.completed
        |
        v
tierService.addCredits(userId, tier, amount, billingCycle)
        |
        v
Insert into user_credits table
  (credits_remaining = amount, active = true)
        |
        v
Log credit_transaction (type: "purchase")
```

```
User Starts Analysis
        |
        v
POST /api/pricing/check-bid
  -> Checks free bids (Community) or credits
        |
        v
POST /api/pricing/consume-bid
  -> Deducts 1 credit from earliest-expiring bucket
  -> Logs credit_transaction (type: "consume")
        |
        v
Analysis Proceeds
```

### Free Bid Rules (Community Tier)
- 3 free bids per week
- Week resets every 7 days from first bid
- Tracked via `free_bids_used_this_week` and `free_bids_week_start` in users table

### Credit Expiration
- **Monthly plans:** Credits expire at end of billing cycle
- **Annual plans:** Credits carry over month-to-month (`carry_over = true`)
- **One-time purchases:** No expiration

### Referral Credits
- Referrer earns 2 Fast Track credits per successful referral
- Referee earns 3 Fast Track credits upon signing up with referral code

---

## 11. STRIPE INTEGRATION

### Products & Prices

| Product | Price (One-time) | Price (Monthly) | Price (Annual) |
|---------|-----------------|-----------------|----------------|
| Fast Track | $9.99 | $499/mo | $4,990/yr |
| Elite Club | $17.99 | $999/mo | $9,990/yr |
| AI + Human | - | $3,500/mo | $35,000/yr |

### Checkout Flow
```
User selects plan on /pricing
        |
        v
POST /api/pricing/purchase
  -> Creates Stripe Checkout Session
  -> Passes metadata: { userId, tier, credits, billingCycle }
        |
        v
Redirect to Stripe Checkout
        |
        v
User completes payment
        |
        v
Stripe sends webhook: checkout.session.completed
        |
        v
POST /api/stripe/webhook
  -> webhookHandlers.ts processes event
  -> Reads metadata from session
  -> Calls tierService.addCredits()
  -> Updates user tier if subscription
```

### Webhook Events Handled
| Event | Action |
|-------|--------|
| `checkout.session.completed` | Provision credits, update tier |
| `invoice.paid` | Renew subscription credits |
| `customer.subscription.updated` | Sync tier status |
| `customer.subscription.deleted` | Downgrade to Community |

### Customer Portal
- Users can manage subscriptions via Stripe's hosted portal
- Accessible via `POST /api/stripe/customer-portal` -> returns portal URL

---

## 12. EMAIL & NOTIFICATION SYSTEM

### Email Provider
- **Service:** Resend
- **API Key:** `RESEND_API_KEY` (environment secret)
- **Default Sender:** `noreply@bidally.ai`
- **Support Email:** `support@bidally.ai`

### Email Flows

#### 1. OTP Verification (Email/Phone)
| Field | Value |
|-------|-------|
| Trigger | POST /api/verify/send |
| From | noreply@bidally.ai |
| To | User's email |
| Subject | "Your Bidally AI verification code" |
| Content | 6-digit code, 5-minute expiry notice |

#### 2. OTP for Parameter Reset
| Field | Value |
|-------|-------|
| Trigger | POST /api/bid/reset-defaults/send-otp |
| From | noreply@bidally.ai |
| To | User's email |
| Subject | "Bidally AI — Confirm Settings Reset" |
| Content | Warning template + 6-digit code |

#### 3. Meeting Request (Internal)
| Field | Value |
|-------|-------|
| Trigger | POST /api/meetings/schedule |
| From | noreply@bidally.ai |
| To | support@bidally.ai |
| Subject | "New Meeting Request: {name}" |
| Content | Full prospect details, topic, preferred time |

#### 4. Meeting Confirmation (User)
| Field | Value |
|-------|-------|
| Trigger | POST /api/meetings/schedule |
| From | noreply@bidally.ai |
| To | Requester's email |
| Subject | "Meeting Request Received — Bidally AI" |
| Content | Confirmation with request summary |

#### 5. Estimate Delivery
| Field | Value |
|-------|-------|
| Trigger | POST /api/email |
| From | onboarding@resend.dev (A2Z Millwork Design LLC) |
| To | Project contact email |
| Subject | "Your Millwork Estimate — {project name}" |
| Attachments | Scope of Work PDF + Estimation Workbook Excel |

---

## 13. REPORT GENERATION

### Report Types & Formats

| Report | PDF | Excel | CSV | Generator File |
|--------|-----|-------|-----|----------------|
| Scope of Work | Yes | Yes | - | bidScopePdf.ts, scopeExcel.ts |
| Quantity Takeoff | Yes | Yes | Yes | takeoffPdf.ts, takeoffExcel.ts |
| RFI Log | Yes | Yes | - | rfiPdf.ts, rfiExcel.ts |
| Project Intelligence | Yes | Yes | - | projectReportPdf.ts, projectReportExcel.ts |
| Bid Letter | Yes | - | - | bidLetterPdf.ts |
| Detailed Estimate | Yes | - | - | bidEstimatePdf.ts |
| Hardware Schedule | - | Yes | - | bidHardwareExcel.ts |
| Scope Reference | Yes | - | - | scopeReferencePdf.ts |
| Clarification List | Yes | - | - | (inline in scope route) |

### PDF Generation (pdfkit)
- Professional branded layouts with tables, headers, footers
- Company logo insertion when available
- Color-coded sections and severity badges
- Multi-page support with page numbering
- File store with unique ID for download

### Excel Generation (exceljs)
- Multi-sheet workbooks (Summary, Detail, by Category)
- Auto-sized columns with formatting
- Conditional formatting for confidence scores
- Formula cells for totals and subtotals

### File Storage
- In-memory file store with UUID-based retrieval
- Download tokens for secure access (bid downloads)
- Files streamed directly to client response

---

## 14. TEAM MANAGEMENT & RBAC

### Role Hierarchy
```
Owner (full control)
  |
  v
Admin (team management + all features)
  |
  v
Estimator (project work, no team management)
  |
  v
Viewer (read-only access)
```

### Permission Matrix

| Permission | Owner | Admin | Estimator | Viewer |
|------------|-------|-------|-----------|--------|
| manage_team | Yes | Yes | No | No |
| manage_billing | Yes | No | No | No |
| invite_members | Yes | Yes | No | No |
| remove_members | Yes | Yes | No | No |
| change_roles | Yes | Yes | No | No |
| create_projects | Yes | Yes | Yes | No |
| edit_projects | Yes | Yes | Yes | No |
| delete_projects | Yes | Yes | No | No |
| view_projects | Yes | Yes | Yes | Yes |
| run_estimates | Yes | Yes | Yes | No |
| download_reports | Yes | Yes | Yes | Yes |
| manage_templates | Yes | Yes | Yes | No |
| manage_branding | Yes | Yes | No | No |
| view_analytics | Yes | Yes | Yes | Yes |
| manage_settings | Yes | Yes | No | No |

### Invitation Flow
```
Admin creates invitation
  POST /api/teams/:teamId/invitations
  -> Generates secure token
  -> Stores in team_invitations (status: pending)
        |
        v
Invitee receives notification
        |
        v
Invitee accepts: POST /api/teams/invitations/:token/accept
  -> Validates token, checks team member limit
  -> Creates team_members record
  -> Updates invitation status to "accepted"

  OR

Invitee declines: POST /api/teams/invitations/:token/decline
  -> Updates invitation status to "declined"
```

### Security Rules
- Privilege escalation prevention: only owners can grant owner-level permissions
- Email verification required at invitation accept/decline
- Max member enforcement at both invite and accept time
- Team deletion restricted to owner role only

---

## 15. OTP VERIFICATION SYSTEM

### OTP Flow

```
User requests verification
  POST /api/verify/send
  -> Generate 6-digit random code
  -> HMAC-hash the code for storage
  -> Store in verification_codes table
  -> Send code via Resend email
        |
        v
User enters code
  POST /api/verify/check
  -> Retrieve latest code for user/target
  -> Check expiry (5 minutes)
  -> Check attempt count (max 5)
  -> Timing-safe comparison of HMAC hash
  -> Mark as verified
  -> Update user record (email_verified/phone_verified)
```

### Security Parameters
| Parameter | Value |
|-----------|-------|
| Code Length | 6 digits |
| Storage | HMAC-hashed |
| Comparison | Timing-safe (constant-time) |
| Expiry | 5 minutes |
| Max Attempts | 5 (then invalidated) |
| Resend Cooldown | 60 seconds |
| Target Binding | Code bound to target at check time |

### OTP Use Cases
1. **Email verification** — New account or email change
2. **Phone verification** — Phone number confirmation (sent via email until SMS configured)
3. **Parameter reset** — Confirming destructive action of resetting all bid parameters to defaults

### Reset Defaults OTP (Special Flow)
```
POST /api/bid/reset-defaults/send-otp
  -> Generates 6-digit code
  -> Stores in in-memory resetOtpStore Map
  -> 5-minute expiry, max 5 attempts
  -> Sends "Warning: Settings Reset" email

POST /api/bid/reset-defaults/verify-otp
  -> Validates code
  -> Resets all 18 bid parameters to factory defaults
  -> Clears OTP from store
```

---

## 16. REFERRAL & OFFERS SYSTEM

### Referral Program

| Parameter | Value |
|-----------|-------|
| Code Format | BID-XXXXXXXX (8 random alphanumeric) |
| Referrer Reward | 2 Fast Track credits |
| Referee Reward | 3 Fast Track credits |
| Limit | One code per user |
| Self-Referral | Blocked |

### Referral Flow
```
User generates referral code
  GET /api/referrals/my-code
  -> Creates BID-XXXXXXXX code if none exists
        |
        v
User shares code with colleague
        |
        v
Colleague creates account and redeems code
  POST /api/referrals/redeem
  -> Validates code exists
  -> Checks not self-referral
  -> Checks not already redeemed by this user
  -> Awards 3 credits to referee
  -> Awards 2 credits to referrer
  -> Logs referral_usages record
```

### Promotional Offers

| Code | Credits | Tier | Restrictions |
|------|---------|------|--------------|
| WELCOME5 | 5 | fast_track | New users only |
| FIRSTFREE | 1 | fast_track | None |
| BUNDLE25 | 25 | fast_track | None |
| ANNUAL2FREE | 2 | elite | Elite tier only |
| ELITEWEEK | 7 | elite | Elite tier only |
| BATCH5 | 5 | fast_track | None |

### Offer Redemption Rules
- One redemption per user per offer (UNIQUE constraint)
- Max total redemptions enforced
- Tier restriction validation
- Start/expiry date validation
- Active flag check

---

## 17. COMPANY BRANDING & CUSTOMIZATION

### Branding Features
- **Logo:** Upload company logo (base64 storage)
- **Colors:** Set primary, secondary, and accent brand colors
- **Fonts:** Select from approved font families
- **Tagline:** Company tagline for report headers
- **Report Styling:** Logo placement, color scheme applied to all generated PDFs

### Company Profile Fields
```
Company Name
Contact Email
Phone Number
Website
Address (Street, City, State, Zip)
License Number
Labor Rate Range (Low/High $/hr)
Markup Percentage
Overhead Percentage
Profit Percentage
Millwork Specialties (array)
Software Used (array)
Past Projects (portfolio data)
```

### Website Scraping
- `POST /api/company-profile/fetch-website` scrapes a URL for company info
- SSRF protection: validates URL against internal/private IP ranges
- Extracts: company name, description, contact info, location

---

## 18. TEMPLATES & CONFIGURATION

### Pricing Scenarios
User-defined formula-based pricing configurations:
- Labor rate overrides
- Markup/overhead/profit percentages
- Material escalation factors
- Regional adjustments
- Duplicate and modify existing scenarios

### Flow Templates
Estimation pipeline sequencing:
- Step ordering: Input -> Pricing -> Analysis -> Output
- Service type association
- Enable/disable individual steps
- Clone from built-in defaults

### Pricing Databases
Custom material and labor cost databases:
- CSV upload support
- Manual entry interface
- Unit cost by category
- Override built-in defaults
- Material and labor line items

### Bid Templates
Bid document layout customization:
- Built-in themes selection
- Section ordering and visibility
- Custom header/footer content
- Logo and branding placement
- Available themes from `/api/bid-templates/themes`
- Default sections from `/api/bid-templates/default-sections`

### Service Templates
Per-service report customization:
- Template per service type (takeoff, scope, rfi, etc.)
- Section visibility toggles
- Theme selection
- Custom branding per service
- Service types from `/api/service-templates/service-types`

### Bid Parameters (18 Industry-Standard)

| # | Parameter | Category | Default | Typical Range |
|---|-----------|----------|---------|---------------|
| 1 | labor_burden_pct | Labor Rates | 32% | 25-40% |
| 2 | overtime_multiplier | Labor Rates | 1.5x | 1.5-2.0x |
| 3 | sales_tax_pct | Material & Production | 0% | 0-10% |
| 4 | small_tools_pct | Material & Production | 2% | 1-3% |
| 5 | supervision_pct | Indirect Costs | 5% | 3-8% |
| 6 | permit_fees_pct | Indirect Costs | 0% | 0-3% |
| 7 | design_fee_pct | Indirect Costs | 0% | 0-5% |
| 8 | fuel_surcharge_pct | Indirect Costs | 0% | 0-3% |
| 9 | overhead_pct | Markup & Profit | 10% | 8-15% |
| 10 | profit_pct | Markup & Profit | 10% | 8-20% |
| 11 | contingency_pct | Markup & Profit | 5% | 3-10% |
| 12 | escalation_pct | Markup & Profit | 0% | 0-6% |
| 13 | risk_premium_pct | Markup & Profit | 0% | 0-5% |
| 14 | bond_pct | Compliance | 0% | 0-3% |
| 15 | insurance_pct | Compliance | 1.5% | 1-3% |
| 16 | shop_overhead_pct | Indirect Costs | 25% | 20-35% |
| 17 | equipment_pct | Material & Production | 3% | 2-5% |
| 18 | delivery_pct | Material & Production | 2% | 1-4% |

---

## 19. DOMAIN KNOWLEDGE ENGINE

### AWI Material Standards

| Grade | Case Body | Case Face | Drawer Box | Door Style | Joinery |
|-------|-----------|-----------|------------|------------|---------|
| Custom | Hardwood plywood — furniture grade | Solid hardwood face frame | Solid hardwood or dovetail | Solid hardwood frame and panel | Mortise and tenon, dovetail |
| Premium | Hardwood plywood — veneer core | Hardwood face frame or frameless | Hardwood or high-quality MDF | MDF or plywood with veneer | Dowel, confirmat, or dado |
| Economy | Particle board or MDF | MDF or particle board | MDF or melamine | Melamine or TFL | Cam lock or staple |
| Mixed | Verify per spec | Verify per spec | Verify per spec | Verify per spec | Verify per spec |

### Complexity Scoring Algorithm
```
Base Score by Category:
  casework / specialty = +30
  countertop = +20
  doors = +15
  millwork / trim = +10
  other = +10

Keyword Modifiers:
  "reception" or "custom" = +25
  "curved" or "radius" = +20
  "ada" or "accessible" = +10
  "waterfall" = +10
  "integrated" or "built-in" = +10
  Wet area room = +10
  Non-standard cabinet width = +15

Rating Scale:
  0-19 = Simple
  20-39 = Medium
  40-59 = Complex
  60+ = High_Custom
```

### Zone Classification Rules
| Zone Type | Keywords |
|-----------|----------|
| Wet Area | bath, toilet, restroom, kitchen, break, sink, shower, laundry, janitor, mop, powder |
| Public Area | lobby, reception, corridor, hall, conference, boardroom, waiting, entry, foyer |
| High Traffic | lobby, corridor, hall, reception, break room, kitchen, cafeteria |

### Hardware Estimation Algorithm
```
For each cabinet/casework item:
  estimatedDoors = max(1, round(qty))
  hinges += estimatedDoors * 2 (hinges per door)
  pulls += estimatedDoors

  If drawer item:
    drawerSlides += drawers * 2 * qty (pair per drawer)
    pulls += drawers * qty

softClose = hinges + drawerSlides
```

---

## 20. SEO/AEO/GEO OPTIMIZATION

### SEO Infrastructure
- `react-helmet-async` for dynamic per-page meta tags
- Title, description, canonical URL, OpenGraph, and Twitter Card tags on every page
- `SEOHead` component used on all indexed pages

### Structured Data (JSON-LD)
- **Organization Schema:** Bidally AI with A2Z Millwork Design LLC as parentOrganization
- **SoftwareApplication Schema:** Platform details, pricing, features
- **WebSite Schema:** Search action, URL
- **FAQ Schema:** On homepage only (for AI answer engines)

### AI Crawler Policy (robots.txt)
```
User-agent: GPTBot        -> Allowed
User-agent: Google-Extended -> Allowed
User-agent: ChatGPT-User  -> Allowed
User-agent: Anthropic-AI  -> Allowed
```

### Performance Optimizations
- Route-level code splitting via `React.lazy` / `Suspense`
- Vite manual chunks: vendor, query, ui
- Font preloading with `display=swap`
- Preconnect hints for external domains

### Static Assets
- `robots.txt` — Crawler directives
- `sitemap.xml` — 10 indexed URLs
- `favicon.svg` — Branded Bidally AI favicon

### Hidden A2Z Linkup
- Footer microdata with schema.org Organization and parentOrganization
- JSON-LD `parentOrganization` and `sameAs` pointing to a2zmillwork.com
- Subtle footer links to A2Z Millwork Design LLC website

---

## 21. SECURITY ARCHITECTURE

### Authentication Security
- OIDC with PKCE (Proof Key for Code Exchange) prevents authorization code interception
- Server-side session storage (no sensitive data in cookies)
- httpOnly + secure cookies prevent XSS cookie theft
- 7-day session TTL with automatic token refresh

### Input Validation
- Zod v4 schema validation on all API inputs
- SQL injection prevention via Drizzle ORM parameterized queries
- SSRF protection on website fetching (blocks private/internal IPs)

### OTP Security
- HMAC-hashed code storage (never stored in plaintext)
- Timing-safe comparison prevents timing attacks
- 5-attempt limit prevents brute force
- 5-minute expiry limits attack window
- 60-second resend cooldown prevents abuse

### Team Security
- Privilege escalation prevention (owner permissions cannot be granted by non-owners)
- Email verification required for invitation operations
- Member limit enforcement at both invite and accept time
- Cascade delete on team removal

### API Security
- Rate limiting on authentication endpoints
- Stripe webhook signature verification
- File upload size limits via multer
- Base64 data size limits for PDF processing

### Infrastructure Security
- TLS/mTLS via Replit proxy
- Environment secrets management (never exposed in code)
- PostgreSQL with parameterized queries only
- No direct database access from frontend

---

## 22. DEPLOYMENT & INFRASTRUCTURE

### Development Environment
- **Platform:** Replit
- **Runtime:** Node.js 24 on NixOS
- **Database:** Replit-managed PostgreSQL 16
- **Port Management:** Dynamic via `PORT` environment variable per artifact

### Build Process
```
Backend (api-server):
  esbuild -> dist/index.mjs (single bundle)
  Externals: pdfkit, fontkit, exceljs, multer, stripe-replit-sync, openid-client

Frontend (estimator):
  Vite -> dist/ (static assets)
  Manual chunks: vendor, query, ui
```

### Workflows
```
1. "artifacts/api-server: API Server"
   Command: pnpm --filter @workspace/api-server run dev
   -> Builds with esbuild, starts Express server on PORT

2. "artifacts/estimator: web"
   Command: pnpm --filter @workspace/estimator run dev
   -> Starts Vite dev server on PORT

3. "artifacts/mockup-sandbox: Component Preview Server"
   Command: pnpm --filter @workspace/mockup-sandbox run dev
   -> Component preview for canvas development
```

### Database Management
- Schema defined in `lib/db/src/schema/auth.ts`
- Migrations via `psql "$DATABASE_URL"` (drizzle push hangs)
- ORM: Drizzle with PostgreSQL adapter

### Monitoring
- pino + pino-pretty structured logging
- Per-job analysis metrics (tokens, parse status, batch count)
- Credit transaction audit trail

---

## 23. FLOW CHARTS

### User Registration & Onboarding
```
New User visits bidally.ai
        |
        v
Clicks "Sign In" -> Replit OIDC flow
        |
        v
Account created (Community tier, 3 free bids/week)
        |
        v
[Optional] Company Setup wizard (/setup)
        |
        v
[Optional] Email verification (/verify)
        |
        v
Upload first project (Home page wizard)
        |
        v
AI analyzes drawings -> Results in 3-5 hours (Community)
        |
        v
Download deliverables
        |
        v
[Upgrade] Purchase Fast Track or Elite for faster turnaround
```

### Project Analysis Flow
```
User uploads PDFs
        |
        v
POST /api/analyse -> Job queued
        |
        v
Job Worker picks up job
        |
        v
Split PDFs into 5-page chunks
        |
        v
Group chunks into batches (max 2MB each)
        |
        v
Parallel AI calls (Claude Sonnet)
  - System prompt: 270+ lines
  - Vision analysis of each batch
  - Streaming for long operations
        |
        v
Collect all batch responses
        |
        v
Repair malformed JSON
        |
        v
Merge results (deduplicate, combine levels/rooms)
        |
        v
Apply 7-Layer Domain Intelligence:
  1. Zone classification
  2. Cabinet code decoding
  3. Complexity scoring
  4. Confidence scoring
  5. Flag generation
  6. Hardware estimation
  7. Sanity checks
        |
        v
Return enhanced scope data
        |
        v
Frontend displays results
  - Scope summary
  - Level/Room/Item hierarchy
  - RFI log
  - Risk analysis
  - Domain intelligence metadata
        |
        v
User downloads reports (PDF/Excel/CSV)
```

### Credit Consumption Flow
```
User initiates analysis
        |
        v
Check tier:
  Community? -> Check free_bids_used_this_week < 3
  Paid tier? -> Check credits_remaining > 0
        |
        v
Sufficient credits?
  No -> Show upgrade prompt
  Yes -> Continue
        |
        v
Consume 1 credit
  -> Deduct from earliest-expiring bucket
  -> Log credit_transaction
        |
        v
Start analysis job
```

### Bid Generation Flow
```
User has analysis results
        |
        v
Navigate to /bid-creator
        |
        v
Configure bid parameters:
  - Labor rates (shop/field)
  - Markup, overhead, profit percentages
  - Compliance: bond, prevailing wage, union, LD
  - 18 industry-standard parameters
        |
        v
POST /api/bid/calculate
  -> Apply pricing formulas
  -> Direct costs + indirect costs + markup
  -> Return pricing breakdown
        |
        v
Review bid breakdown
  - Material, labor, hardware costs
  - Overhead, insurance, bonds, permits
  - Profit, escalation, contingency
        |
        v
POST /api/bid/prepare-download
  -> Generate selected report type
  -> Return download token
        |
        v
GET /api/bid/download/:token
  -> Stream file to client
```

### Team Collaboration Flow
```
User creates team
  POST /api/teams
        |
        v
Set team name, slug, max members
        |
        v
Invite team members
  POST /api/teams/:id/invitations
  -> Email with invitation token
        |
        v
Invitee accepts/declines
  POST /api/teams/invitations/:token/accept
        |
        v
Owner assigns roles
  PUT /api/teams/:id/members/:memberId/role
        |
        v
Custom permissions (optional)
  PUT /api/teams/:id/members/:memberId/permissions
        |
        v
Team members work on projects
  - Based on their permissions
  - Projects shared within team
```

### Meeting Booking Flow
```
User visits /meeting
        |
        v
Selects meeting type:
  - Video Call (30 min)
  - Phone Call (15 min)
  - In-Depth Consultation (60 min)
        |
        v
Fills form:
  - Name, email, phone, company
  - Topic (10 categories)
  - Preferred date/time (CST)
  - Additional details
        |
        v
POST /api/meetings/schedule
        |
        v
Two emails sent:
  1. Internal -> support@bidally.ai (full prospect details)
  2. Confirmation -> requester's email
        |
        v
A2Z team contacts prospect within 1 business day
```

---

## 24. ENVIRONMENT VARIABLES & SECRETS

### Required Secrets
| Variable | Description | Source |
|----------|-------------|--------|
| DATABASE_URL | PostgreSQL connection string | Replit-managed |
| SESSION_SECRET | Session encryption key | Manual |
| RESEND_API_KEY | Resend email service API key | Manual |
| AI_INTEGRATIONS_ANTHROPIC_BASE_URL | Anthropic proxy base URL | Replit AI Integration |
| AI_INTEGRATIONS_ANTHROPIC_API_KEY | Anthropic proxy API key | Replit AI Integration |
| STRIPE_SECRET_KEY | Stripe API secret key | Replit Stripe Integration |
| STRIPE_WEBHOOK_SECRET | Stripe webhook signing secret | Replit Stripe Integration |

### Runtime Variables
| Variable | Description | Default |
|----------|-------------|---------|
| PORT | Server listening port | Assigned by Replit |
| NODE_ENV | Environment mode | development |
| REPLIT_DEV_DOMAIN | Development domain | Assigned by Replit |
| REPLIT_DOMAINS | Production domain(s) | Assigned by Replit |

---

## 25. FILE STRUCTURE

```
workspace/
  artifacts/
    api-server/
      src/
        app.ts                          # Express app setup, middleware chain
        routes/
          index.ts                      # Route aggregator
          auth.ts                       # OIDC authentication routes
          health.ts                     # Health check
          account.ts                    # Account dashboard
          projects.ts                   # Project listing
          companyProfile.ts             # Company profile CRUD
          customParameters.ts           # Custom parameters CRUD
          pricing.ts                    # Tier & credit management
          stripe.ts                     # Stripe integration routes
          teams.ts                      # Team management & RBAC
          verification.ts              # OTP verification
          referrals.ts                 # Referral & offers
          meetings.ts                  # Meeting scheduling
          bid.ts                       # Bid creator & pricing
          takeoff.ts                   # Takeoff generation
          scope.ts                     # Scope of work generation
          rfi.ts                       # RFI log generation
          projectReport.ts             # Project intelligence report
          pricingScenarios.ts          # Pricing scenario templates
          flowTemplates.ts             # Flow template management
          pricingDatabases.ts          # Pricing database management
          bidTemplates.ts              # Bid template management
          serviceTemplates.ts          # Service template management
          estimator/
            analyse.ts                 # AI analysis pipeline
            generate.ts                # Estimate generation
            deliverable.ts             # Deliverable generation
            email.ts                   # Email delivery
            download.ts                # File download
        services/
          bidPricing.ts                # Bid pricing calculations
          bidEstimatePdf.ts            # Bid estimate PDF generator
          bidLetterPdf.ts              # Bid letter PDF generator
          bidScopePdf.ts               # Scope of work PDF generator
          bidHardwareExcel.ts          # Hardware schedule Excel
          bidTakeoffExcel.ts           # Bid takeoff Excel
          takeoffPdf.ts                # Takeoff PDF generator
          takeoffExcel.ts              # Takeoff Excel generator
          rfiPdf.ts                    # RFI log PDF generator
          rfiExcel.ts                  # RFI log Excel generator
          projectReportPdf.ts          # Project report PDF generator
          projectReportExcel.ts        # Project report Excel generator
          scopeExcel.ts                # Scope Excel generator
          scopeReferencePdf.ts         # Scope reference PDF
          pricingDatabase.ts           # Pricing DB service
          tierService.ts               # Tier & credit logic
          jobQueue.ts                  # Background job queue
          postProcessing.ts            # 7-layer post-processing pipeline
        data/
          domainKnowledge.ts           # Domain knowledge engine
        lib/
          auth.ts                      # Session management
          stripeService.ts             # Stripe service layer
          webhookHandlers.ts           # Stripe webhook handlers
          pdf-builder.ts               # PDF utility builder
          excel-builder.ts             # Excel utility builder
          pdf-badge.ts                 # PDF badge/label utilities
          file-store.ts                # In-memory file storage
        middlewares/
          authMiddleware.ts            # Authentication middleware
        types/
          (type definition files)
      build.mjs                        # esbuild configuration
      package.json

    estimator/
      src/
        App.tsx                        # Main app with route definitions
        pages/
          Home.tsx                     # Landing page + wizard
          Account.tsx                  # Account dashboard (5 tabs)
          Takeoff.tsx                  # Takeoff analysis tool
          ScopeOfWork.tsx              # Scope of work viewer
          RfiLog.tsx                   # RFI log viewer
          ProjectReport.tsx            # Project intelligence report
          BidCreator.tsx               # Bid package generator
          Pricing.tsx                  # Pricing/tier page
          Learn.tsx                    # Learning center
          CompanySetup.tsx             # Company setup wizard
          CustomParameters.tsx         # Custom parameters config
          PricingScenarios.tsx         # Pricing scenarios
          FlowTemplates.tsx            # Flow template management
          PricingDatabases.tsx         # Pricing database management
          BidTemplates.tsx             # Bid template management
          ServiceTemplates.tsx         # Service template management
          CompanyBranding.tsx          # Company branding
          Verification.tsx             # OTP verification
          Offers.tsx                   # Referrals & offers
          Team.tsx                     # Team management
          Meeting.tsx                  # Meeting scheduling
          ProjectDetail.tsx            # Project detail view
          ServicePage.tsx              # Generic service page
        components/
          (shared UI components)
      package.json
      vite.config.ts

  lib/
    db/
      src/
        schema/
          auth.ts                      # Main database schema
          conversations.ts             # Chat conversations schema
          messages.ts                  # Chat messages schema
        index.ts                       # DB connection & exports

  scripts/
    src/
      seed-products.ts                 # Stripe product seeding

  replit.md                            # Project documentation
  BIDALLY_AI_BLUEPRINT.md              # This document
```

---

## 26. VERSION HISTORY

### Version 2.0 (Current)
- 7-layer domain intelligence post-processing pipeline
- Cabinet code decoder (B36, W3042, T84, VB24, SB36, DB18)
- Zone classification (wet area, public, high-traffic)
- Complexity scoring engine (Simple/Medium/Complex/High_Custom)
- Per-item confidence scoring (High/Medium/Low/Flagged)
- 14 drawing notation decoders
- 11 millwork category labor database
- 8 regional labor rate markets with union/prevailing wage premiums
- AWI material standards (Custom/Premium/Economy/Mixed)
- Hardware estimation algorithm
- Sanity check engine
- Cross-batch deduplication (scoped by level + room)
- AI streaming fix (client.messages.stream() + finalMessage())
- Enhanced AI prompt: residential/commercial auto-detection, room-by-room checklists
- Batch size optimization (5 pages/chunk, 2MB max batch)

### Version 1.x (Foundation)
- 4-tier pricing system (Community, Fast Track, Elite, AI + Human)
- Stripe integration with webhooks
- Credit system with carry-over
- 7 AI-powered analysis tools
- PDF/Excel report generation (15+ formats)
- Company branding and customization
- Team management with RBAC (4 roles, 15 permissions)
- OTP verification (email/phone)
- Referral program with promo codes
- Learning Center with tutorials
- Meeting scheduling with dual-email notifications
- SEO/AEO/GEO optimization
- OIDC authentication with PKCE

---

*Document generated for Bidally AI (bidally.ai) by A2Z Millwork Design LLC*
*Confidential — Internal Use Only*
