import { useState } from "react";
import { Link } from "wouter";
import { SEOHead } from "@/components/seo/SEOHead";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  HardHat, PenTool, Hammer, PaintBucket, Warehouse, ArrowRight,
  Shield, CheckCircle2, Sparkles, Clock, Zap,
  BadgeCheck, Globe, Phone, ShoppingCart, Package, FileText,
  Award, DollarSign, Star, CalendarDays, Headphones, Lock,
  Tag, TrendingUp, Percent, ChevronRight, CreditCard, Receipt,
} from "lucide-react";

type ServiceTier = {
  name: string;
  price: string;
  unit: string;
  desc: string;
  includes: string[];
  highlight?: boolean;
};

type Service = {
  id: string;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  desc: string;
  tiers: ServiceTier[];
  color: string;
  borderColor: string;
  iconBg: string;
  iconColor: string;
  accentColor: string;
  badgeBg: string;
  popular: boolean;
};

const services: Service[] = [
  {
    id: "estimating",
    icon: <HardHat className="w-7 h-7" />,
    title: "Millwork Estimating",
    subtitle: "Complete bid-ready packages",
    desc: "Detailed takeoffs, material breakdowns, labor estimates, and complete bid packages by certified millwork estimators.",
    tiers: [
      {
        name: "Basic Takeoff",
        price: "$499",
        unit: "per project",
        desc: "For small residential or single-room scopes",
        includes: ["Material takeoff", "Quantity schedule", "1 revision round", "3-day delivery"],
      },
      {
        name: "Full Estimate",
        price: "$1,299",
        unit: "per project",
        desc: "Complete bid package for commercial projects",
        includes: ["Material + labor takeoff", "Bid-ready package", "Value engineering", "2 revision rounds", "5-day delivery"],
        highlight: true,
      },
      {
        name: "Enterprise",
        price: "Custom",
        unit: "quote",
        desc: "Multi-phase or large-scale projects",
        includes: ["Full scope analysis", "Phased pricing", "Dedicated estimator", "Unlimited revisions", "Priority delivery"],
      },
    ],
    color: "from-emerald-500/20 to-emerald-600/5",
    borderColor: "border-emerald-500/20",
    iconBg: "bg-emerald-500/15",
    iconColor: "text-emerald-400",
    accentColor: "text-emerald-400",
    badgeBg: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
    popular: true,
  },
  {
    id: "drafting",
    icon: <PenTool className="w-7 h-7" />,
    title: "Millwork Drafting",
    subtitle: "Production-ready shop drawings",
    desc: "CAD drawings, shop details, section views, and fabrication-ready documentation from experienced millwork drafters.",
    tiers: [
      {
        name: "Detail Drawings",
        price: "$349",
        unit: "per sheet",
        desc: "Individual shop drawings or details",
        includes: ["Single detail sheet", "Section views", "1 revision", "4-day delivery"],
      },
      {
        name: "Drawing Set",
        price: "$1,899",
        unit: "per set",
        desc: "Complete shop drawing package",
        includes: ["Full drawing set", "Cut lists & schedules", "Assembly details", "2 revisions", "7-day delivery"],
        highlight: true,
      },
      {
        name: "Full Project",
        price: "Custom",
        unit: "quote",
        desc: "End-to-end drafting for entire projects",
        includes: ["All shop drawings", "Coordination drawings", "Dedicated drafter", "Unlimited revisions", "Priority support"],
      },
    ],
    color: "from-sky-500/20 to-sky-600/5",
    borderColor: "border-sky-500/20",
    iconBg: "bg-sky-500/15",
    iconColor: "text-sky-400",
    accentColor: "text-sky-400",
    badgeBg: "bg-sky-500/15 text-sky-400 border-sky-500/25",
    popular: true,
  },
  {
    id: "fabrication",
    icon: <Hammer className="w-7 h-7" />,
    title: "Millwork Fabrication",
    subtitle: "Custom-built to your spec",
    desc: "Custom cabinetry, casework, architectural panels, and specialty wood products manufactured to exact specifications.",
    tiers: [
      {
        name: "Standard Build",
        price: "From $2,500",
        unit: "per unit",
        desc: "Stock materials with standard finishes",
        includes: ["Standard wood species", "Factory finish", "Quality inspection", "Crating included"],
      },
      {
        name: "Custom Build",
        price: "From $5,000",
        unit: "per unit",
        desc: "Premium materials with custom specs",
        includes: ["Premium wood species", "Custom finish matching", "Shop drawings included", "Shipping & crating"],
        highlight: true,
      },
      {
        name: "Full Production",
        price: "Custom",
        unit: "quote",
        desc: "Large-scale manufacturing runs",
        includes: ["All species & finishes", "Prototype approval", "Phased production", "Delivery coordination", "Install support"],
      },
    ],
    color: "from-orange-500/20 to-orange-600/5",
    borderColor: "border-orange-500/20",
    iconBg: "bg-orange-500/15",
    iconColor: "text-orange-400",
    accentColor: "text-orange-400",
    badgeBg: "bg-orange-500/15 text-orange-400 border-orange-500/25",
    popular: false,
  },
  {
    id: "finishing",
    icon: <PaintBucket className="w-7 h-7" />,
    title: "Finishing & Coating",
    subtitle: "Staining, lacquer & specialty finishes",
    desc: "Professional finishing services — staining, lacquer, paint, or specialty coatings matched to any sample or specification.",
    tiers: [
      {
        name: "Standard Finish",
        price: "From $800",
        unit: "per project",
        desc: "Catalog stains and clear coats",
        includes: ["Standard stain/clear coat", "2 coat system", "Sample approval", "1-week turnaround"],
      },
      {
        name: "Custom Match",
        price: "From $1,500",
        unit: "per project",
        desc: "Color matching to any sample or spec",
        includes: ["Custom color match", "Multi-step system", "Touch-up kit", "Sample sign-off", "2-week turnaround"],
        highlight: true,
      },
      {
        name: "Specialty",
        price: "Custom",
        unit: "quote",
        desc: "High-performance or decorative finishes",
        includes: ["Lacquer / conversion varnish", "Metallic or faux finishes", "High-durability coatings", "Lab-tested formula"],
      },
    ],
    color: "from-pink-500/20 to-pink-600/5",
    borderColor: "border-pink-500/20",
    iconBg: "bg-pink-500/15",
    iconColor: "text-pink-400",
    accentColor: "text-pink-400",
    badgeBg: "bg-pink-500/15 text-pink-400 border-pink-500/25",
    popular: false,
  },
  {
    id: "installation",
    icon: <Warehouse className="w-7 h-7" />,
    title: "Millwork Installation",
    subtitle: "Professional on-site crews",
    desc: "Skilled install teams for commercial and residential projects. Coordinated scheduling, clean installs, punch list completion.",
    tiers: [
      {
        name: "Day Rate",
        price: "$850",
        unit: "per day / 2-man crew",
        desc: "For small installs or punch lists",
        includes: ["2-person crew", "Basic tools & hardware", "8-hour day", "Clean-up included"],
      },
      {
        name: "Project Rate",
        price: "From $3,500",
        unit: "per project",
        desc: "Full-scope residential or commercial",
        includes: ["Site survey", "Crew sizing", "Scheduled install", "Punch list completion", "Post-install walkthrough"],
        highlight: true,
      },
      {
        name: "Multi-Phase",
        price: "Custom",
        unit: "quote",
        desc: "Large commercial or phased rollouts",
        includes: ["Dedicated foreman", "Phased scheduling", "GC coordination", "Warranty service", "Progress reporting"],
      },
    ],
    color: "from-teal-500/20 to-teal-600/5",
    borderColor: "border-teal-500/20",
    iconBg: "bg-teal-500/15",
    iconColor: "text-teal-400",
    accentColor: "text-teal-400",
    badgeBg: "bg-teal-500/15 text-teal-400 border-teal-500/25",
    popular: false,
  },
];

