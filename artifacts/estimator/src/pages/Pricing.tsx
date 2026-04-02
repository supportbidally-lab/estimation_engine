import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { Header } from "@/components/layout/Header";
import { SEOHead } from "@/components/seo/SEOHead";
import { Button, Card, CardContent } from "@/components/ui";
import { Disclaimer } from "@/components/ui/Disclaimer";
import {
  Check, X, Minus, Loader2, Sparkles, Clock, Zap, Crown, Users,
  CreditCard, ArrowRight, Shield, FileText, Mail, Headphones,
  BarChart3, Download, RefreshCw, HelpCircle, ChevronDown,
  Layers, Palette, Globe, Upload, UserCheck, Calendar, Phone,
} from "lucide-react";

interface TierDef {
  slug: string;
  name: string;
  tagline: string;
  perBidPrice: number | null;
  monthlyPrice: number | null;
  monthlyCredits: number | null;
  annualPrice: number | null;
  annualCredits: number | null;
  freeBidsPerWeek: number;
  estimatedTurnaround: string;
  features: string[];
}

interface WaitTime {
  estimatedMinutes: number;
  queueDepth: number;
  displayText: string;
}

interface CreditsInfo {
  tier: string;
  credits: number;
  freeBidsRemaining: number;
  subscription: { type: string; billingCycle: string; periodEnd: string | null; carryOver: boolean } | null;
  authenticated: boolean;
}

const tierIcons: Record<string, React.ReactNode> = {
  community: <Users className="w-5 h-5" />,
  fast_track: <Zap className="w-5 h-5" />,
  elite: <Crown className="w-5 h-5" />,
  ai_human: <UserCheck className="w-5 h-5" />,
};

const tierAccent: Record<string, { ring: string; badge: string; bg: string; cta: string; glow: string; icon: string; headerBg: string }> = {
  community: {
    ring: "",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    bg: "bg-white",
    cta: "outline",
    glow: "",
    icon: "text-emerald-600 bg-emerald-50 border-emerald-200",
    headerBg: "bg-gradient-to-br from-emerald-50 to-white",
  },
  fast_track: {
    ring: "ring-2 ring-secondary/30 shadow-xl shadow-secondary/10",
    badge: "bg-secondary/10 text-secondary border-secondary/20",
    bg: "bg-white",
    cta: "secondary",
    glow: "before:absolute before:inset-0 before:rounded-2xl before:bg-gradient-to-b before:from-secondary/5 before:to-transparent before:pointer-events-none",
    icon: "text-secondary bg-amber-50 border-amber-200",
    headerBg: "bg-gradient-to-br from-amber-50/80 to-white",
  },
  elite: {
    ring: "ring-2 ring-primary/20 shadow-xl shadow-primary/5",
    badge: "bg-primary/10 text-primary border-primary/20",
    bg: "bg-white",
    cta: "default",
    glow: "",
    icon: "text-primary bg-indigo-50 border-indigo-200",
    headerBg: "bg-gradient-to-br from-indigo-50/60 to-white",
  },
  ai_human: {
    ring: "ring-2 ring-[#C9A84C]/40 shadow-xl shadow-[#C9A84C]/10",
    badge: "bg-[#C9A84C]/10 text-[#C9A84C] border-[#C9A84C]/20",
    bg: "bg-gradient-to-b from-[#0D2B45]/[0.02] to-white",
    cta: "secondary",
    glow: "before:absolute before:inset-0 before:rounded-2xl before:bg-gradient-to-b before:from-[#C9A84C]/5 before:to-transparent before:pointer-events-none",
    icon: "text-[#C9A84C] bg-amber-50 border-[#C9A84C]/30",
    headerBg: "bg-gradient-to-br from-[#0D2B45]/[0.06] via-amber-50/40 to-white",
  },
};

interface ComparisonRow {
  label: string;
  icon: React.ReactNode;
  community: string | boolean;
  fast_track: string | boolean;
  elite: string | boolean;
  ai_human: string | boolean;
  tooltip?: string;
}

interface ComparisonSection {
  title: string;
  rows: ComparisonRow[];
}

