import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEOHead } from "@/components/seo/SEOHead";
import { Card, CardContent } from "@/components/ui";
import {
  Code2, Copy, Check, ChevronDown, ChevronRight, Search,
  Shield, Zap, FileText, Upload, CreditCard, Users, Bell,
  BarChart3, Settings, Lock, Globe, ArrowRight,
  BookOpen, Terminal, Layers, Package, Database,
  ClipboardList, AlertTriangle, Brain, Hammer, FileSpreadsheet,
  Mail, Calendar, Tag, UserCheck
} from "lucide-react";
import { useState, useMemo } from "react";

type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";

interface Endpoint {
  method: HttpMethod;
  path: string;
  summary: string;
  auth: boolean;
  body?: string;
  response?: string;
  params?: string;
}

interface EndpointGroup {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  endpoints: Endpoint[];
}

const METHOD_COLORS: Record<HttpMethod, { bg: string; text: string; border: string }> = {
  GET: { bg: "bg-emerald-500/10", text: "text-emerald-400", border: "border-emerald-500/30" },
  POST: { bg: "bg-emerald-500/10", text: "text-emerald-400", border: "border-emerald-500/30" },
  PUT: { bg: "bg-amber-500/10", text: "text-amber-400", border: "border-amber-500/30" },
  DELETE: { bg: "bg-red-500/10", text: "text-red-400", border: "border-red-500/30" },
};