const stats = [
  { value: "$12M+", label: "Services Sold", icon: <DollarSign className="w-5 h-5" /> },
  { value: "2,400+", label: "Projects Delivered", icon: <Package className="w-5 h-5" /> },
  { value: "98%", label: "Client Satisfaction", icon: <Star className="w-5 h-5" /> },
  { value: "48hr", label: "Avg First Response", icon: <Clock className="w-5 h-5" /> },
];

const guarantees = [
  { icon: <Shield className="w-5 h-5" />, title: "Money-Back Guarantee", desc: "Not satisfied? Get a full refund within 7 days of delivery — no questions asked." },
  { icon: <BadgeCheck className="w-5 h-5" />, title: "Revision Rounds Included", desc: "Every package includes revision rounds so you get exactly what you need." },
  { icon: <Lock className="w-5 h-5" />, title: "Secure Payments", desc: "Pay securely through our platform. Funds are held until you approve the deliverables." },
  { icon: <Headphones className="w-5 h-5" />, title: "Dedicated Project Manager", desc: "A Bidally PM oversees your project from kickoff to final sign-off." },
  { icon: <Globe className="w-5 h-5" />, title: "Nationwide Delivery", desc: "Physical products shipped anywhere in North America with full tracking." },
  { icon: <Award className="w-5 h-5" />, title: "Certified Professionals", desc: "Every provider is AWI/WI certified and background-verified by our team." },
];