const comparisonSections: ComparisonSection[] = [
  {
    title: "Pricing & Volume",
    rows: [
      { label: "Per-Estimate Price", icon: <CreditCard className="w-4 h-4" />, community: "Free (3/wk)", fast_track: "$9.99", elite: "$17.99", ai_human: "Included" },
      { label: "Monthly Plan", icon: <RefreshCw className="w-4 h-4" />, community: false, fast_track: "$499/mo · 60 bids", elite: "$999/mo · 120 bids", ai_human: "$3,500/mo · Unlimited" },
      { label: "Annual Plan (Save 17%)", icon: <RefreshCw className="w-4 h-4" />, community: false, fast_track: "$4,990/yr · 720 bids", elite: "$9,990/yr · 1,440 bids", ai_human: "$35,000/yr" },
      { label: "Cost Per Bid (Monthly)", icon: <BarChart3 className="w-4 h-4" />, community: "$0.00", fast_track: "$8.32/bid", elite: "$8.33/bid", ai_human: "Flat rate", tooltip: "Subscription plan price divided by included bids" },
      { label: "Additional Credit Packs", icon: <CreditCard className="w-4 h-4" />, community: false, fast_track: true, elite: true, ai_human: "N/A — unlimited" },
      { label: "Credits Carry Over (Annual)", icon: <RefreshCw className="w-4 h-4" />, community: false, fast_track: true, elite: true, ai_human: "N/A — unlimited", tooltip: "Unused monthly credits roll over with annual plans — never lose what you paid for" },
    ],
  },
  {
    title: "Speed & Processing",
    rows: [
      { label: "Processing Queue", icon: <BarChart3 className="w-4 h-4" />, community: "Shared Queue", fast_track: "Priority Lane", elite: "VIP — Top of Queue", ai_human: "Managed by Estimator" },
      { label: "Estimated Turnaround", icon: <Clock className="w-4 h-4" />, community: "3-5 hours", fast_track: "15-45 minutes", elite: "15-30 min guaranteed", ai_human: "Coordinated delivery" },
      { label: "Multi-Project Batch Upload", icon: <Upload className="w-4 h-4" />, community: false, fast_track: false, elite: true, ai_human: true, tooltip: "Upload multiple plan sets at once — processed in parallel" },
    ],
  },
  {
    title: "AI Analysis & Reports",
    rows: [
      { label: "AI-Powered Takeoff", icon: <FileText className="w-4 h-4" />, community: true, fast_track: true, elite: true, ai_human: true },
      { label: "Scope of Work Extraction", icon: <FileText className="w-4 h-4" />, community: "Summary only", fast_track: "Full detailed scope", elite: "Full detailed scope", ai_human: "Full + human-refined" },
      { label: "Online Bid Creator", icon: <FileText className="w-4 h-4" />, community: true, fast_track: true, elite: true, ai_human: true },
      { label: "RFI Log Generation", icon: <FileText className="w-4 h-4" />, community: false, fast_track: true, elite: true, ai_human: true },
      { label: "Risk Analysis", icon: <Shield className="w-4 h-4" />, community: false, fast_track: true, elite: true, ai_human: true },
      { label: "Project Intelligence Report", icon: <FileText className="w-4 h-4" />, community: false, fast_track: true, elite: true, ai_human: true },
      { label: "Human Estimator Review", icon: <UserCheck className="w-4 h-4" />, community: false, fast_track: false, elite: false, ai_human: "Every bid reviewed", tooltip: "A real human estimator reviews and refines every estimate before delivery" },
    ],
  },
  {
    title: "Downloads & Delivery",
    rows: [
      { label: "PDF Downloads", icon: <Download className="w-4 h-4" />, community: "Basic format", fast_track: "Professional format", elite: "Premium format", ai_human: "Premium format" },
      { label: "Excel / CSV Downloads", icon: <Download className="w-4 h-4" />, community: false, fast_track: true, elite: true, ai_human: true },
      { label: "Email Delivery of Reports", icon: <Mail className="w-4 h-4" />, community: false, fast_track: true, elite: true, ai_human: true },
      { label: "Bidally AI Branding on PDFs", icon: <Sparkles className="w-4 h-4" />, community: "Included", fast_track: "Removed", elite: "Removed", ai_human: "Removed" },
      { label: "Premium PDF Formatting", icon: <Palette className="w-4 h-4" />, community: false, fast_track: false, elite: true, ai_human: true, tooltip: "Enhanced typography, custom layouts, and polished presentation" },
      { label: "Custom Company Branding", icon: <Palette className="w-4 h-4" />, community: false, fast_track: false, elite: true, ai_human: true, tooltip: "Your logo, colors, and contact info on every report" },
    ],
  },
  {
    title: "Account & Support",
    rows: [
      { label: "Project History", icon: <Layers className="w-4 h-4" />, community: "Last 5 projects", fast_track: "Unlimited", elite: "Unlimited", ai_human: "Unlimited" },
      { label: "API Access", icon: <Globe className="w-4 h-4" />, community: false, fast_track: false, elite: true, ai_human: true, tooltip: "Programmatic access to submit plans and retrieve estimates via REST API" },
      { label: "Email Support", icon: <Mail className="w-4 h-4" />, community: "Community forum", fast_track: "Priority email", elite: "Priority email", ai_human: "Direct to estimator" },
      { label: "Phone Support", icon: <Headphones className="w-4 h-4" />, community: false, fast_track: false, elite: true, ai_human: true },
      { label: "Dedicated Account Manager", icon: <Headphones className="w-4 h-4" />, community: false, fast_track: false, elite: true, ai_human: true },
      { label: "Pre-Project Consultation", icon: <Calendar className="w-4 h-4" />, community: false, fast_track: false, elite: false, ai_human: true, tooltip: "A meeting with your estimator before every project to understand margins, wastage, and parameters" },
      { label: "Custom Margin & Wastage Analysis", icon: <BarChart3 className="w-4 h-4" />, community: false, fast_track: false, elite: false, ai_human: true, tooltip: "Your estimator analyzes your specific margins and wastage factors for accurate pricing" },
      { label: "Unlimited Revisions", icon: <RefreshCw className="w-4 h-4" />, community: false, fast_track: false, elite: false, ai_human: true, tooltip: "Unlimited revisions per project until you're satisfied" },
    ],
  },
];