const API_GROUPS: EndpointGroup[] = [
  {
    id: "auth",
    title: "Authentication",
    description: "User authentication, session management, and OIDC login flow.",
    icon: <Lock className="w-5 h-5" />,
    color: "from-violet-500/20 to-purple-500/20",
    endpoints: [
      { method: "GET", path: "/api/auth/user", summary: "Get current authenticated user session and profile data", auth: true, response: '{ "id": "uuid", "email": "user@example.com", "tier": "fast_track", "firstName": "John" }' },
      { method: "GET", path: "/api/login", summary: "Initiate OIDC login flow — redirects to identity provider", auth: false },
      { method: "GET", path: "/api/callback", summary: "OIDC callback handler — exchanges authorization code for session", auth: false },
      { method: "GET", path: "/api/logout", summary: "Clear session cookie and log out from identity provider", auth: true },
      { method: "POST", path: "/api/mobile-auth/token-exchange", summary: "Exchange mobile authorization code for a server session token", auth: false, body: '{ "code": "auth_code_from_mobile" }' },
      { method: "POST", path: "/api/mobile-auth/logout", summary: "Mobile-specific logout — invalidates session token", auth: true },
    ],
  },
  {
    id: "analyse",
    title: "AI Analysis",
    description: "Upload architectural drawings for AI-powered millwork analysis with 7-layer domain intelligence.",
    icon: <Brain className="w-5 h-5" />,
    color: "from-emerald-500/20 to-emerald-500/20",
    endpoints: [
      { method: "POST", path: "/api/analyse", summary: "Start a new drawing analysis job — upload PDFs for AI extraction", auth: true, body: '{\n  "archFiles": [{ "name": "plans.pdf", "type": "application/pdf", "data": "<base64>" }],\n  "sampleFiles": [],\n  "projectInfo": {\n    "projectName": "Maple Creek Residence",\n    "projectType": "Single-Family Residential",\n    "location": "Austin, TX",\n    "levels": "2",\n    "squareFootage": "4500",\n    "awiGrade": "Custom"\n  }\n}', response: '{ "jobId": "uuid", "status": "queued" }' },
      { method: "GET", path: "/api/analyse/status/:jobId", summary: "Poll the status of an analysis job — returns progress and results when complete", auth: true, params: "jobId: string — the job ID returned from POST /api/analyse", response: '{ "status": "done", "progress": 100, "message": "Complete", "scope": { "levels": [...], "rfis": [...], "riskAnalysis": [...] } }' },
      { method: "POST", path: "/api/generate", summary: "Generate estimate deliverables (PDF + Excel) from scope data", auth: true, body: '{ "scopeData": { ... }, "projectInfo": { ... }, "params": { ... } }' },
      { method: "POST", path: "/api/generate-deliverable", summary: "Generate a specific deliverable by type (takeoff, scope, rfi, etc.)", auth: true, body: '{ "type": "takeoff|scope|rfi|project-report|estimation|risk-analysis", "scopeData": { ... } }' },
      { method: "POST", path: "/api/email", summary: "Send estimate package (PDF + Excel) via email to project contact", auth: true, body: '{ "to": "client@example.com", "projectName": "...", "scopeData": { ... } }' },
      { method: "GET", path: "/api/download/:id", summary: "Download a generated file by its storage ID", auth: true, params: "id: string — file storage ID" },
    ],
  },
  {
    id: "takeoff",
    title: "Takeoff",
    description: "AI-powered quantity extraction — generates detailed item lists from architectural drawings.",
    icon: <ClipboardList className="w-5 h-5" />,
    color: "from-teal-500/20 to-emerald-500/20",
    endpoints: [
      { method: "POST", path: "/api/takeoff", summary: "Start a takeoff generation job from analysis results", auth: true, body: '{ "scopeData": { ... }, "projectInfo": { ... } }' },
      { method: "GET", path: "/api/takeoff/status/:jobId", summary: "Poll takeoff job status and retrieve results", auth: true, params: "jobId: string" },
      { method: "POST", path: "/api/takeoff/download-pdf", summary: "Generate and download the takeoff as a formatted PDF", auth: true },
      { method: "POST", path: "/api/takeoff/download-excel", summary: "Generate and download the takeoff as an Excel workbook", auth: true },
      { method: "POST", path: "/api/takeoff/download-csv", summary: "Generate and download the takeoff as a CSV file", auth: true },
    ],
  },
  {
    id: "scope",
    title: "Scope of Work",
    description: "Structured scope breakdown organized by building level, room, and item.",
    icon: <Layers className="w-5 h-5" />,
    color: "from-emerald-500/20 to-emerald-500/20",
    endpoints: [
      { method: "POST", path: "/api/scope", summary: "Start scope of work generation from analysis results", auth: true },
      { method: "GET", path: "/api/scope/status/:jobId", summary: "Poll scope generation job status", auth: true, params: "jobId: string" },
      { method: "POST", path: "/api/scope/download-reference-pdf", summary: "Generate a scope reference PDF with full hierarchy", auth: true },
      { method: "POST", path: "/api/scope/download-excel", summary: "Generate a scope summary Excel workbook", auth: true },
      { method: "POST", path: "/api/scope/download-clarifications", summary: "Generate a clarification list PDF for items needing review", auth: true },
    ],
  },
  {
    id: "rfi",
    title: "RFI Log",
    description: "Automatically generated Requests for Information — identifies missing specs and ambiguities.",
    icon: <AlertTriangle className="w-5 h-5" />,
    color: "from-amber-500/20 to-yellow-500/20",
    endpoints: [
      { method: "POST", path: "/api/rfi", summary: "Start RFI log generation from analysis results", auth: true },
      { method: "GET", path: "/api/rfi/status/:jobId", summary: "Poll RFI generation job status", auth: true, params: "jobId: string" },
      { method: "POST", path: "/api/rfi/download-pdf", summary: "Generate and download the RFI log as a PDF", auth: true },
      { method: "POST", path: "/api/rfi/download-excel", summary: "Generate and download the RFI log as an Excel workbook", auth: true },
    ],
  },
  {
    id: "project-report",
    title: "Project Intelligence",
    description: "Executive summary reports with complexity ratings, coverage analysis, and strategic recommendations.",
    icon: <BarChart3 className="w-5 h-5" />,
    color: "from-rose-500/20 to-pink-500/20",
    endpoints: [
      { method: "POST", path: "/api/project-report", summary: "Start project intelligence report generation", auth: true },
      { method: "GET", path: "/api/project-report/status/:jobId", summary: "Poll project report generation status", auth: true, params: "jobId: string" },
      { method: "POST", path: "/api/project-report/download-pdf", summary: "Generate the project intelligence report as a PDF", auth: true },
      { method: "POST", path: "/api/project-report/download-excel", summary: "Generate the project intelligence summary as Excel", auth: true },
    ],
  },
  {
    id: "bid",
    title: "Bid Creator",
    description: "Complete bid package generation — bid letters, detailed estimates, hardware schedules, and pricing.",
    icon: <Hammer className="w-5 h-5" />,
    color: "from-orange-500/20 to-red-500/20",
    endpoints: [
      { method: "POST", path: "/api/bid", summary: "Start bid generation from uploaded drawings or text prompt", auth: true, body: '{ "projectInfo": { ... }, "files": [...], "prompt": "..." }' },
      { method: "POST", path: "/api/bid/analyse-prompt", summary: "Analyse a text prompt and extract scope for bid generation", auth: true, body: '{ "prompt": "Kitchen renovation with 24 LF uppers..." }' },
      { method: "GET", path: "/api/bid/status/:jobId", summary: "Poll bid generation job status and results", auth: true, params: "jobId: string" },
      { method: "POST", path: "/api/bid/calculate", summary: "Calculate bid pricing from scope data and parameters", auth: true, body: '{ "scopeData": { ... }, "params": { "shopRate": 55, "fieldRate": 65, "profitPct": 10, ... } }' },
      { method: "POST", path: "/api/bid/prepare-download", summary: "Prepare a bid document for download — returns a download token", auth: true, body: '{ "type": "bid-letter|estimate|scope|takeoff-excel|hardware-excel", "data": { ... } }' },
      { method: "GET", path: "/api/bid/download/:token", summary: "Download a prepared bid document using the download token", auth: true, params: "token: string — from prepare-download" },
      { method: "POST", path: "/api/bid/reset-defaults/send-otp", summary: "Send OTP to user email for confirming parameter reset", auth: true },
      { method: "POST", path: "/api/bid/reset-defaults/verify-otp", summary: "Verify OTP and reset all bid parameters to factory defaults", auth: true, body: '{ "code": "123456" }' },
    ],
  },
  {
    id: "pricing",
    title: "Pricing & Credits",
    description: "Tier management, credit balance, purchasing, and consumption tracking.",
    icon: <CreditCard className="w-5 h-5" />,
    color: "from-emerald-500/20 to-green-500/20",
    endpoints: [
      { method: "GET", path: "/api/pricing/tiers", summary: "List all available pricing tiers with features and limits", auth: false, response: '[{ "slug": "community", "name": "Community Queue", "price": 0, ... }]' },
      { method: "GET", path: "/api/pricing/credits", summary: "Get the current user's credit balance and active buckets", auth: true },
      { method: "POST", path: "/api/pricing/check-bid", summary: "Check if the user has available credits or free bids for analysis", auth: true, response: '{ "allowed": true, "source": "free_bid", "remaining": 2 }' },
      { method: "POST", path: "/api/pricing/consume-bid", summary: "Deduct 1 credit from the earliest-expiring bucket", auth: true },
      { method: "POST", path: "/api/pricing/purchase", summary: "Initiate a Stripe checkout session for credit/tier purchase", auth: true, body: '{ "tier": "fast_track", "billingCycle": "monthly", "credits": 60 }' },
      { method: "GET", path: "/api/pricing/wait-time/:tier", summary: "Get estimated queue wait time for a specific tier", auth: false, params: "tier: community|fast_track|elite|ai_human" },
      { method: "GET", path: "/api/pricing/transactions", summary: "List credit transaction history (purchases, consumptions, bonuses)", auth: true },
    ],
  },
  {
    id: "stripe",
    title: "Stripe Integration",
    description: "Subscription management, checkout, billing portal, and webhook handling.",
    icon: <CreditCard className="w-5 h-5" />,
    color: "from-purple-500/20 to-violet-500/20",
    endpoints: [
      { method: "GET", path: "/api/stripe/subscription", summary: "Get the current user's Stripe subscription status", auth: true },
      { method: "POST", path: "/api/stripe/checkout", summary: "Create a Stripe checkout session for payment", auth: true },
      { method: "POST", path: "/api/stripe/sync-subscription", summary: "Manually trigger subscription sync with Stripe", auth: true },
      { method: "POST", path: "/api/stripe/customer-portal", summary: "Get a URL to the Stripe customer billing portal", auth: true, response: '{ "url": "https://billing.stripe.com/session/..." }' },
      { method: "GET", path: "/api/stripe/products", summary: "List available Stripe products", auth: false },
      { method: "GET", path: "/api/stripe/products-with-prices", summary: "List products with price details for display", auth: false },
      { method: "POST", path: "/api/stripe/webhook", summary: "Stripe webhook receiver — handles checkout.session.completed, invoice.paid, etc.", auth: false },
    ],
  },
  {
    id: "teams",
    title: "Team Management",
    description: "Create teams, invite members, assign roles, and manage granular permissions.",
    icon: <Users className="w-5 h-5" />,
    color: "from-emerald-500/20 to-teal-500/20",
    endpoints: [
      { method: "GET", path: "/api/teams", summary: "List all teams the authenticated user belongs to", auth: true },
      { method: "POST", path: "/api/teams", summary: "Create a new team", auth: true, body: '{ "name": "My Estimation Team", "description": "..." }' },
      { method: "GET", path: "/api/teams/roles", summary: "List available team roles and their default permissions", auth: true },
      { method: "GET", path: "/api/teams/:teamId", summary: "Get detailed information about a specific team", auth: true },
      { method: "PUT", path: "/api/teams/:teamId", summary: "Update team settings (name, description, max members)", auth: true },
      { method: "DELETE", path: "/api/teams/:teamId", summary: "Delete a team permanently (owner only)", auth: true },
      { method: "GET", path: "/api/teams/:teamId/members", summary: "List all members of a team with their roles", auth: true },
      { method: "PUT", path: "/api/teams/:teamId/members/:memberId/role", summary: "Change a team member's role", auth: true, body: '{ "role": "admin|estimator|viewer" }' },
      { method: "PUT", path: "/api/teams/:teamId/members/:memberId/permissions", summary: "Set custom permission overrides for a member", auth: true },
      { method: "DELETE", path: "/api/teams/:teamId/members/:memberId", summary: "Remove a member from the team", auth: true },
      { method: "GET", path: "/api/teams/:teamId/invitations", summary: "List pending team invitations", auth: true },
      { method: "POST", path: "/api/teams/:teamId/invitations", summary: "Invite a user to the team by email", auth: true, body: '{ "email": "colleague@company.com", "role": "estimator" }' },
      { method: "POST", path: "/api/teams/invitations/:token/accept", summary: "Accept a team invitation using the invitation token", auth: true },
      { method: "POST", path: "/api/teams/invitations/:token/decline", summary: "Decline a team invitation", auth: true },
      { method: "DELETE", path: "/api/teams/:teamId/invitations/:invitationId", summary: "Cancel a pending invitation", auth: true },
    ],
  },
  {
    id: "account",
    title: "Account & Profile",
    description: "Dashboard data, usage statistics, session management, and profile updates.",
    icon: <Settings className="w-5 h-5" />,
    color: "from-slate-500/20 to-gray-500/20",
    endpoints: [
      { method: "GET", path: "/api/account/dashboard", summary: "Get account dashboard summary — plan, credits, recent activity", auth: true },
      { method: "GET", path: "/api/account/transactions", summary: "List billing transaction history", auth: true },
      { method: "GET", path: "/api/account/usage-stats", summary: "Get usage statistics — bids, credits, monthly trends", auth: true },
      { method: "GET", path: "/api/account/active-sessions", summary: "List all active login sessions for the current user", auth: true },
      { method: "DELETE", path: "/api/account/sessions/:handle", summary: "Terminate a specific login session", auth: true },
      { method: "PUT", path: "/api/account/profile", summary: "Update user profile (first name, last name)", auth: true, body: '{ "firstName": "Jane", "lastName": "Smith" }' },
    ],
  },
  {
    id: "projects",
    title: "Projects",
    description: "Saved project listing and detail retrieval.",
    icon: <Package className="w-5 h-5" />,
    color: "from-emerald-500/20 to-emerald-500/20",
    endpoints: [
      { method: "GET", path: "/api/projects", summary: "List all projects for the authenticated user", auth: true, response: '[{ "id": 1, "projectName": "...", "status": "completed", "totalItems": 47, "priceLow": 10000 }]' },
      { method: "GET", path: "/api/projects/:id", summary: "Get full project details including scope data and parameters", auth: true, params: "id: integer — project ID" },
    ],
  },
  {
    id: "company",
    title: "Company Profile",
    description: "Company information, labor rates, branding, and website scraping.",
    icon: <Globe className="w-5 h-5" />,
    color: "from-lime-500/20 to-green-500/20",
    endpoints: [
      { method: "GET", path: "/api/company-profile", summary: "Get the user's company profile with rates and specialties", auth: true },
      { method: "PUT", path: "/api/company-profile", summary: "Update company profile — name, rates, markups, specialties", auth: true },
      { method: "GET", path: "/api/company-profile/branding", summary: "Get company branding settings (logo, colors, tagline)", auth: true },
      { method: "PUT", path: "/api/company-profile/branding", summary: "Update company branding — logo, colors, and document styling", auth: true },
      { method: "POST", path: "/api/company-profile/fetch-website", summary: "Scrape a URL to auto-populate company profile data", auth: true, body: '{ "url": "https://mycompany.com" }' },
    ],
  },
  {
    id: "verification",
    title: "Verification",
    description: "Email and phone OTP verification for account security.",
    icon: <UserCheck className="w-5 h-5" />,
    color: "from-teal-500/20 to-emerald-500/20",
    endpoints: [
      { method: "GET", path: "/api/verify/status", summary: "Get current verification status for email and phone", auth: true },
      { method: "POST", path: "/api/verify/send", summary: "Send a 6-digit verification code to email or phone", auth: true, body: '{ "type": "email|phone", "target": "user@example.com" }' },
      { method: "POST", path: "/api/verify/check", summary: "Check a verification code — marks as verified if correct", auth: true, body: '{ "type": "email", "target": "user@example.com", "code": "123456" }' },
      { method: "POST", path: "/api/verify/update-phone", summary: "Update the user's phone number", auth: true, body: '{ "phone": "+1-555-123-4567" }' },
    ],
  },
  {
    id: "templates",
    title: "Templates & Databases",
    description: "CRUD operations for pricing scenarios, flow templates, pricing databases, bid templates, and service templates.",
    icon: <Database className="w-5 h-5" />,
    color: "from-fuchsia-500/20 to-pink-500/20",
    endpoints: [
      { method: "GET", path: "/api/scenarios", summary: "List all pricing scenarios for the user", auth: true },
      { method: "POST", path: "/api/scenarios", summary: "Create a new pricing scenario", auth: true },
      { method: "PUT", path: "/api/scenarios/:id", summary: "Update a pricing scenario", auth: true },
      { method: "DELETE", path: "/api/scenarios/:id", summary: "Delete a pricing scenario", auth: true },
      { method: "GET", path: "/api/flows", summary: "List all flow templates", auth: true },
      { method: "POST", path: "/api/flows", summary: "Create a new flow template", auth: true },
      { method: "PUT", path: "/api/flows/:id", summary: "Update a flow template", auth: true },
      { method: "DELETE", path: "/api/flows/:id", summary: "Delete a flow template", auth: true },
      { method: "GET", path: "/api/pricing-db", summary: "List all pricing database entries", auth: true },
      { method: "POST", path: "/api/pricing-db", summary: "Create a pricing database entry", auth: true },
      { method: "POST", path: "/api/pricing-db/upload", summary: "Upload a CSV/Excel file to populate the pricing database", auth: true },
      { method: "GET", path: "/api/bid-templates", summary: "List all bid templates", auth: true },
      { method: "POST", path: "/api/bid-templates", summary: "Create a bid template", auth: true },
      { method: "POST", path: "/api/bid-templates/:id/duplicate", summary: "Duplicate an existing bid template", auth: true },
      { method: "GET", path: "/api/bid-templates/themes", summary: "List available bid template themes", auth: true },
      { method: "GET", path: "/api/service-templates", summary: "List all service templates", auth: true },
      { method: "POST", path: "/api/service-templates", summary: "Create a service template", auth: true },
      { method: "GET", path: "/api/service-templates/service-types", summary: "List available service types for templates", auth: true },
    ],
  },
  {
    id: "custom-params",
    title: "Custom Parameters",
    description: "User-defined estimation parameters for custom project fields.",
    icon: <Settings className="w-5 h-5" />,
    color: "from-stone-500/20 to-neutral-500/20",
    endpoints: [
      { method: "GET", path: "/api/custom-parameters", summary: "List all custom estimation parameters", auth: true },
      { method: "POST", path: "/api/custom-parameters", summary: "Create a new custom parameter", auth: true, body: '{ "parameterName": "Floor Type", "dataType": "select", "options": ["Hardwood", "Tile", "Carpet"] }' },
      { method: "PUT", path: "/api/custom-parameters/:id", summary: "Update a custom parameter", auth: true },
      { method: "DELETE", path: "/api/custom-parameters/:id", summary: "Delete a custom parameter", auth: true },
    ],
  },
  {
    id: "referrals",
    title: "Referrals & Offers",
    description: "Referral code management, promo code redemption, and special offers.",
    icon: <Tag className="w-5 h-5" />,
    color: "from-yellow-500/20 to-amber-500/20",
    endpoints: [
      { method: "GET", path: "/api/referrals/my-code", summary: "Get or generate the user's unique referral code (BID-XXXXXXXX)", auth: true },
      { method: "POST", path: "/api/referrals/redeem", summary: "Redeem a referral code — awards credits to both parties", auth: true, body: '{ "code": "BID-A1B2C3D4" }' },
      { method: "GET", path: "/api/referrals/offers", summary: "List all active promotional offers", auth: true },
      { method: "POST", path: "/api/referrals/redeem-offer", summary: "Redeem a promotional code for bonus credits", auth: true, body: '{ "code": "WELCOME5" }' },
    ],
  },
  {
    id: "meetings",
    title: "Meetings",
    description: "Schedule consultation calls with the A2Z team.",
    icon: <Calendar className="w-5 h-5" />,
    color: "from-emerald-500/20 to-emerald-500/20",
    endpoints: [
      { method: "POST", path: "/api/meetings/schedule", summary: "Schedule a meeting — sends confirmation email to user and notification to A2Z team", auth: true, body: '{ "type": "video|phone|consultation", "firstName": "John", "email": "john@example.com", "topic": "Platform Demo", "preferredDate": "2026-04-15", "preferredTime": "10:00 AM" }' },
    ],
  },
  {
    id: "health",
    title: "Health Check",
    description: "System health and status monitoring.",
    icon: <Zap className="w-5 h-5" />,
    color: "from-green-500/20 to-emerald-500/20",
    endpoints: [
      { method: "GET", path: "/api/healthz", summary: "System health check — returns 200 if the server is running", auth: false, response: '{ "status": "ok" }' },
    ],
  },
];

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };
  return (
    <button onClick={handleCopy} className="p-1 rounded hover:bg-white/10 transition-colors" aria-label={copied ? "Copied" : "Copy to clipboard"}>
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
    </button>
  );
}