export default function Marketplace() {
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [expandedService, setExpandedService] = useState<string | null>(null);

  const filteredServices = activeFilter === "all"
    ? services
    : services.filter(s => s.id === activeFilter);

  return (
    <>
      <Header />
      <div className="min-h-screen bg-[#040d04]">
        <SEOHead
          title="Marketplace — Buy Millwork Services | Bidally AI"
          description="Buy millwork estimating, drafting, fabrication, finishing, and installation services. Fixed pricing, guaranteed quality, delivered by vetted professionals."
        />

        <div className="relative overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-0 left-1/4 w-[800px] h-[400px] bg-secondary/[0.04] rounded-full blur-[150px]" />
            <div className="absolute top-20 right-1/4 w-[600px] h-[300px] bg-emerald-500/[0.03] rounded-full blur-[120px]" />
          </div>

          <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-10 relative">
            <div className="text-center max-w-4xl mx-auto">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary/10 border border-secondary/20 mb-6">
                <Tag className="w-3.5 h-3.5 text-secondary" />
                <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-secondary font-semibold">
                  Bidally AI Marketplace
                </span>
              </div>

              <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-white leading-[1.1] mb-6">
                Buy Millwork Services.{" "}
                <br className="hidden md:block" />
                <span className="text-secondary italic">Delivered by Experts.</span>
              </h1>

              <p className="text-lg text-white/50 max-w-2xl mx-auto mb-4 leading-relaxed">
                Fixed pricing. Guaranteed quality. Choose a service, pick your package, and we deliver — backed by certified millwork professionals and managed by the Bidally team.
              </p>

              <div className="flex items-center justify-center gap-4 text-sm text-white/30 mb-10">
                <span className="flex items-center gap-1.5"><CreditCard className="w-3.5 h-3.5" /> Secure checkout</span>
                <span className="text-white/10">|</span>
                <span className="flex items-center gap-1.5"><Shield className="w-3.5 h-3.5" /> Money-back guarantee</span>
                <span className="text-white/10">|</span>
                <span className="flex items-center gap-1.5"><Receipt className="w-3.5 h-3.5" /> Pay on approval</span>
              </div>

              <div className="flex items-center justify-center gap-2 flex-wrap">
                <button
                  onClick={() => { setActiveFilter("all"); setExpandedService(null); }}
                  className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all ${
                    activeFilter === "all"
                      ? "bg-secondary/20 text-secondary border border-secondary/30"
                      : "bg-white/[0.04] text-white/50 border border-white/[0.06] hover:bg-white/[0.06] hover:text-white/70"
                  }`}
                >
                  All Services
                </button>
                {services.map((svc) => (
                  <button
                    key={svc.id}
                    onClick={() => { setActiveFilter(svc.id); setExpandedService(svc.id); }}
                    className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all ${
                      activeFilter === svc.id
                        ? "bg-secondary/20 text-secondary border border-secondary/30"
                        : "bg-white/[0.04] text-white/50 border border-white/[0.06] hover:bg-white/[0.06] hover:text-white/70"
                    }`}
                  >
                    {svc.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="space-y-8">
            {filteredServices.map((svc) => {
              const isExpanded = expandedService === svc.id || activeFilter !== "all";

              return (
                <div key={svc.id} className={`rounded-2xl border ${svc.borderColor} bg-gradient-to-b ${svc.color} overflow-hidden transition-all duration-300`}>
                  <button
                    onClick={() => setExpandedService(expandedService === svc.id ? null : svc.id)}
                    className="w-full p-6 flex items-center gap-5 text-left hover:bg-white/[0.02] transition-colors"
                  >
                    <div className={`w-14 h-14 rounded-2xl ${svc.iconBg} ${svc.iconColor} flex items-center justify-center flex-shrink-0`}>
                      {svc.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <h2 className="text-xl font-display font-bold text-white">{svc.title}</h2>
                        {svc.popular && (
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${svc.badgeBg}`}>
                            Best Seller
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-white/40">{svc.desc}</p>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="text-sm text-white/30">From <span className="text-secondary font-bold text-lg">{svc.tiers[0].price}</span></span>
                      <ChevronRight className={`w-5 h-5 text-white/30 transition-transform duration-200 ${isExpanded ? "rotate-90" : ""}`} />
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-6 pb-6">
                      <div className="border-t border-white/[0.06] pt-6">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {svc.tiers.map((tier) => (
                            <div
                              key={tier.name}
                              className={`relative rounded-xl p-5 transition-all ${
                                tier.highlight
                                  ? "bg-secondary/[0.08] border-2 border-secondary/30 shadow-lg shadow-secondary/5"
                                  : "bg-white/[0.02] border border-white/[0.06]"
                              }`}
                            >
                              {tier.highlight && (
                                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-secondary text-[#0a200a] text-[10px] font-bold uppercase tracking-wider">
                                  Most Popular
                                </div>
                              )}

                              <h4 className="text-sm font-bold text-white mb-1">{tier.name}</h4>
                              <div className="flex items-baseline gap-1 mb-1">
                                <span className={`text-2xl font-display font-bold ${tier.highlight ? "text-secondary" : "text-white"}`}>
                                  {tier.price}
                                </span>
                                <span className="text-xs text-white/30">/ {tier.unit}</span>
                              </div>
                              <p className="text-xs text-white/35 mb-4">{tier.desc}</p>

                              <div className="space-y-2 mb-5">
                                {tier.includes.map((item) => (
                                  <div key={item} className="flex items-center gap-2">
                                    <CheckCircle2 className={`w-3.5 h-3.5 flex-shrink-0 ${tier.highlight ? "text-secondary/70" : "text-secondary/50"}`} />
                                    <span className="text-xs text-white/50">{item}</span>
                                  </div>
                                ))}
                              </div>

                              <Link
                                href="/meeting"
                                className={`flex items-center justify-center gap-2 w-full py-2.5 rounded-lg text-sm font-semibold transition-all ${
                                  tier.highlight
                                    ? "bg-secondary text-[#0a200a] hover:bg-secondary/90 hover:scale-[1.02]"
                                    : "bg-white/[0.06] border border-white/[0.08] text-white hover:bg-white/[0.1]"
                                }`}
                              >
                                <ShoppingCart className="w-4 h-4" />
                                {tier.price === "Custom" ? "Get a Quote" : "Buy Now"}
                              </Link>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="border-t border-white/[0.04] bg-white/[0.01]">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {stats.map((stat) => (
                <div key={stat.label} className="text-center">
                  <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center mx-auto mb-4 text-secondary">
                    {stat.icon}
                  </div>
                  <div className="text-3xl font-display font-bold text-white mb-1">{stat.value}</div>
                  <div className="text-xs text-white/40 uppercase tracking-wider font-medium">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.04]">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">
                Buy With Confidence
              </h2>
              <p className="text-white/40 max-w-lg mx-auto">
                Every purchase is backed by our satisfaction guarantee and managed end-to-end by the Bidally team.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {guarantees.map((item) => (
                <div key={item.title} className="flex items-start gap-4 p-5 rounded-xl bg-white/[0.02] border border-white/[0.05]">
                  <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center">
                    {item.icon}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white mb-1">{item.title}</h4>
                    <p className="text-xs text-white/35 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.04]">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="relative rounded-3xl overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-secondary/10 via-secondary/5 to-emerald-500/10" />
              <div className="absolute inset-0 border border-secondary/15 rounded-3xl" />
              <div className="relative p-10 md:p-16">
                <div className="flex flex-col lg:flex-row items-center gap-10">
                  <div className="flex-1 text-center lg:text-left">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/15 border border-secondary/25 mb-4">
                      <Percent className="w-3.5 h-3.5 text-secondary" />
                      <span className="text-[10px] font-semibold text-secondary uppercase tracking-wider">Volume Discount</span>
                    </div>
                    <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">
                      Need Multiple Services?
                    </h2>
                    <p className="text-white/50 max-w-lg mb-2">
                      Bundle estimating, drafting, fabrication, and installation into one project — and save 15–25% compared to ordering separately.
                    </p>
                    <p className="text-sm text-secondary/70 font-medium">
                      Talk to our sales team to build a custom package for your project.
                    </p>
                  </div>
                  <div className="flex flex-col gap-3">
                    <Link
                      href="/meeting"
                      className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-secondary text-[#0a200a] font-bold text-sm hover:bg-secondary/90 transition-all hover:scale-105 shadow-lg shadow-secondary/20"
                    >
                      <CalendarDays className="w-4 h-4" />
                      Get a Custom Quote
                    </Link>
                    <a
                      href="tel:+15125476984"
                      className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full bg-white/[0.06] border border-white/[0.1] text-white font-semibold text-sm hover:bg-white/[0.1] transition-all"
                    >
                      <Phone className="w-4 h-4" />
                      (512) 547-6984
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.04] bg-white/[0.01]">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Sparkles className="w-4 h-4 text-secondary" />
                <span className="text-sm text-white/40">
                  Are you a millwork professional looking for work?
                </span>
              </div>
              <Link
                href="/millwork-estimator"
                className="inline-flex items-center gap-2 text-sm font-semibold text-secondary hover:text-secondary/80 transition-colors"
              >
                <HardHat className="w-4 h-4" />
                Join Our Provider Network
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
