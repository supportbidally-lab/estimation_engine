import { useState } from "react";
import { Link } from "wouter";
import { SEOHead } from "@/components/seo/SEOHead";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  HardHat, PenTool, Hammer, PaintBucket, Warehouse, ArrowRight,
  Search, Star, MapPin, Shield, Users, TrendingUp, CheckCircle2,
  Sparkles, Building2, Award, Clock, Zap, ChevronRight, Filter,
  BadgeCheck, Globe, Phone, Briefcase, Target,
} from "lucide-react";

const serviceCategories = [
  {
    id: "estimator",
    icon: <HardHat className="w-8 h-8" />,
    title: "Millwork Estimator",
    tagline: "Expert cost estimation for every project",
    desc: "Connect with certified millwork estimators who deliver accurate takeoffs, bid packages, and cost analysis for commercial and residential projects.",
    stats: { providers: "120+", avgRating: "4.9", completed: "2,400+" },
    color: "from-emerald-500/20 to-emerald-600/5",
    borderColor: "border-emerald-500/20",
    iconBg: "bg-emerald-500/15",
    iconColor: "text-emerald-400",
    accentColor: "text-emerald-400",
    href: "/millwork-estimator",
    featured: true,
  },
  {
    id: "drafter",
    icon: <PenTool className="w-8 h-8" />,
    title: "Millwork Drafter",
    tagline: "Precision CAD & shop drawings",
    desc: "Find skilled CAD drafters specializing in millwork shop drawings, detailed sections, and production-ready documentation for fabrication.",
    stats: { providers: "85+", avgRating: "4.8", completed: "1,800+" },
    color: "from-sky-500/20 to-sky-600/5",
    borderColor: "border-sky-500/20",
    iconBg: "bg-sky-500/15",
    iconColor: "text-sky-400",
    accentColor: "text-sky-400",
    href: "/millwork-estimator",
    featured: true,
  },
  {
    id: "fabrication",
    icon: <Hammer className="w-8 h-8" />,
    title: "Millwork Fabrication",
    tagline: "Custom manufacturing on demand",
    desc: "Access certified fabrication shops equipped for custom cabinetry, casework, architectural millwork, and specialty wood products.",
    stats: { providers: "65+", avgRating: "4.7", completed: "950+" },
    color: "from-orange-500/20 to-orange-600/5",
    borderColor: "border-orange-500/20",
    iconBg: "bg-orange-500/15",
    iconColor: "text-orange-400",
    accentColor: "text-orange-400",
    href: "/millwork-estimator",
    featured: false,
  },
  {
    id: "finishing",
    icon: <PaintBucket className="w-8 h-8" />,
    title: "Finishing & Coating",
    tagline: "Perfect finish every time",
    desc: "Staining, lacquer, paint, and specialty finish services. Connect with finishing experts who match any spec or sample.",
    stats: { providers: "45+", avgRating: "4.8", completed: "720+" },
    color: "from-pink-500/20 to-pink-600/5",
    borderColor: "border-pink-500/20",
    iconBg: "bg-pink-500/15",
    iconColor: "text-pink-400",
    accentColor: "text-pink-400",
    href: "/millwork-estimator",
    featured: false,
  },
  {
    id: "installation",
    icon: <Warehouse className="w-8 h-8" />,
    title: "Installation Services",
    tagline: "Reliable install crews nationwide",
    desc: "Skilled millwork installers for commercial and residential projects. Vetted teams ready for on-site coordination and quality installs.",
    stats: { providers: "90+", avgRating: "4.6", completed: "1,500+" },
    color: "from-teal-500/20 to-teal-600/5",
    borderColor: "border-teal-500/20",
    iconBg: "bg-teal-500/15",
    iconColor: "text-teal-400",
    accentColor: "text-teal-400",
    href: "/millwork-estimator",
    featured: false,
  },
];

