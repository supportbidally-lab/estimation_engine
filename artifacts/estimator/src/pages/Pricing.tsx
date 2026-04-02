import { useState, useEffect } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { Header } from "@/components/layout/Header";
import { Button, Card, CardContent } from "@/components/ui";
import { Check, Loader2, Sparkles, Clock, Zap, Crown, Users, CreditCard, ArrowRight } from "lucide-react";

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
  community: <Users className="w-6 h-6" />,
  fast_track: <Zap className="w-6 h-6" />,
  elite: <Crown className="w-6 h-6" />,
};

const tierColors: Record<string, { border: string; badge: string; bg: string; icon: string; cta: string }> = {
  community: {
    border: "border-border",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    bg: "bg-gradient-to-br from-white to-emerald-50/50",
    icon: "text-emerald-600",
    cta: "outline",
  },
  fast_track: {
    border: "border-secondary shadow-lg shadow-secondary/10 ring-2 ring-secondary/20",
    badge: "bg-secondary/10 text-secondary border-secondary/20",
    bg: "bg-gradient-to-br from-white to-amber-50/30",
    icon: "text-secondary",
    cta: "secondary",
  },
  elite: {
    border: "border-primary shadow-lg shadow-primary/10",
    badge: "bg-primary/10 text-primary border-primary/20",
    bg: "bg-gradient-to-br from-white to-indigo-50/30",
    icon: "text-primary",
    cta: "default",
  },
};