function CodeBlock({ code, label }: { code: string; label: string }) {
  return (
    <div className="mt-2 rounded-lg overflow-hidden border border-white/5">
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#0a200a] border-b border-white/5">
        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">{label}</span>
        <CopyButton text={code} />
      </div>
      <pre className="p-3 bg-[#071807] text-[11px] font-mono text-slate-300 overflow-x-auto leading-relaxed whitespace-pre-wrap">{code}</pre>
    </div>
  );
}

function MethodBadge({ method }: { method: HttpMethod }) {
  const style = METHOD_COLORS[method];
  return (
    <span className={`inline-flex items-center justify-center w-16 px-2 py-0.5 rounded text-[11px] font-bold font-mono tracking-wide ${style.bg} ${style.text} border ${style.border}`}>
      {method}
    </span>
  );
}

function EndpointRow({ ep, index }: { ep: Endpoint; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const hasDetails = ep.body || ep.response || ep.params;
  const panelId = `ep-panel-${index}`;
  const btnId = `ep-btn-${index}`;

  const content = (
    <>
      <MethodBadge method={ep.method} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <code className="text-sm font-mono text-white/90 break-all">{ep.path}</code>
          {ep.auth && <Lock className="w-3 h-3 text-amber-400/70 shrink-0" aria-label="Requires authentication" />}
        </div>
        <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{ep.summary}</p>
      </div>
      {hasDetails && (
        <ChevronDown className={`w-4 h-4 text-slate-500 shrink-0 mt-1 transition-transform ${expanded ? "rotate-180" : ""}`} />
      )}
    </>
  );

  return (
    <div className="border-b border-white/5 last:border-0">
      {hasDetails ? (
        <button
          id={btnId}
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => setExpanded(!expanded)}
          className="w-full flex items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.02] cursor-pointer"
        >
          {content}
        </button>
      ) : (
        <div className="flex items-start gap-3 px-4 py-3">{content}</div>
      )}
      {expanded && hasDetails && (
        <div id={panelId} role="region" aria-labelledby={btnId} className="px-4 pb-4 pl-[88px] space-y-2 animate-fade-up">
          {ep.params && (
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">Parameters</span>
              <p className="text-xs text-slate-300 font-mono mt-1 bg-white/[0.03] rounded px-3 py-2">{ep.params}</p>
            </div>
          )}
          {ep.body && <CodeBlock code={ep.body} label="Request Body" />}
          {ep.response && <CodeBlock code={ep.response} label="Response" />}
        </div>
      )}
    </div>
  );
}