const platformStats = [
  { value: "400+", label: "Verified Professionals", icon: <Users className="w-5 h-5" /> },
  { value: "7,300+", label: "Projects Completed", icon: <Building2 className="w-5 h-5" /> },
  { value: "4.8", label: "Average Rating", icon: <Star className="w-5 h-5" /> },
  { value: "24hr", label: "Avg Match Time", icon: <Clock className="w-5 h-5" /> },
];

const howItWorks = [
  {
    step: "01",
    title: "Post Your Project",
    desc: "Describe your millwork project, upload drawings, and specify your requirements and timeline.",
    icon: <Briefcase className="w-6 h-6" />,
  },
  {
    step: "02",
    title: "Get Matched",
    desc: "Our team reviews your project and matches you with pre-vetted professionals based on expertise and availability.",
    icon: <Target className="w-6 h-6" />,
  },
  {
    step: "03",
    title: "Review & Select",
    desc: "Compare proposals, review portfolios and ratings, then select the best fit for your project.",
    icon: <CheckCircle2 className="w-6 h-6" />,
  },
  {
    step: "04",
    title: "Get It Done",
    desc: "Work directly with your matched professional. Track progress, communicate, and approve deliverables — all in one place.",
    icon: <Zap className="w-6 h-6" />,
  },
];

const trustBadges = [
  { icon: <Shield className="w-5 h-5" />, label: "Vetted Professionals", desc: "Every provider is background-checked and portfolio-reviewed" },
  { icon: <BadgeCheck className="w-5 h-5" />, label: "Quality Guaranteed", desc: "Satisfaction guarantee on every project delivered" },
  { icon: <Globe className="w-5 h-5" />, label: "Nationwide Coverage", desc: "Professionals available across North America" },
  { icon: <Award className="w-5 h-5" />, label: "Industry Certified", desc: "AWI, WI, and OSHA certified professionals" },
];