export default function Pricing() {
  const { isAuthenticated, login } = useAuth();
  const [tiers, setTiers] = useState<TierDef[]>([]);
  const [waitTimes, setWaitTimes] = useState<Record<string, WaitTime>>({});
  const [credits, setCredits] = useState<CreditsInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [billingMode, setBillingMode] = useState<"single" | "monthly" | "annual">("monthly");
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
  const [checkoutMessage, setCheckoutMessage] = useState<string | null>(null);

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

  const getDisplayPrice = (tier: TierDef): { amount: string; period: string; perBid?: string } => {
    if (tier.slug === "community") {
      return { amount: "Free", period: "", perBid: `${tier.freeBidsPerWeek} bids/week` };
    }

    if (billingMode === "single") {
      return {
        amount: `$${tier.perBidPrice?.toFixed(2)}`,
        period: "per estimate",
      };
    }

    if (billingMode === "annual") {
      const monthlyEquiv = tier.annualPrice ? (tier.annualPrice / 12).toFixed(0) : "0";
      return {
        amount: `$${monthlyEquiv}`,
        period: "/mo (billed annually)",
        perBid: `${tier.annualCredits} bids/year — credits carry over`,
      };
    }

    return {
      amount: `$${tier.monthlyPrice?.toLocaleString()}`,
      period: "/month",
      perBid: `${tier.monthlyCredits} bids included`,
    };
  };

  return (
    <div className="min-h-screen bg-cream">
      <Header />
      <div className="container mx-auto px-4 py-16 max-w-6xl">
        <div className="text-center space-y-4 mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-xs font-mono text-secondary tracking-wider uppercase">
            <Sparkles className="w-3 h-3" /> Pricing
          </div>
          <h1 className="text-4xl md:text-5xl font-display font-bold text-primary">
            Estimate on Your Terms
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Everyone starts free. Skip the queue when speed matters, or go elite for guaranteed turnaround.
          </p>
        </div>

        {checkoutMessage && (
          <div className={`mx-auto max-w-lg mb-6 px-4 py-3 rounded-lg text-sm text-center ${
            checkoutMessage.includes("successful") ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-amber-50 text-amber-700 border border-amber-200"
          }`}>
            {checkoutMessage}
          </div>
        )}

        {credits?.authenticated && (
          <div className="mx-auto max-w-lg mb-8 px-4 py-3 rounded-lg bg-white border shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CreditCard className="w-5 h-5 text-primary" />
              <div>
                <span className="font-semibold text-sm text-primary">Your Balance:</span>
                <span className="ml-2 text-sm text-muted-foreground">
                  {credits.tier === "community"
                    ? `${credits.freeBidsRemaining} free bid${credits.freeBidsRemaining !== 1 ? "s" : ""} remaining this week`
                    : `${credits.credits} credit${credits.credits !== 1 ? "s" : ""}`}
                </span>
              </div>
            </div>
            {credits.subscription && (
              <span className="text-xs px-2 py-1 rounded-full bg-secondary/10 text-secondary font-medium">
                {credits.subscription.billingCycle === "annual" ? "Annual" : "Monthly"} Plan
              </span>
            )}
          </div>
        )}

        <div className="flex items-center justify-center gap-1 mb-10 bg-muted/50 rounded-full p-1 w-fit mx-auto">
          {(["single", "monthly", "annual"] as const).map(mode => (
            <button
              key={mode}
              onClick={() => setBillingMode(mode)}
              className={`px-5 py-2 rounded-full text-sm font-semibold transition-all ${
                billingMode === mode
                  ? "bg-primary text-white shadow-sm"
                  : "text-muted-foreground hover:text-primary"
              }`}
            >
              {mode === "single" ? "Pay Per Bid" : mode === "monthly" ? "Monthly" : (
                <>Annual <span className="text-green-600 text-[10px] ml-1 font-bold">SAVE 17%</span></>
              )}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6 items-start">
            {tiers.map(tier => {
              const colors = tierColors[tier.slug] || tierColors.community;
              const price = getDisplayPrice(tier);
              const wait = waitTimes[tier.slug];
              const isFastTrack = tier.slug === "fast_track";

              return (
                <Card key={tier.slug} className={`relative ${colors.border} ${colors.bg} ${isFastTrack ? "md:scale-[1.03] z-10" : ""}`}>
                  {isFastTrack && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest gold-gradient text-primary shadow-md whitespace-nowrap">
                        Most Popular
                      </span>
                    </div>
                  )}
                  <CardContent className="p-6 space-y-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className={`inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider px-2 py-0.5 rounded-full border ${colors.badge}`}>
                          {tierIcons[tier.slug]}
                          {tier.name}
                        </span>
                        <p className="text-sm text-muted-foreground mt-2">{tier.tagline}</p>
                      </div>
                    </div>

                    <div>
                      <span className="text-4xl font-display font-bold text-primary">
                        {price.amount}
                      </span>
                      {price.period && (
                        <span className="text-muted-foreground text-sm ml-1">
                          {price.period}
                        </span>
                      )}
                      {price.perBid && (
                        <p className="text-xs text-muted-foreground mt-1">{price.perBid}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/50 border border-border/50">
                      <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
                      <div className="text-xs">
                        <span className="font-medium text-foreground">Turnaround:</span>{" "}
                        <span className="text-muted-foreground">{tier.estimatedTurnaround}</span>
                        {wait && (
                          <span className="text-muted-foreground ml-1">
                            ({wait.queueDepth} in queue now)
                          </span>
                        )}
                      </div>
                    </div>

                    <ul className="space-y-2.5">
                      {tier.features.map((f, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <Check className="w-4 h-4 text-secondary mt-0.5 shrink-0" />
                          {f}
                        </li>
                      ))}
                    </ul>

                    {tier.slug === "community" ? (
                      <Button variant="outline" className="w-full" disabled={isAuthenticated} onClick={() => !isAuthenticated && login()}>
                        {isAuthenticated ? "Current Plan — Free" : "Sign in to Start"}
                      </Button>
                    ) : billingMode === "single" ? (
                      <Button
                        onClick={() => handlePurchase(tier.slug, "single")}
                        disabled={checkoutLoading === `${tier.slug}-single`}
                        variant={colors.cta as any}
                        className="w-full group"
                      >
                        {checkoutLoading === `${tier.slug}-single` ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>Buy 1 Estimate <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-0.5 transition-transform" /></>
                        )}
                      </Button>
                    ) : (
                      <div className="space-y-2">
                        <Button
                          onClick={() => handlePurchase(tier.slug, billingMode)}
                          disabled={checkoutLoading === `${tier.slug}-${billingMode}`}
                          variant={colors.cta as any}
                          className="w-full group"
                        >
                          {checkoutLoading === `${tier.slug}-${billingMode}` ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <>Subscribe <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-0.5 transition-transform" /></>
                          )}
                        </Button>
                        <button
                          onClick={() => handlePurchase(tier.slug, "single")}
                          disabled={checkoutLoading === `${tier.slug}-single`}
                          className="w-full text-xs text-muted-foreground hover:text-primary transition-colors py-1"
                        >
                          or buy a single estimate for ${tier.perBidPrice?.toFixed(2)}
                        </button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        <div className="mt-16 max-w-3xl mx-auto">
          <h2 className="text-2xl font-display font-bold text-primary text-center mb-8">How It Works</h2>
          <div className="grid sm:grid-cols-3 gap-6">
            <div className="text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
                <Users className="w-5 h-5 text-emerald-600" />
              </div>
              <h3 className="font-semibold text-primary">Community Queue</h3>
              <p className="text-sm text-muted-foreground">
                Upload your plans and join the queue. 3 free bids per week with a typical 3-5 hour wait. Perfect for non-urgent estimates.
              </p>
            </div>
            <div className="text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
                <Zap className="w-5 h-5 text-amber-600" />
              </div>
              <h3 className="font-semibold text-primary">Fast Track</h3>
              <p className="text-sm text-muted-foreground">
                Skip the queue entirely. Your estimates get priority processing — typically 15-45 minutes. Buy per bid or subscribe monthly.
              </p>
            </div>
            <div className="text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center mx-auto">
                <Crown className="w-5 h-5 text-indigo-600" />
              </div>
              <h3 className="font-semibold text-primary">Elite Club</h3>
              <p className="text-sm text-muted-foreground">
                VIP lane — guaranteed 15-30 minute turnaround. Highest priority processing with premium formatting and dedicated support.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 max-w-2xl mx-auto bg-white rounded-xl border p-6 space-y-4">
          <h3 className="font-display font-bold text-primary text-lg">Annual Plans — Credits That Last</h3>
          <p className="text-sm text-muted-foreground">
            Switch to an annual billing cycle and your unused credits carry over month to month — they never expire until your annual renewal.
            Buy additional credit packs any time, all at your tier's priority level.
          </p>
          <div className="grid sm:grid-cols-2 gap-4 pt-2">
            <div className="rounded-lg bg-muted/30 border p-4">
              <p className="font-semibold text-sm text-primary">Fast Track Annual</p>
              <p className="text-2xl font-bold text-primary mt-1">$4,990<span className="text-sm font-normal text-muted-foreground">/year</span></p>
              <p className="text-xs text-muted-foreground mt-1">720 estimates (60/mo) — credits carry over</p>
            </div>
            <div className="rounded-lg bg-muted/30 border p-4">
              <p className="font-semibold text-sm text-primary">Elite Club Annual</p>
              <p className="text-2xl font-bold text-primary mt-1">$9,990<span className="text-sm font-normal text-muted-foreground">/year</span></p>
              <p className="text-xs text-muted-foreground mt-1">1,440 estimates (120/mo) — credits carry over</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