const faqs = [
  {
    q: "What do I get with the free Community Queue?",
    a: "Community Queue gives you 3 estimates per week with AI-powered takeoff, scope summary, and a basic PDF report. It's a great way to try the platform. For full reports including RFI logs, risk analysis, Excel downloads, and faster turnaround, upgrade to Fast Track or Elite Club.",
  },
  {
    q: "What's the difference between Fast Track and Elite Club?",
    a: "Fast Track gives you priority processing (15-45 min), full report suite with Excel/CSV, RFI generation, risk analysis, and project intelligence reports. Elite Club adds guaranteed 15-30 minute turnaround, premium PDF formatting, your company branding on reports, multi-project batch uploads, API access, and a dedicated account manager.",
  },
  {
    q: "What is the AI + Human Estimator plan?",
    a: "The AI + Human Estimator plan ($3,500/mo) pairs our AI engine with a dedicated human estimator from A2Z Millwork. Before starting any project, your estimator holds a consultation meeting to understand your margins, wastage factors, and specific parameters. Every bid is refined and reviewed by your estimator before delivery — giving you bid-ready estimates you can submit with confidence. You also get all Elite Club features included.",
  },
  {
    q: "How does the consultation meeting work with the AI + Human plan?",
    a: "When you onboard, your assigned estimator schedules an initial meeting to understand your business: your typical margins, wastage rates, material preferences, regional labor rates, and bidding style. Before each new project, they review the scope with you to fine-tune parameters. This ensures every estimate reflects your actual costs and competitive strategy.",
  },
  {
    q: "Can I switch tiers at any time?",
    a: "Absolutely. You can upgrade or downgrade at any point. When you upgrade, you immediately unlock the full feature set of that tier. Any existing credits remain valid and usable.",
  },
  {
    q: "What happens to unused credits?",
    a: "On monthly plans, unused credits expire at the end of the billing period. On annual plans, unused credits carry over month-to-month and only expire at your annual renewal — you never lose what you paid for. The AI + Human Estimator plan has no credit limits.",
  },
  {
    q: "Can I buy a single estimate without a subscription?",
    a: "Yes! Both Fast Track ($9.99) and Elite Club ($17.99) offer pay-per-bid options with no commitment. You get all the features of that tier for that single estimate. Subscriptions offer better value if you process multiple estimates per month. The AI + Human Estimator plan is subscription-only.",
  },
  {
    q: "Is there a refund policy?",
    a: "If the AI analysis fails to produce usable results due to a system error, the credit is automatically refunded to your account. For subscription billing inquiries, contact our support team.",
  },
];