export default function Marketplace() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<string>("all");

  const filteredCategories = activeFilter === "all"
    ? serviceCategories
    : serviceCategories.filter(c => c.id === activeFilter);

  return (
    <>
      <Header />
      <div className="min-h-screen bg-[#040d04]">
        <SEOHead
          title="Marketplace | Bidally AI"
          description="The Bidally AI Marketplace — connect with vetted millwork estimators, drafters, fabricators, finishing specialists, and installers. One platform for every millwork service."
        />

        <div className="relative overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-0 left-1/4 w-[800px] h-[400px] bg-secondary/[0.04] rounded-full blur-[150px]" />
            <div className="absolute top-20 right-1/4 w-[600px] h-[300px] bg-emerald-500/[0.03] rounded-full blur-[120px]" />
          </div>

          <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12 relative">
            <div className="text-center max-w-4xl mx-auto">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary/10 border border-secondary/20 mb-6">
                <Sparkles className="w-3.5 h-3.5 text-secondary" />
                <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-secondary font-semibold">
                  Bidally AI Marketplace
                </span>
              </div>

              <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-white leading-[1.1] mb-6">
                Every Millwork Service.{" "}
                <span className="text-secondary italic">One Platform.</span>
              </h1>

              <p className="text-lg text-white/50 max-w-2xl mx-auto mb-10 leading-relaxed">
                From estimation to installation — connect with pre-vetted millwork professionals
                who deliver quality work on time and on budget.
              </p>

              <div className="relative max-w-xl mx-auto mb-8">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
                <input
                  type="text"
                  placeholder="Search services, skills, or specialties..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white/[0.04] border border-white/[0.08] text-white placeholder:text-white/30 focus:outline-none focus:border-secondary/40 focus:bg-white/[0.06] transition-all text-sm"
                />
              </div>

              <div className="flex items-center justify-center gap-2 flex-wrap">
                <button
                  onClick={() => setActiveFilter("all")}
                  className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all ${
                    activeFilter === "all"
                      ? "bg-secondary/20 text-secondary border border-secondary/30"
                      : "bg-white/[0.04] text-white/50 border border-white/[0.06] hover:bg-white/[0.06] hover:text-white/70"
                  }`}
                >
                  All Services
                </button>
                {serviceCategories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveFilter(cat.id)}
                    className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                      activeFilter === cat.id
                        ? "bg-secondary/20 text-secondary border border-secondary/30"
                        : "bg-white/[0.04] text-white/50 border border-white/[0.06] hover:bg-white/[0.06] hover:text-white/70"
                    }`}
                  >
                    {cat.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredCategories.map((cat) => (
              <Link
                key={cat.id}
                href={cat.href}
                className={`group relative rounded-2xl border ${cat.borderColor} bg-gradient-to-b ${cat.color} p-6 transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl hover:shadow-black/30`}
              >
                {cat.featured && (
                  <div className="absolute top-4 right-4 px-2.5 py-1 rounded-full bg-secondary/15 border border-secondary/25">
                    <span className="text-[10px] font-semibold text-secondary uppercase tracking-wider">Featured</span>
                  </div>
                )}

                <div className={`w-16 h-16 rounded-2xl ${cat.iconBg} ${cat.iconColor} flex items-center justify-center mb-5`}>
                  {cat.icon}
                </div>

                <h3 className="text-xl font-display font-bold text-white mb-1 group-hover:text-secondary transition-colors">
                  {cat.title}
                </h3>
                <p className={`text-sm font-medium ${cat.accentColor} mb-3`}>{cat.tagline}</p>
                <p className="text-sm text-white/40 leading-relaxed mb-6">{cat.desc}</p>

                <div className="flex items-center gap-4 mb-5">
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-white/30" />
                    <span className="text-xs text-white/50">{cat.stats.providers} pros</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-yellow-400/70" />
                    <span className="text-xs text-white/50">{cat.stats.avgRating}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-white/30" />
                    <span className="text-xs text-white/50">{cat.stats.completed} done</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-sm font-semibold text-secondary group-hover:gap-3 transition-all">
                  Browse Providers <ArrowRight className="w-4 h-4" />
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="border-t border-white/[0.04]">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {platformStats.map((stat) => (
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
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="text-center mb-14">
              <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">
                How the Marketplace Works
              </h2>
              <p className="text-white/40 max-w-lg mx-auto">
                From project posting to final delivery — a streamlined process designed for the millwork industry.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {howItWorks.map((step, i) => (
                <div key={step.step} className="relative">
                  {i < howItWorks.length - 1 && (
                    <div className="hidden lg:block absolute top-10 left-[60%] w-[80%] h-px bg-gradient-to-r from-white/10 to-transparent" />
                  )}
                  <div className="text-5xl font-display font-bold text-secondary/15 mb-3">{step.step}</div>
                  <div className="w-12 h-12 rounded-xl bg-secondary/10 border border-secondary/15 flex items-center justify-center text-secondary mb-4">
                    {step.icon}
                  </div>
                  <h3 className="text-lg font-display font-bold text-white mb-2">{step.title}</h3>
                  <p className="text-sm text-white/40 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.04]">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {trustBadges.map((badge) => (
                <div key={badge.label} className="flex items-start gap-4 p-5 rounded-xl bg-white/[0.02] border border-white/[0.05]">
                  <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center">
                    {badge.icon}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white mb-1">{badge.label}</h4>
                    <p className="text-xs text-white/35 leading-relaxed">{badge.desc}</p>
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
              <div className="relative p-10 md:p-16 text-center">
                <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">
                  Ready to Join the Network?
                </h2>
                <p className="text-white/50 max-w-lg mx-auto mb-8">
                  Whether you're a millwork professional looking for projects or a GC looking for talent — Bidally AI connects the right people to the right jobs.
                </p>
                <div className="flex items-center justify-center gap-4 flex-wrap">
                  <Link
                    href="/millwork-estimator"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-secondary text-[#0a200a] font-semibold text-sm hover:bg-secondary/90 transition-all hover:scale-105"
                  >
                    <HardHat className="w-4 h-4" />
                    Join as a Professional
                  </Link>
                  <Link
                    href="/meeting"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/[0.06] border border-white/[0.1] text-white font-semibold text-sm hover:bg-white/[0.1] transition-all"
                  >
                    <Phone className="w-4 h-4" />
                    Talk to Our Team
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