function EndpointGroupSection({ group }: { group: EndpointGroup }) {
  const [collapsed, setCollapsed] = useState(false);
  const methodCounts = useMemo(() => {
    const counts: Partial<Record<HttpMethod, number>> = {};
    group.endpoints.forEach(ep => { counts[ep.method] = (counts[ep.method] || 0) + 1; });
    return counts;
  }, [group.endpoints]);

  return (
    <section id={group.id} className="scroll-mt-24">
      <Card className="bg-[#0a200a]/80 border-white/5 backdrop-blur-sm overflow-hidden">
        <button onClick={() => setCollapsed(!collapsed)} className="w-full" aria-expanded={!collapsed} aria-controls={`group-panel-${group.id}`}>
          <div className={`px-5 py-4 bg-gradient-to-r ${group.color} border-b border-white/5 flex items-center gap-3`}>
            <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-white shrink-0">
              {group.icon}
            </div>
            <div className="flex-1 text-left">
              <h2 className="text-base font-bold text-white font-serif">{group.title}</h2>
              <p className="text-xs text-slate-400 mt-0.5">{group.description}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {Object.entries(methodCounts).map(([method, count]) => (
                <span key={method} className={`text-[10px] font-mono ${METHOD_COLORS[method as HttpMethod].text}`}>
                  {count} {method}
                </span>
              ))}
              <ChevronRight className={`w-4 h-4 text-slate-500 transition-transform ${collapsed ? "" : "rotate-90"}`} />
            </div>
          </div>
        </button>
        {!collapsed && (
          <CardContent id={`group-panel-${group.id}`} className="p-0">
            {group.endpoints.map((ep, i) => (
              <EndpointRow key={i} ep={ep} index={i} />
            ))}
          </CardContent>
        )}
      </Card>
    </section>
  );
}

