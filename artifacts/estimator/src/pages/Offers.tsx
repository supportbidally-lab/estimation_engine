import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEOHead } from "@/components/seo/SEOHead";
import { Button, Card, CardContent } from "@/components/ui";
import {
  Gift, Users, Copy, CheckCircle, ArrowRight, Loader2, Star,
  Zap, Crown, Sparkles, Tag, Percent, CreditCard, Share2,
  Trophy, TrendingUp, Shield, Heart, Clock, Award,
  Building2, Briefcase, Handshake, Repeat, FileText,
  BarChart3, Hammer, CalendarClock, BadgeCheck, Layers, Target,
} from "lucide-react";
import { Link } from "wouter";

interface ReferralData {
  code: string;
  rewardAmount: number;
  refereeRewardAmount: number;
  totalReferrals: number;
  totalCreditsEarned: number;
  referrals: Array<{
    id: number;
    referrerRewardGiven: boolean;
    refereeRewardGiven: boolean;
    createdAt: string;
  }>;
}

interface SpecialOffer {
  id: number;
  name: string;
  description: string;
  offerType: string;
  discountPercent: number | null;
  bonusCredits: number | null;
  promoCode: string | null;
  tierRestriction: string | null;
  expiresAt: string | null;
}

const OFFER_ICONS: Record<string, typeof Gift> = {
  welcome_bonus: Sparkles,
  first_bid_free: Star,
  bundle_bonus: Gift,
  annual_discount: TrendingUp,
  elite_trial: Crown,
  batch_bonus: Zap,
};

const OFFER_COLORS: Record<string, { bg: string; border: string; icon: string }> = {
  welcome_bonus: { bg: "bg-emerald-50", border: "border-emerald-200", icon: "text-emerald-600" },
  first_bid_free: { bg: "bg-emerald-50", border: "border-emerald-200", icon: "text-emerald-600" },
  bundle_bonus: { bg: "bg-violet-50", border: "border-violet-200", icon: "text-violet-600" },
  annual_discount: { bg: "bg-amber-50", border: "border-amber-200", icon: "text-amber-600" },
  elite_trial: { bg: "bg-rose-50", border: "border-rose-200", icon: "text-rose-600" },
  batch_bonus: { bg: "bg-emerald-50", border: "border-emerald-200", icon: "text-emerald-600" },
};