export default function Pricing() {
  const { isAuthenticated, login } = useAuth();
  const [tiers, setTiers] = useState<TierDef[]>([]);
  const [waitTimes, setWaitTimes] = useState<Record<string, WaitTime>>({});
  const [credits, setCredits] = useState<CreditsInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [billingMode, setBillingMode] = useState<"single" | "monthly" | "annual">("monthly");
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
  const [checkoutMessage, setCheckoutMessage] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const comparisonRef = useRef<HTMLDivElement>(null);

  const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("checkout") === "success") {
      setCheckoutMessage("Payment successful! Your credits have been added.");
      window.history.replaceState({}, "", window.location.pathname);
    } else if (params.get("checkout") === "cancel") {
      setCheckoutMessage("Checkout was cancelled.");
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  useEffect(() => {
    Promise.all([
      fetch(`${baseUrl}/api/pricing/tiers`).then(r => r.json()),
      fetch(`${baseUrl}/api/pricing/credits`, { credentials: "include" }).then(r => r.json()),
    ])
      .then(([tierData, creditsData]) => {
        setTiers(tierData.tiers || []);
        setWaitTimes(tierData.currentWaitTimes || {});
        setCredits(creditsData);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [baseUrl]);

  const handlePurchase = async (tier: string, plan: string) => {
    if (!isAuthenticated) {
      login();
      return;
    }
    setCheckoutLoading(`${tier}-${plan}`);
    try {
      const res = await fetch(`${baseUrl}/api/pricing/purchase`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier, plan }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else if (data.error) {
        setCheckoutMessage(data.error);
      }
    } catch {
      setCheckoutMessage("Something went wrong. Please try again.");
    } finally {
      setCheckoutLoading(null);
    }
  };

  const getDisplayPrice = (tier: TierDef): { amount: string; period: string; subtext?: string } => {
    if (tier.slug === "community") {
      return { amount: "Free", period: "", subtext: `${tier.freeBidsPerWeek} estimates per week` };
    }
    if (tier.slug === "ai_human") {
      if (billingMode === "annual") {
        const monthly = tier.annualPrice ? Math.round(tier.annualPrice / 12) : 0;
        return {
          amount: `$${monthly.toLocaleString()}`,
          period: "/mo",
          subtext: `Billed $${tier.annualPrice?.toLocaleString()}/yr · Unlimited estimates · Dedicated estimator`,
        };
      }
      return {
        amount: `$${tier.monthlyPrice?.toLocaleString()}`,
        period: "/mo",
        subtext: "Unlimited estimates · Dedicated human estimator",
      };
    }
    if (billingMode === "single") {
      return { amount: `$${tier.perBidPrice?.toFixed(2)}`, period: "/estimate" };
    }
    if (billingMode === "annual") {
      const monthly = tier.annualPrice ? Math.round(tier.annualPrice / 12) : 0;
      return {
        amount: `$${monthly}`,
        period: "/mo",
        subtext: `Billed $${tier.annualPrice?.toLocaleString()}/yr · ${tier.annualCredits} estimates · Credits carry over`,
      };
    }
    return {
      amount: `$${tier.monthlyPrice?.toLocaleString()}`,
      period: "/mo",
      subtext: `${tier.monthlyCredits} estimates included`,
    };
  };

  const scrollToComparison = () => {
    comparisonRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-cream">
      <SEOHead
        title="Pricing — Community, Fast Track, Elite & AI+Human Estimator Plans"
        description="Choose your Bidally AI plan: Community Queue (free), Fast Track ($499/mo), Elite Club ($999/mo), or AI+Human Estimator ($3,500/mo) with a dedicated human estimator. AI-powered millwork estimating for every budget."
        canonical="/pricing"
      />
      <Header />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/[0.03] to-transparent pointer-events-none" />
        <div className="container mx-auto px-4 pt-16 pb-10 max-w-6xl relative">
          <div className="text-center space-y-5 mb-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary/10 border border-secondary/20 text-xs font-mono text-secondary tracking-wider uppercase">
              <Sparkles className="w-3.5 h-3.5" /> Simple, Transparent Pricing
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-[56px] font-display font-bold text-primary leading-[1.1]">
              Estimate on <span className="relative">Your Terms
                <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 200 8" fill="none">
                  <path d="M2 6C40 2 80 2 100 3C120 4 160 4 198 2" stroke="#C9A84C" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto leading-relaxed">
              Every estimator starts free with 3 bids per week. Need speed?
              Skip the queue with <strong className="text-foreground">Fast Track</strong> or get guaranteed turnaround with <strong className="text-foreground">Elite Club</strong>.
            </p>
          </div>

          {checkoutMessage && (
            <div className={`mx-auto max-w-lg mb-6 px-5 py-3.5 rounded-xl text-sm text-center font-medium animate-fade-up ${
              checkoutMessage.includes("successful")
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-amber-50 text-amber-700 border border-amber-200"
            }`}>
              {checkoutMessage}
            </div>
          )}

          {credits?.authenticated && (
            <div className="mx-auto max-w-lg mb-6 px-5 py-3 rounded-xl bg-white border shadow-sm flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <CreditCard className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-sm text-primary leading-none">Your Balance</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {credits.tier === "community"
                      ? `${credits.freeBidsRemaining} free estimate${credits.freeBidsRemaining !== 1 ? "s" : ""} this week`
                      : `${credits.credits} credit${credits.credits !== 1 ? "s" : ""} remaining`}
                  </p>
                </div>
              </div>
              {credits.subscription && (
                <span className="text-[10px] px-2.5 py-1 rounded-full bg-secondary/10 text-secondary font-bold uppercase tracking-wider">
                  {credits.subscription.billingCycle === "annual" ? "Annual" : "Monthly"}
                </span>
              )}
            </div>
          )}

          {/* Billing Toggle */}
          <div role="radiogroup" aria-label="Billing frequency" className="flex items-center justify-center gap-1 mb-10 bg-white rounded-full p-1.5 w-fit mx-auto shadow-sm border">
            {(["single", "monthly", "annual"] as const).map(mode => (
              <button
                key={mode}
                role="radio"
                aria-checked={billingMode === mode}
                onClick={() => setBillingMode(mode)}
                className={`relative px-5 py-2.5 rounded-full text-sm font-semibold transition-all duration-200 ${
                  billingMode === mode
                    ? "bg-primary text-white shadow-md"
                    : "text-muted-foreground hover:text-primary hover:bg-muted/50"
                }`}
              >
                {mode === "single" ? "Pay Per Bid" : mode === "monthly" ? "Monthly" : (
                  <span className="flex items-center gap-1.5">
                    Annual
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-green-500 text-white">-17%</span>
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="container mx-auto px-4 max-w-6xl -mt-2">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : tiers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <p className="text-muted-foreground text-sm mb-3">Unable to load pricing information right now.</p>
            <Button variant="outline" onClick={() => window.location.reload()}>Try Again</Button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-5 items-stretch">
            {tiers.map(tier => {
              const accent = tierAccent[tier.slug] || tierAccent.community;
              const price = getDisplayPrice(tier);
              const wait = waitTimes[tier.slug];
              const isFeatured = tier.slug === "fast_track";
              const isAiHuman = tier.slug === "ai_human";

              return (
                <Card key={tier.slug} className={`relative overflow-visible ${accent.ring} ${accent.bg} ${isFeatured ? "md:-mt-3 md:mb-[-12px]" : ""}`}>
                  {isFeatured && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10">
                      <span className="px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-[0.15em] gold-gradient text-primary shadow-lg whitespace-nowrap">
                        Most Popular
                      </span>
                    </div>
                  )}
                  {isAiHuman && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10">
                      <span className="px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-[0.15em] bg-[#0D2B45] text-[#C9A84C] shadow-lg whitespace-nowrap">
                        Premium Service
                      </span>
                    </div>
                  )}

                  <div className={`p-6 pb-4 rounded-t-2xl ${accent.headerBg}`}>
                    <div className="flex items-center gap-3 mb-3">
                      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${accent.icon}`}>
                        {tierIcons[tier.slug]}
                      </div>
                      <div>
                        <h3 className="font-display font-bold text-primary text-base leading-none">{tier.name}</h3>
                        <p className="text-xs text-muted-foreground mt-1">{tier.tagline}</p>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-baseline gap-1">
                        <span className="text-[40px] font-display font-bold text-primary leading-none tracking-tight">
                          {price.amount}
                        </span>
                        {price.period && (
                          <span className="text-muted-foreground text-sm font-medium">{price.period}</span>
                        )}
                      </div>
                      {price.subtext && (
                        <p className="text-[11px] text-muted-foreground mt-1.5 leading-snug">{price.subtext}</p>
                      )}
                    </div>
                  </div>

                  <CardContent className="p-6 pt-5 space-y-5">
                    <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-muted/40 border border-border/50">
                      <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
                      <div className="text-xs leading-snug">
                        <span className="font-semibold text-foreground">{tier.estimatedTurnaround}</span>
                        {wait && wait.queueDepth > 0 && (
                          <span className="text-muted-foreground"> · {wait.queueDepth} in queue</span>
                        )}
                      </div>
                    </div>

                    <ul className="space-y-3">
                      {tier.features.map((f, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-[13px] text-muted-foreground leading-snug">
                          <div className="w-4 h-4 rounded-full bg-secondary/15 flex items-center justify-center shrink-0 mt-0.5">
                            <Check className="w-2.5 h-2.5 text-secondary" />
                          </div>
                          {f}
                        </li>
                      ))}
                    </ul>

                    <div className="pt-1">
                      {tier.slug === "community" ? (
                        <Button
                          variant="outline"
                          className="w-full h-12 text-sm font-semibold"
                          disabled={isAuthenticated}
                          onClick={() => !isAuthenticated && login()}
                        >
                          {isAuthenticated ? "Current Plan — Free" : "Sign in to Start Free"}
                        </Button>
                      ) : isAiHuman ? (
                        <div className="space-y-2">
                          <Button
                            variant="secondary"
                            className="w-full h-12 text-sm font-semibold group"
                            onClick={() => window.location.href = `${baseUrl}/meeting`}
                          >
                            <Calendar className="w-4 h-4 mr-1.5" />
                            Schedule a Meeting
                            <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-0.5 transition-transform" />
                          </Button>
                          <p className="text-[11px] text-center text-muted-foreground">
                            Speak with our team to get started
                          </p>
                        </div>
                      ) : billingMode === "single" ? (
                        <Button
                          onClick={() => handlePurchase(tier.slug, "single")}
                          disabled={checkoutLoading === `${tier.slug}-single`}
                          variant={accent.cta as any}
                          className="w-full h-12 text-sm font-semibold group"
                        >
                          {checkoutLoading === `${tier.slug}-single` ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <>Buy 1 Estimate <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-0.5 transition-transform" /></>
                          )}
                        </Button>
                      ) : (
                        <div className="space-y-2">
                          <Button
                            onClick={() => handlePurchase(tier.slug, billingMode)}
                            disabled={checkoutLoading === `${tier.slug}-${billingMode}`}
                            variant={accent.cta as any}
                            className="w-full h-12 text-sm font-semibold group"
                          >
                            {checkoutLoading === `${tier.slug}-${billingMode}` ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>{billingMode === "annual" ? "Start Annual Plan" : "Subscribe"} <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-0.5 transition-transform" /></>
                            )}
                          </Button>
                          <button
                            onClick={() => handlePurchase(tier.slug, "single")}
                            disabled={checkoutLoading === `${tier.slug}-single`}
                            className="w-full text-xs text-muted-foreground hover:text-primary transition-colors py-1.5 underline underline-offset-2 decoration-dashed"
                          >
                            or buy a single estimate for ${tier.perBidPrice?.toFixed(2)}
                          </button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        <div className="text-center mt-8">
          <button
            onClick={scrollToComparison}
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors font-medium"
          >
            See detailed plan comparison
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* How It Works */}
      <section className="container mx-auto px-4 py-20 max-w-6xl">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-display font-bold text-primary">How It Works</h2>
          <p className="text-muted-foreground mt-2">Four tiers, one powerful AI engine — plus human expertise when you need it</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            {
              icon: <Users className="w-6 h-6 text-emerald-600" />,
              bg: "bg-emerald-50 border-emerald-200",
              title: "Community Queue",
              step: "01",
              desc: "Upload your plans and join the shared queue. You get 3 free estimates per week with 3-5 hour typical turnaround. Perfect for non-urgent bids or trying the platform.",
            },
            {
              icon: <Zap className="w-6 h-6 text-amber-600" />,
              bg: "bg-amber-50 border-amber-200",
              title: "Fast Track",
              step: "02",
              desc: "Jump ahead of the Community Queue. Your estimates get priority processing — typically delivered in 15-45 minutes. Buy per bid or subscribe for volume savings.",
            },
            {
              icon: <Crown className="w-6 h-6 text-indigo-600" />,
              bg: "bg-indigo-50 border-indigo-200",
              title: "Elite Club",
              step: "03",
              desc: "VIP lane with guaranteed 15-30 minute turnaround. Highest priority processing, premium PDF formatting, branding removal, and dedicated support.",
            },
            {
              icon: <UserCheck className="w-6 h-6 text-[#C9A84C]" />,
              bg: "bg-amber-50/80 border-[#C9A84C]/30",
              title: "AI + Human Estimator",
              step: "04",
              desc: "A dedicated human estimator prepares your bid-ready estimates. Includes a consultation meeting to understand your margins, wastage, and parameters. All Elite Club features included.",
            },
          ].map(item => (
            <div key={item.title} className="relative">
              <div className="absolute -top-3 -left-1">
                <span className="text-[64px] font-display font-bold text-primary/[0.06] leading-none">{item.step}</span>
              </div>
              <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center ${item.bg} mb-4 relative z-10`}>
                {item.icon}
              </div>
              <h3 className="font-display font-bold text-primary text-lg mb-2">{item.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Detailed Comparison Table */}
      <section ref={comparisonRef} className="bg-white border-y" id="compare">
        <div className="container mx-auto px-4 py-16 max-w-6xl">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-display font-bold text-primary">Detailed Plan Comparison</h2>
            <p className="text-muted-foreground mt-2">Every feature, side by side</p>
          </div>

          <div className="overflow-x-auto -mx-4 px-4">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr>
                  <th className="text-left py-4 pr-4 w-[32%]" />
                  {(["community", "fast_track", "elite", "ai_human"] as const).map(slug => {
                    const accent = tierAccent[slug];
                    const name = slug === "community" ? "Community" : slug === "fast_track" ? "Fast Track" : slug === "elite" ? "Elite Club" : "AI + Human";
                    return (
                      <th key={slug} className="text-center py-4 px-2 w-[17%]">
                        <div className="flex flex-col items-center gap-1.5">
                          <div className={`w-8 h-8 rounded-lg border flex items-center justify-center ${accent.icon}`}>
                            {tierIcons[slug]}
                          </div>
                          <span className="text-xs font-bold text-primary">{name}</span>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {comparisonSections.map((section, sIdx) => (
                  <React.Fragment key={`section-${sIdx}`}>
                    <tr>
                      <td colSpan={5} className="pt-6 pb-2">
                        <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-primary/60">{section.title}</span>
                        <div className="h-px bg-border mt-1.5" />
                      </td>
                    </tr>
                    {section.rows.map((row, rIdx) => (
                      <tr key={`${sIdx}-${rIdx}`} className={rIdx % 2 === 0 ? "bg-muted/20" : ""}>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground shrink-0">{row.icon}</span>
                            <span className="text-sm text-foreground font-medium">{row.label}</span>
                            {row.tooltip && (
                              <span className="group relative">
                                <button type="button" aria-label={row.tooltip} className="inline-flex focus:outline-none focus:ring-2 focus:ring-secondary/30 rounded-full">
                                  <HelpCircle className="w-3.5 h-3.5 text-muted-foreground/50 cursor-help" />
                                </button>
                                <span role="tooltip" className="hidden group-hover:block group-focus-within:block absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 rounded-lg bg-primary text-white text-xs w-48 text-center shadow-lg z-20">
                                  {row.tooltip}
                                </span>
                              </span>
                            )}
                          </div>
                        </td>
                        {(["community", "fast_track", "elite", "ai_human"] as const).map(slug => {
                          const val = row[slug];
                          return (
                            <td key={slug} className="py-3 px-2 text-center">
                              {typeof val === "boolean" ? (
                                val ? (
                                  <div className="w-6 h-6 rounded-full bg-secondary/15 flex items-center justify-center mx-auto">
                                    <Check className="w-3.5 h-3.5 text-secondary" />
                                  </div>
                                ) : (
                                  <div className="w-6 h-6 rounded-full bg-muted/50 flex items-center justify-center mx-auto">
                                    <Minus className="w-3 h-3 text-muted-foreground/30" />
                                  </div>
                                )
                              ) : (
                                <span className={`text-xs font-medium ${
                                  val === "Removed" ? "text-secondary font-semibold" :
                                  val === "Included" || val === "Shared Queue" || val === "Summary only" || val === "Basic format" || val === "Community forum" || val === "Last 5 projects" || val === "$0.00" ? "text-muted-foreground/60" :
                                  (val.includes("VIP") || val.includes("guaranteed") || val.includes("Premium") || val.includes("Dedicated") || val.includes("human") || val.includes("Estimator") || val.includes("Unlimited") || val.includes("Every bid")) ? "text-primary font-bold" :
                                  "text-foreground"
                                }`}>
                                  {val}
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Annual Plans Highlight */}
      <section className="container mx-auto px-4 py-16 max-w-5xl">
        <div className="rounded-2xl border bg-gradient-to-br from-white to-amber-50/30 p-8 md:p-10 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-bl from-secondary/10 to-transparent rounded-bl-full" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <RefreshCw className="w-5 h-5 text-secondary" />
              <h3 className="font-display font-bold text-primary text-xl">Annual Plans — Credits That Last</h3>
            </div>
            <p className="text-sm text-muted-foreground max-w-xl leading-relaxed">
              Switch to annual billing and your unused credits carry over month to month — they
              never expire until your annual renewal. Save 17% compared to monthly billing, and buy
              additional credit packs any time at your tier's priority level.
            </p>
            <div className="grid sm:grid-cols-3 gap-5 mt-6">
              <div className="rounded-xl bg-white border shadow-sm p-5 hover:shadow-md transition-shadow">
                <div className="flex items-center gap-2 mb-3">
                  <Zap className="w-4 h-4 text-secondary" />
                  <span className="font-bold text-sm text-primary">Fast Track Annual</span>
                </div>
                <p className="text-3xl font-display font-bold text-primary">
                  $4,990<span className="text-sm font-normal text-muted-foreground">/year</span>
                </p>
                <p className="text-xs text-muted-foreground mt-1">720 estimates (60/mo) · Credits carry over</p>
                <p className="text-[11px] text-secondary font-medium mt-2">Save $998 vs monthly</p>
              </div>
              <div className="rounded-xl bg-white border shadow-sm p-5 hover:shadow-md transition-shadow">
                <div className="flex items-center gap-2 mb-3">
                  <Crown className="w-4 h-4 text-primary" />
                  <span className="font-bold text-sm text-primary">Elite Club Annual</span>
                </div>
                <p className="text-3xl font-display font-bold text-primary">
                  $9,990<span className="text-sm font-normal text-muted-foreground">/year</span>
                </p>
                <p className="text-xs text-muted-foreground mt-1">1,440 estimates (120/mo) · Credits carry over</p>
                <p className="text-[11px] text-secondary font-medium mt-2">Save $1,998 vs monthly</p>
              </div>
              <div className="rounded-xl bg-gradient-to-br from-[#0D2B45]/[0.03] to-white border border-[#C9A84C]/20 shadow-sm p-5 hover:shadow-md transition-shadow">
                <div className="flex items-center gap-2 mb-3">
                  <UserCheck className="w-4 h-4 text-[#C9A84C]" />
                  <span className="font-bold text-sm text-primary">AI + Human Annual</span>
                </div>
                <p className="text-3xl font-display font-bold text-primary">
                  $35,000<span className="text-sm font-normal text-muted-foreground">/year</span>
                </p>
                <p className="text-xs text-muted-foreground mt-1">Unlimited estimates · Dedicated estimator</p>
                <p className="text-[11px] text-secondary font-medium mt-2">Save $7,000 vs monthly</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-white border-t">
        <div className="container mx-auto px-4 py-16 max-w-3xl">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-display font-bold text-primary">Frequently Asked Questions</h2>
          </div>
          <div className="space-y-3">
            {faqs.map((faq, i) => {
              const isOpen = openFaq === i;
              const panelId = `faq-panel-${i}`;
              const headingId = `faq-heading-${i}`;
              return (
                <div
                  key={i}
                  className="rounded-xl border bg-cream/50 overflow-hidden transition-all"
                >
                  <button
                    id={headingId}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-muted/30 transition-colors"
                  >
                    <span className="font-semibold text-sm text-primary pr-4">{faq.q}</span>
                    <ChevronDown className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                  </button>
                  {isOpen && (
                    <div id={panelId} role="region" aria-labelledby={headingId} className="px-5 pb-4 animate-fade-up" style={{ animationDuration: "150ms" }}>
                      <p className="text-sm text-muted-foreground leading-relaxed">{faq.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="navy-gradient">
        <div className="container mx-auto px-4 py-16 max-w-3xl text-center">
          <h2 className="text-2xl md:text-3xl font-display font-bold text-white mb-3">
            Ready to Win More Bids?
          </h2>
          <p className="text-white/60 text-sm mb-6 max-w-md mx-auto">
            Join hundreds of millwork estimators using Bidally AI to produce accurate bids in minutes, not days.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              variant="secondary"
              size="lg"
              className="px-8"
              onClick={() => !isAuthenticated ? login() : scrollToComparison()}
            >
              {isAuthenticated ? "Compare Plans" : "Get Started Free"}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <span className="text-white/40 text-xs">No credit card required for free tier</span>
          </div>
          <Disclaimer variant="dark-subtle" className="mt-8 max-w-lg" />
        </div>
      </section>
    </div>
  );
}