export default function ApiDocs() {
  const [search, setSearch] = useState("");
  const [filterMethod, setFilterMethod] = useState<HttpMethod | "ALL">("ALL");

  const filteredGroups = useMemo(() => {
    if (!search && filterMethod === "ALL") return API_GROUPS;
    const q = search.toLowerCase();
    return API_GROUPS.map(group => {
      const filtered = group.endpoints.filter(ep => {
        const matchesMethod = filterMethod === "ALL" || ep.method === filterMethod;
        const matchesSearch = !q || ep.path.toLowerCase().includes(q) || ep.summary.toLowerCase().includes(q) || group.title.toLowerCase().includes(q);
        return matchesMethod && matchesSearch;
      });
      return { ...group, endpoints: filtered };
    }).filter(g => g.endpoints.length > 0);
  }, [search, filterMethod]);

  const totalEndpoints = API_GROUPS.reduce((sum, g) => sum + g.endpoints.length, 0);

  return (
    <>
      <SEOHead
        title="API Reference — Bidally AI"
        description="Complete API documentation for Bidally AI. Explore all endpoints for AI analysis, takeoff, scope, RFI, bid creation, team management, and more."
        canonical="/api-docs"
      />
      <div className="min-h-screen flex flex-col bg-[#051205]">
        <Header />

        <main className="flex-1">
          {/* Hero */}
          <section className="relative overflow-hidden border-b border-white/5">
            <div className="absolute inset-0 bg-gradient-to-b from-emerald-900/20 via-transparent to-transparent" />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-emerald-500/5 blur-[120px] rounded-full" />
            <div className="relative max-w-6xl mx-auto px-6 pt-20 pb-14">
              <div className="flex items-center gap-2 mb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono uppercase tracking-wider">
                  <Terminal className="w-3.5 h-3.5" /> API Reference
                </span>
                <span className="text-xs text-slate-500 font-mono">v2.0</span>
              </div>
              <h1 className="text-4xl md:text-5xl font-bold text-white font-serif leading-tight">
                Bidally AI <span className="text-emerald-400">API</span>
              </h1>
              <p className="text-lg text-slate-400 mt-4 max-w-2xl leading-relaxed">
                Complete reference for all {totalEndpoints} endpoints. Build integrations, automate estimating workflows, and connect Bidally AI to your existing tools.
              </p>

              {/* Stats */}
              <div className="flex flex-wrap gap-6 mt-8">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-sm text-slate-300">{API_GROUPS.length} Service Groups</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-sm text-slate-300">{totalEndpoints} Endpoints</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-amber-400" />
                  <span className="text-sm text-slate-300">Session-Based Auth</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-purple-400" />
                  <span className="text-sm text-slate-300">JSON Responses</span>
                </div>
              </div>
            </div>
          </section>

          <div className="max-w-6xl mx-auto px-6 py-10 flex gap-8">
            {/* Sidebar Navigation */}
            <aside className="hidden lg:block w-56 shrink-0">
              <div className="sticky top-24 space-y-1">
                <p className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-3 px-2">Services</p>
                {API_GROUPS.map(group => (
                  <a
                    key={group.id}
                    href={`#${group.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById(group.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    className="flex items-center gap-2 px-2 py-1.5 rounded-md text-sm text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                  >
                    <span className="w-4 h-4 shrink-0 opacity-60">{group.icon}</span>
                    <span className="truncate">{group.title}</span>
                    <span className="ml-auto text-[10px] font-mono text-slate-600">{group.endpoints.length}</span>
                  </a>
                ))}
              </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 min-w-0 space-y-6">
              {/* Authentication Info */}
              <Card className="bg-[#0a200a]/80 border-white/5 backdrop-blur-sm">
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                      <Shield className="w-5 h-5 text-amber-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">Authentication</h3>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        Most endpoints require authentication. Include your session cookie (<code className="text-emerald-400 bg-emerald-400/10 px-1 rounded text-[11px]">sid</code>) or pass an <code className="text-emerald-400 bg-emerald-400/10 px-1 rounded text-[11px]">Authorization: Bearer &lt;sid&gt;</code> header. Endpoints marked with <Lock className="w-3 h-3 text-amber-400 inline" /> require authentication.
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 ml-12">
                    <CodeBlock code='curl -H "Authorization: Bearer YOUR_SESSION_ID" \\\n  https://bidally.ai/api/auth/user' label="Example Request" />
                  </div>
                </CardContent>
              </Card>

              {/* Search & Filter */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <label htmlFor="endpoint-search" className="sr-only">Search endpoints</label>
                  <input
                    id="endpoint-search"
                    type="text"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search endpoints..."
                    className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-colors"
                  />
                </div>
                <div className="flex gap-1.5">
                  {(["ALL", "GET", "POST", "PUT", "DELETE"] as const).map(m => (
                    <button
                      key={m}
                      onClick={() => setFilterMethod(m)}
                      className={`px-3 py-2 rounded-lg text-xs font-mono font-bold transition-colors border ${
                        filterMethod === m
                          ? m === "ALL"
                            ? "bg-white/10 border-white/20 text-white"
                            : `${METHOD_COLORS[m as HttpMethod].bg} ${METHOD_COLORS[m as HttpMethod].border} ${METHOD_COLORS[m as HttpMethod].text}`
                          : "bg-transparent border-white/5 text-slate-500 hover:border-white/10 hover:text-slate-300"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Endpoint Groups */}
              {filteredGroups.length > 0 ? (
                filteredGroups.map(group => (
                  <EndpointGroupSection key={group.id} group={group} />
                ))
              ) : (
                <div className="text-center py-16">
                  <Search className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                  <p className="text-slate-400 text-sm">No endpoints match your search.</p>
                  <button onClick={() => { setSearch(""); setFilterMethod("ALL"); }} className="text-emerald-400 text-sm mt-2 hover:underline">
                    Clear filters
                  </button>
                </div>
              )}

              {/* Base URL Note */}
              <Card className="bg-[#0a200a]/60 border-white/5">
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <BookOpen className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-bold text-white">Base URL & Response Format</h3>
                      <ul className="text-xs text-slate-400 mt-2 space-y-1.5 leading-relaxed">
                        <li>All endpoints are relative to your Bidally AI domain (e.g., <code className="text-emerald-400 bg-emerald-400/10 px-1 rounded">https://bidally.ai</code>)</li>
                        <li>All request and response bodies use <code className="text-emerald-400 bg-emerald-400/10 px-1 rounded">application/json</code> unless otherwise noted</li>
                        <li>File uploads use <code className="text-emerald-400 bg-emerald-400/10 px-1 rounded">multipart/form-data</code> where applicable</li>
                        <li>Error responses follow the format: <code className="text-emerald-400 bg-emerald-400/10 px-1 rounded">{`{ "error": "description" }`}</code></li>
                        <li>Pagination uses <code className="text-emerald-400 bg-emerald-400/10 px-1 rounded">?limit=N&offset=N</code> query parameters where supported</li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}