export default function Offers() {
  const { isAuthenticated, login } = useAuth();
  const [referralData, setReferralData] = useState<ReferralData | null>(null);
  const [loadingReferral, setLoadingReferral] = useState(false);
  const [offers, setOffers] = useState<SpecialOffer[]>([]);
  const [loadingOffers, setLoadingOffers] = useState(false);
  const [copied, setCopied] = useState(false);
  const [redeemCode, setRedeemCode] = useState("");
  const [redeeming, setRedeeming] = useState(false);
  const [redeemResult, setRedeemResult] = useState<{ success: boolean; message: string } | null>(null);
  const [promoInput, setPromoInput] = useState("");
  const [redeemingPromo, setRedeemingPromo] = useState(false);
  const [promoResult, setPromoResult] = useState<{ success: boolean; message: string } | null>(null);

  const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");

  const loadReferral = useCallback(() => {
    if (!isAuthenticated) return;
    setLoadingReferral(true);
    fetch(`${baseUrl}/api/referrals/my-code`, { credentials: "include" })
      .then((r) => r.json())
      .then((data) => { if (data.code) setReferralData(data); })
      .catch(() => {})
      .finally(() => setLoadingReferral(false));
  }, [baseUrl, isAuthenticated]);

  useEffect(() => {
    setLoadingOffers(true);
    fetch(`${baseUrl}/api/referrals/offers`)
      .then((r) => r.json())
      .then((data) => setOffers(data.offers || []))
      .catch(() => {})
      .finally(() => setLoadingOffers(false));

    loadReferral();
  }, [baseUrl, loadReferral]);

  const copyCode = () => {
    if (!referralData) return;
    navigator.clipboard.writeText(referralData.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareCode = () => {
    if (!referralData) return;
    const text = `Join me on Bidally AI — the smartest millwork estimating platform. Use my referral code ${referralData.code} and get ${referralData.refereeRewardAmount} free Fast Track credits! https://bidally.ai`;
    if (navigator.share) {
      navigator.share({ title: "Join Bidally AI", text });
    } else {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const redeemReferral = async () => {
    if (!redeemCode.trim()) return;
    setRedeeming(true);
    setRedeemResult(null);
    try {
      const res = await fetch(`${baseUrl}/api/referrals/redeem`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: redeemCode.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setRedeemResult({ success: true, message: data.message });
        setRedeemCode("");
        loadReferral();
      } else {
        setRedeemResult({ success: false, message: data.error });
      }
    } catch {
      setRedeemResult({ success: false, message: "Failed to redeem code" });
    }
    setRedeeming(false);
  };

  const redeemPromo = async () => {
    if (!promoInput.trim()) return;
    setRedeemingPromo(true);
    setPromoResult(null);
    try {
      const res = await fetch(`${baseUrl}/api/referrals/redeem-offer`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ promoCode: promoInput.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setPromoResult({ success: true, message: data.message });
        setPromoInput("");
      } else {
        setPromoResult({ success: false, message: data.error });
      }
    } catch {
      setPromoResult({ success: false, message: "Failed to redeem promo" });
    }
    setRedeemingPromo(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <SEOHead
        canonical="/offers"
        title="Special Offers & Referral Program"
        description="Earn free credits by referring fellow estimators. Unlock exclusive deals, promo codes, and bonuses on Bidally AI — your ally in bidding."
      />
      <Header />

      <div className="w-full relative overflow-hidden">
        <div className="navy-gradient relative">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(42_60%_50%/0.08),transparent_50%)]" />
          <div className="container mx-auto px-4 relative z-10 text-center pt-16 md:pt-20 pb-14">
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/[0.06] border border-white/10 text-white text-xs font-mono tracking-widest uppercase mb-6 backdrop-blur-sm">
              <Gift className="w-3.5 h-3.5 text-secondary" />
              Estimator Rewards Program
            </div>

            <h1 className="text-3xl md:text-5xl lg:text-6xl font-display font-bold text-white mb-4 leading-[1.1] max-w-4xl mx-auto">
              Share the <span className="text-gold-gradient italic">Gain.</span><br className="hidden md:block" />
              Refer & <span className="text-gold-gradient italic">Reign.</span>
            </h1>

            <p className="text-base md:text-lg text-white/50 max-w-xl mx-auto leading-relaxed font-light">
              Earn free credits every time a fellow estimator joins through your referral. Plus, unlock exclusive offers built just for the trade.
            </p>
          </div>
        </div>
        <div className="h-1 w-full gold-gradient" />
      </div>

      <main className="flex-1 container mx-auto px-4 py-10 max-w-6xl">
        <div className="grid md:grid-cols-5 gap-8">
          <div className="md:col-span-3 space-y-8">
            <div>
              <h2 className="text-2xl font-display font-bold text-primary mb-2 flex items-center gap-2">
                <Users className="w-6 h-6 text-secondary" />
                Referral Program
              </h2>
              <p className="text-muted-foreground">
                Every estimator you bring to Bidally earns you both free credits. It's a win-win — you share the tool, you share the reward.
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <Card className="text-center border-t-4 border-t-secondary">
                <CardContent className="p-5">
                  <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center mx-auto mb-3">
                    <Share2 className="w-6 h-6 text-secondary" />
                  </div>
                  <div className="font-display font-bold text-primary text-sm">1. Share Your Code</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Send your unique referral code to fellow estimators in the trade.
                  </p>
                </CardContent>
              </Card>
              <Card className="text-center border-t-4 border-t-secondary">
                <CardContent className="p-5">
                  <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center mx-auto mb-3">
                    <Users className="w-6 h-6 text-secondary" />
                  </div>
                  <div className="font-display font-bold text-primary text-sm">2. They Sign Up</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    They join Bidally AI and enter your referral code to activate their bonus.
                  </p>
                </CardContent>
              </Card>
              <Card className="text-center border-t-4 border-t-secondary">
                <CardContent className="p-5">
                  <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center mx-auto mb-3">
                    <Trophy className="w-6 h-6 text-secondary" />
                  </div>
                  <div className="font-display font-bold text-primary text-sm">3. You Both Earn</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    You get 2 credits, they get 3. Everyone wins more bids.
                  </p>
                </CardContent>
              </Card>
            </div>

            {isAuthenticated ? (
              <Card className="border-2 border-secondary/30 bg-gradient-to-r from-secondary/5 to-transparent">
                <CardContent className="p-6">
                  <h3 className="font-display font-bold text-primary mb-4 flex items-center gap-2">
                    <Award className="w-5 h-5 text-secondary" />
                    Your Referral Code
                  </h3>

                  {loadingReferral ? (
                    <div className="flex justify-center py-6">
                      <Loader2 className="w-5 h-5 animate-spin text-primary" />
                    </div>
                  ) : referralData ? (
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 bg-primary/5 border-2 border-dashed border-secondary/40 rounded-lg p-4 text-center">
                          <div className="text-2xl font-mono font-bold text-primary tracking-widest">
                            {referralData.code}
                          </div>
                        </div>
                        <div className="flex flex-col gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            className="gap-1.5"
                            onClick={copyCode}
                          >
                            {copied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                            {copied ? "Copied!" : "Copy"}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-1.5"
                            onClick={shareCode}
                          >
                            <Share2 className="w-4 h-4" />
                            Share
                          </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3 pt-3 border-t border-border">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-primary font-mono">
                            {referralData.totalReferrals}
                          </div>
                          <div className="text-xs text-muted-foreground">Referrals</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-secondary font-mono">
                            {referralData.totalCreditsEarned}
                          </div>
                          <div className="text-xs text-muted-foreground">Credits Earned</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-emerald-600 font-mono">
                            {referralData.refereeRewardAmount}
                          </div>
                          <div className="text-xs text-muted-foreground">Per Referral (them)</div>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ) : (
              <Card className="border-2 border-secondary/30 bg-gradient-to-r from-secondary/5 to-transparent">
                <CardContent className="p-8 text-center space-y-4">
                  <Gift className="w-12 h-12 mx-auto text-secondary" />
                  <div className="font-display font-bold text-xl text-primary">
                    Sign In to Get Your Referral Code
                  </div>
                  <p className="text-muted-foreground text-sm max-w-md mx-auto">
                    Create your free account to generate your unique referral link and start earning credits.
                  </p>
                  <Button onClick={login} variant="secondary" className="gap-2 font-semibold">
                    Log In to Start Earning <ArrowRight className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            )}

            {isAuthenticated && (
              <Card>
                <CardContent className="p-6">
                  <h3 className="font-display font-bold text-primary mb-3 flex items-center gap-2">
                    <Tag className="w-5 h-5 text-secondary" />
                    Have a Referral Code?
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Enter a friend's referral code to claim your welcome credits.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={redeemCode}
                      onChange={(e) => setRedeemCode(e.target.value.toUpperCase())}
                      placeholder="BID-XXXXXXXX"
                      maxLength={20}
                      className="flex-1 px-4 py-2.5 border rounded-lg text-sm font-mono tracking-wider text-primary bg-white focus:outline-none focus:ring-2 focus:ring-secondary/30 uppercase placeholder:text-muted-foreground/40"
                    />
                    <Button
                      variant="secondary"
                      onClick={redeemReferral}
                      disabled={redeeming || !redeemCode.trim()}
                      className="gap-1.5"
                    >
                      {redeeming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Gift className="w-4 h-4" />}
                      Redeem
                    </Button>
                  </div>
                  {redeemResult && (
                    <div className={`mt-3 p-3 rounded-lg text-sm ${redeemResult.success ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                      {redeemResult.message}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          <div className="md:col-span-2 space-y-6">
            <div>
              <h2 className="text-2xl font-display font-bold text-primary mb-2 flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-secondary" />
                Special Offers
              </h2>
              <p className="text-sm text-muted-foreground">
                Exclusive deals for estimators — limited-time bonuses and discounts.
              </p>
            </div>

            {loadingOffers ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : offers.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <Gift className="w-10 h-10 mx-auto text-muted-foreground/30 mb-2" />
                  <p className="text-muted-foreground text-sm">No active offers right now. Check back soon!</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {offers.map((offer) => {
                  const colors = OFFER_COLORS[offer.offerType] || OFFER_COLORS.welcome_bonus;
                  const Icon = OFFER_ICONS[offer.offerType] || Gift;
                  return (
                    <Card key={offer.id} className={`border ${colors.border} overflow-hidden`}>
                      <CardContent className="p-0">
                        <div className={`${colors.bg} p-4 flex items-start gap-3`}>
                          <div className={`w-10 h-10 rounded-lg bg-white/80 flex items-center justify-center shrink-0 ${colors.icon}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div className="flex-1">
                            <div className="font-display font-bold text-primary text-sm">
                              {offer.name}
                            </div>
                            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                              {offer.description}
                            </p>
                          </div>
                        </div>
                        <div className="p-3 flex items-center justify-between bg-white">
                          <div className="flex items-center gap-2">
                            {offer.promoCode && (
                              <span className="px-2.5 py-1 bg-primary/5 border border-primary/10 rounded text-xs font-mono font-bold text-primary tracking-wider">
                                {offer.promoCode}
                              </span>
                            )}
                            {offer.bonusCredits && offer.bonusCredits > 0 && (
                              <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                                <CreditCard className="w-3 h-3" />
                                +{offer.bonusCredits} credits
                              </span>
                            )}
                          </div>
                          {offer.expiresAt && (
                            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Expires {new Date(offer.expiresAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            {isAuthenticated && (
              <Card className="border-l-4 border-l-secondary">
                <CardContent className="p-5">
                  <h3 className="font-display font-bold text-primary text-sm mb-3 flex items-center gap-2">
                    <Percent className="w-4 h-4 text-secondary" />
                    Redeem Promo Code
                  </h3>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      placeholder="Enter promo code"
                      maxLength={20}
                      className="flex-1 px-3 py-2 border rounded-lg text-sm font-mono tracking-wider text-primary bg-white focus:outline-none focus:ring-2 focus:ring-secondary/30 uppercase placeholder:text-muted-foreground/40"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={redeemPromo}
                      disabled={redeemingPromo || !promoInput.trim()}
                    >
                      {redeemingPromo ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Apply"}
                    </Button>
                  </div>
                  {promoResult && (
                    <div className={`mt-2 p-2.5 rounded-lg text-xs ${promoResult.success ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                      {promoResult.message}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <Card className="bg-gradient-to-br from-primary to-primary/95 text-white border-0">
              <CardContent className="p-6 space-y-4">
                <Heart className="w-8 h-8 text-secondary" />
                <div className="font-display font-bold text-lg">
                  Why Estimators Love Referring
                </div>
                <div className="space-y-3 text-sm text-white/70">
                  <div className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                    <span>Earn <strong className="text-white">2 free credits</strong> for every friend who joins</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                    <span>Your friend gets <strong className="text-white">3 credits</strong> to start — they'll thank you</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                    <span><strong className="text-white">No limit</strong> on how many people you can refer</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                    <span>Credits never expire — use them <strong className="text-white">whenever you want</strong></span>
                  </div>
                </div>
                <Link href="/pricing">
                  <Button variant="secondary" size="sm" className="gap-1.5 mt-2 font-semibold">
                    View Plans <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>

        <section className="mt-16 mb-10">
          <div className="relative rounded-2xl overflow-hidden border border-secondary/20">
            <div className="navy-gradient relative">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,hsl(42_60%_50%/0.06),transparent_60%)]" />
              <div className="relative z-10 px-6 md:px-10 pt-10 pb-8 text-center">
                <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/[0.06] border border-white/10 text-white text-xs font-mono tracking-widest uppercase mb-5 backdrop-blur-sm">
                  <Handshake className="w-3.5 h-3.5 text-secondary" />
                  Strategic Collaboration
                </div>
                <h2 className="text-2xl md:text-4xl font-display font-bold text-white mb-3 leading-[1.15] max-w-3xl mx-auto">
                  A2Z Millwork Design LLC <span className="text-gold-gradient italic">&times;</span> Bidally AI
                </h2>
                <p className="text-white/50 max-w-2xl mx-auto text-sm md:text-base leading-relaxed">
                  As an AWI Gold Partner and the engineering force behind Bidally AI, A2Z Millwork Design LLC offers its clients exclusive estimating packages — tailored for both project-based and retainer-model engagements.
                </p>
                <div className="flex items-center justify-center gap-6 mt-6 flex-wrap">
                  <div className="flex items-center gap-2 text-white/40 text-xs">
                    <BadgeCheck className="w-4 h-4 text-secondary" />
                    <span>AWI Gold Partner</span>
                  </div>
                  <div className="h-4 w-px bg-white/15 hidden sm:block" />
                  <div className="flex items-center gap-2 text-white/40 text-xs">
                    <Building2 className="w-4 h-4 text-secondary" />
                    <span>Windsor, ON & Austin, TX</span>
                  </div>
                  <div className="h-4 w-px bg-white/15 hidden sm:block" />
                  <div className="flex items-center gap-2 text-white/40 text-xs">
                    <Target className="w-4 h-4 text-secondary" />
                    <span>Commercial Millwork Specialists</span>
                  </div>
                </div>
              </div>
              <div className="h-1 w-full gold-gradient" />
            </div>

            <div className="bg-cream px-6 md:px-10 py-10">
              <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
                <div className="space-y-5">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-emerald-600/10 flex items-center justify-center">
                      <Briefcase className="w-5.5 h-5.5 text-emerald-600" />
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-primary text-lg">Project-Based Clients</h3>
                      <p className="text-xs text-muted-foreground">Pay per project — ideal for one-off bids and occasional estimating needs</p>
                    </div>
                  </div>

                  <Card className="border-l-4 border-l-emerald-500 shadow-sm hover:shadow-md transition-shadow">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="font-display font-bold text-primary text-sm">Starter Project</div>
                        <div className="text-xs font-mono font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">A2Z-PROJ-S</div>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                        Single-project estimating with full AI takeoff, scope analysis, and a professional bid package. Perfect for GCs testing the waters.
                      </p>
                      <div className="space-y-2">
                        {[
                          "Full AI-powered quantity takeoff",
                          "Scope of Work analysis report",
                          "Professional bid document (PDF)",
                          "1 round of revisions included",
                          "5-business-day turnaround",
                        ].map((f, i) => (
                          <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 pt-3 border-t border-border flex items-baseline gap-1.5">
                        <span className="text-xl font-bold text-primary font-mono">$499</span>
                        <span className="text-xs text-muted-foreground">per project</span>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-l-4 border-l-emerald-500 shadow-sm hover:shadow-md transition-shadow">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="font-display font-bold text-primary text-sm">Pro Project</div>
                        <div className="text-xs font-mono font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">A2Z-PROJ-P</div>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                        Comprehensive estimating suite including risk analysis, RFI generation, and detailed project intelligence — for bids that demand precision.
                      </p>
                      <div className="space-y-2">
                        {[
                          "Everything in Starter Project",
                          "RFI log generation",
                          "Risk Analysis report",
                          "Project Intelligence report",
                          "Pricing scenario modeling (3 scenarios)",
                          "3 rounds of revisions",
                          "3-business-day turnaround",
                          "Dedicated A2Z project coordinator",
                        ].map((f, i) => (
                          <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 pt-3 border-t border-border flex items-baseline gap-1.5">
                        <span className="text-xl font-bold text-primary font-mono">$1,299</span>
                        <span className="text-xs text-muted-foreground">per project</span>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-l-4 border-l-emerald-500 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
                    <div className="absolute top-0 right-0 bg-secondary text-primary text-[10px] font-bold px-3 py-1 rounded-bl-lg uppercase tracking-wider">Most Popular</div>
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="font-display font-bold text-primary text-sm">Enterprise Project</div>
                        <div className="text-xs font-mono font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">A2Z-PROJ-E</div>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                        White-glove end-to-end estimating for large-scale commercial millwork projects. A2Z's senior estimators work alongside Bidally AI.
                      </p>
                      <div className="space-y-2">
                        {[
                          "Everything in Pro Project",
                          "Unlimited revisions",
                          "Custom bid templates with your branding",
                          "Multi-phase project breakdown",
                          "Value engineering recommendations",
                          "Subcontractor bid comparison matrix",
                          "24-hour priority turnaround",
                          "Direct line to A2Z senior estimator",
                          "Post-award shop drawing review (1 hour)",
                        ].map((f, i) => (
                          <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 pt-3 border-t border-border flex items-baseline gap-1.5">
                        <span className="text-xl font-bold text-primary font-mono">$2,999</span>
                        <span className="text-xs text-muted-foreground">per project</span>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div className="space-y-5">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-emerald-600/10 flex items-center justify-center">
                      <Repeat className="w-5.5 h-5.5 text-emerald-600" />
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-primary text-lg">Retainer Model Clients</h3>
                      <p className="text-xs text-muted-foreground">Monthly engagement — for firms with ongoing estimating volume</p>
                    </div>
                  </div>

                  <Card className="border-l-4 border-l-emerald-500 shadow-sm hover:shadow-md transition-shadow">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="font-display font-bold text-primary text-sm">Growth Retainer</div>
                        <div className="text-xs font-mono font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">A2Z-RET-G</div>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                        Monthly estimating support for growing shops. Covers up to 5 project estimates per month with full AI-powered analysis and A2Z oversight.
                      </p>
                      <div className="space-y-2">
                        {[
                          "Up to 5 project estimates per month",
                          "Full AI takeoff + scope analysis per project",
                          "Professional bid documents",
                          "RFI generation on all projects",
                          "2 rounds of revisions per project",
                          "Monthly estimating insights report",
                          "Dedicated A2Z account manager",
                          "Unused estimates roll over (up to 3)",
                        ].map((f, i) => (
                          <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 pt-3 border-t border-border flex items-baseline gap-1.5">
                        <span className="text-xl font-bold text-primary font-mono">$3,499</span>
                        <span className="text-xs text-muted-foreground">/month</span>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-l-4 border-l-emerald-500 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
                    <div className="absolute top-0 right-0 bg-secondary text-primary text-[10px] font-bold px-3 py-1 rounded-bl-lg uppercase tracking-wider">Best Value</div>
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="font-display font-bold text-primary text-sm">Scale Retainer</div>
                        <div className="text-xs font-mono font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">A2Z-RET-S</div>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                        High-volume estimating partnership for established firms. Includes 12 projects per month, priority turnaround, and strategic estimating support.
                      </p>
                      <div className="space-y-2">
                        {[
                          "Up to 12 project estimates per month",
                          "Everything in Growth Retainer",
                          "Risk Analysis on all projects",
                          "Project Intelligence reports",
                          "Pricing scenario modeling (unlimited)",
                          "Unlimited revisions per project",
                          "24-hour priority turnaround",
                          "Quarterly business review with A2Z leadership",
                          "Custom bid templates with your company branding",
                          "Unused estimates roll over (up to 6)",
                        ].map((f, i) => (
                          <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 pt-3 border-t border-border flex items-baseline gap-1.5">
                        <span className="text-xl font-bold text-primary font-mono">$6,499</span>
                        <span className="text-xs text-muted-foreground">/month</span>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-l-4 border-l-emerald-500 shadow-sm hover:shadow-md transition-shadow">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="font-display font-bold text-primary text-sm">Enterprise Retainer</div>
                        <div className="text-xs font-mono font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">A2Z-RET-E</div>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                        Full-service estimating department as a service. Unlimited projects, embedded A2Z estimators, and complete bid management — your estimating department, outsourced.
                      </p>
                      <div className="space-y-2">
                        {[
                          "Unlimited project estimates",
                          "Everything in Scale Retainer",
                          "Embedded A2Z senior estimator (part-time)",
                          "Subcontractor bid management",
                          "Value engineering on every project",
                          "Post-award support (shop drawing review)",
                          "Custom API integration with your systems",
                          "Same-day turnaround on standard projects",
                          "Direct Slack/Teams channel with A2Z team",
                          "Annual strategic estimating workshop",
                        ].map((f, i) => (
                          <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 pt-3 border-t border-border">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-xl font-bold text-primary font-mono">Custom</span>
                          <span className="text-xs text-muted-foreground">pricing based on volume</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">Starting at $9,999/month — contact A2Z for a tailored quote</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>

              <div className="mt-10 max-w-5xl mx-auto">
                <Card className="bg-gradient-to-br from-primary to-primary/95 text-white border-0">
                  <CardContent className="p-6 md:p-8">
                    <div className="grid md:grid-cols-2 gap-8 items-center">
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <Handshake className="w-6 h-6 text-secondary" />
                          <span className="text-xs font-mono uppercase tracking-widest text-white/40">Why This Collaboration Matters</span>
                        </div>
                        <h3 className="font-display font-bold text-xl md:text-2xl leading-tight">
                          Industry Expertise <span className="text-gold-gradient italic">Meets</span> AI Precision
                        </h3>
                        <p className="text-sm text-white/60 leading-relaxed">
                          A2Z Millwork Design LLC brings decades of commercial millwork estimating experience. Bidally AI brings cutting-edge artificial intelligence. Together, we deliver estimates that are faster, more accurate, and more competitive than anything either could produce alone.
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        {[
                          { icon: Hammer, val: "20+", label: "Years of Millwork Expertise" },
                          { icon: BarChart3, val: "500+", label: "Projects Estimated Annually" },
                          { icon: FileText, val: "98%", label: "Bid Accuracy Rate" },
                          { icon: CalendarClock, val: "3x", label: "Faster Than Manual Estimating" },
                        ].map((stat, i) => {
                          const Icon = stat.icon;
                          return (
                            <div key={i} className="text-center p-3 rounded-lg bg-white/[0.04]">
                              <Icon className="w-5 h-5 mx-auto text-secondary mb-1.5" />
                              <div className="text-xl font-bold font-mono text-white">{stat.val}</div>
                              <div className="text-[10px] text-white/40 leading-tight mt-0.5">{stat.label}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <div className="mt-6 pt-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <p className="text-xs text-white/40 max-w-lg">
                        All A2Z Millwork plans include Bidally AI Elite Club access. Project-based clients receive credits valid for 90 days. Retainer clients enjoy unlimited platform access throughout their engagement.
                      </p>
                      <a href="mailto:support@bidally.ai?subject=A2Z%20Millwork%20Client%20Inquiry" className="shrink-0">
                        <Button variant="secondary" className="gap-2 font-semibold">
                          Get Started with A2Z <ArrowRight className="w-4 h-4" />
                        </Button>
                      </a>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-16 mb-8">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-display font-bold text-primary">
              Built for the <span className="text-gold-gradient italic">Trade.</span> Loved by the <span className="text-gold-gradient italic">Grade.</span>
            </h2>
            <p className="text-muted-foreground mt-2 max-w-lg mx-auto">
              Whether you're a one-person shop or a 50-seat estimating team — Bidally AI scales with you.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
            {[
              { icon: Shield, label: "Secure & Private", desc: "Your drawings and data never leave your account" },
              { icon: Zap, label: "Lightning Fast", desc: "Full analysis in under 15 minutes, not 2-3 days" },
              { icon: Award, label: "AWI Standards", desc: "Built by an AWI Gold Partner for the millwork trade" },
              { icon: TrendingUp, label: "Win More Bids", desc: "Better estimates = more competitive pricing" },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <Card key={i} className="text-center">
                  <CardContent className="p-5">
                    <Icon className="w-8 h-8 mx-auto text-secondary mb-3" />
                    <div className="font-display font-bold text-sm text-primary">{item.label}</div>
                    <p className="text-xs text-muted-foreground mt-1">{item.desc}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
