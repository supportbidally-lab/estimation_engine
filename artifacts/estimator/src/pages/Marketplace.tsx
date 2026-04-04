import { useState } from "react";
import { Link } from "wouter";
import { SEOHead } from "@/components/seo/SEOHead";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  HardHat, PenTool, Hammer, PaintBucket, Warehouse, ArrowRight,
  Search, Shield, CheckCircle2, Sparkles, Building2, Clock, Zap,
  BadgeCheck, Globe, Phone, ShoppingCart, Package, FileText,
  Award, DollarSign, Star, CalendarDays, Headphones, Lock,
} from "lucide-react";

const services = [
  {
    id: "estimating",
    icon: <HardHat className="w-7 h-7" />,
    title: "Millwork Estimating",
    tagline: "Accurate cost estimates for any millwork project",
    desc: "Get detailed takeoffs, material breakdowns, labor estimates, and complete bid packages prepared by certified millwork estimators.",
    deliverables: ["Full material takeoff", "Labor cost analysis", "Bid-ready package", "Value engineering options"],
    turnaround: "3–5 business days",
    startingAt: "Contact for quote",
    color: "from-emerald-500/20 to-emerald-600/5",
    borderColor: "border-emerald-500/20 hover:border-emerald-500/40",
    iconBg: "bg-emerald-500/15",
    iconColor: "text-emerald-400",
    accentColor: "text-emerald-400",
    popular: true,
  },
  {
    id: "drafting",
    icon: <PenTool className="w-7 h-7" />,
    title: "Millwork Drafting",
    tagline: "Production-ready shop drawings & CAD",
    desc: "Get precise CAD drawings, shop details, section views, and fabrication-ready documentation from experienced millwork drafters.",
    deliverables: ["Shop drawings", "Section details", "Cut lists & schedules", "Revision rounds included"],
    turnaround: "5–7 business days",
    startingAt: "Contact for quote",
    color: "from-sky-500/20 to-sky-600/5",
    borderColor: "border-sky-500/20 hover:border-sky-500/40",
    iconBg: "bg-sky-500/15",
    iconColor: "text-sky-400",
    accentColor: "text-sky-400",
    popular: true,
  },
  {
    id: "fabrication",
    icon: <Hammer className="w-7 h-7" />,
    title: "Millwork Fabrication",
    tagline: "Custom-built millwork to spec",
    desc: "Order custom cabinetry, casework, architectural panels, and specialty wood products manufactured to your exact specifications.",
    deliverables: ["Custom millwork to spec", "Material sourcing", "Quality inspections", "Crating & shipping"],
    turnaround: "2–6 weeks",
    startingAt: "Contact for quote",
    color: "from-orange-500/20 to-orange-600/5",
    borderColor: "border-orange-500/20 hover:border-orange-500/40",
    iconBg: "bg-orange-500/15",
    iconColor: "text-orange-400",
    accentColor: "text-orange-400",
    popular: false,
  },
  {
    id: "finishing",
    icon: <PaintBucket className="w-7 h-7" />,
    title: "Finishing & Coating",
    tagline: "Staining, lacquer & specialty finishes",
    desc: "Order professional finishing services — staining, lacquer, paint, or specialty coatings matched to any sample or specification.",
    deliverables: ["Color matching", "Sample approval", "Full finishing", "Touch-up kit included"],
    turnaround: "1–3 weeks",
    startingAt: "Contact for quote",
    color: "from-pink-500/20 to-pink-600/5",
    borderColor: "border-pink-500/20 hover:border-pink-500/40",
    iconBg: "bg-pink-500/15",
    iconColor: "text-pink-400",
    accentColor: "text-pink-400",
    popular: false,
  },
  {
    id: "installation",
    icon: <Warehouse className="w-7 h-7" />,
    title: "Millwork Installation",
    tagline: "Professional on-site install crews",
    desc: "Book skilled millwork installation teams for commercial and residential projects. Coordinated scheduling, clean installs, and punch list completion.",
    deliverables: ["Site survey", "Scheduled install", "Punch list completion", "Post-install walkthrough"],
    turnaround: "Scheduled per project",
    startingAt: "Contact for quote",
    color: "from-teal-500/20 to-teal-600/5",
    borderColor: "border-teal-500/20 hover:border-teal-500/40",
    iconBg: "bg-teal-500/15",
    iconColor: "text-teal-400",
    accentColor: "text-teal-400",
    popular: false,
  },
];

const howItWorks = [
  {
    step: "01",
    title: "Choose a Service",
    desc: "Browse our millwork service categories and select what you need for your project.",
    icon: <ShoppingCart className="w-6 h-6" />,
  },
  {
    step: "02",
    title: "Submit Your Request",
    desc: "Upload your drawings, describe your scope, and specify your timeline and budget.",
    icon: <FileText className="w-6 h-6" />,
  },
  {
    step: "03",
    title: "We Assign the Best Fit",
    desc: "The Bidally team reviews your project and assigns the ideal professional from our vetted network.",
    icon: <CheckCircle2 className="w-6 h-6" />,
  },
  {
    step: "04",
    title: "Receive Your Deliverables",
    desc: "Get quality work delivered on time. Review, request revisions, and approve — all managed by Bidally.",
    icon: <Package className="w-6 h-6" />,
  },
];

const whyBidally = [
  { icon: <Shield className="w-5 h-5" />, title: "Vetted Network", desc: "Every professional is background-checked, portfolio-reviewed, and industry-certified" },
  { icon: <Lock className="w-5 h-5" />, title: "We Handle Matching", desc: "No browsing profiles — we assign the best professional for your specific project" },
  { icon: <Headphones className="w-5 h-5" />, title: "Managed Service", desc: "Bidally oversees the entire engagement from kickoff to final delivery" },
  { icon: <BadgeCheck className="w-5 h-5" />, title: "Quality Guaranteed", desc: "Satisfaction guarantee with revision rounds built into every service" },
  { icon: <Globe className="w-5 h-5" />, title: "Nationwide Coverage", desc: "Access professionals across North America for any project size" },
  { icon: <Award className="w-5 h-5" />, title: "Industry Expertise", desc: "AWI, WI, and OSHA certified professionals specializing in millwork" },
];

export default function Marketplace() {
  const [activeFilter, setActiveFilter] = useState<string>("all");

  const filteredServices = activeFilter === "all"
    ? services
    : services.filter(s => s.id === activeFilter);

  return (
    <>
      <Header />
      <div className="min-h-screen bg-[#040d04]">
        <SEOHead
          title="Marketplace | Bidally AI"
          description="Order millwork services from Bidally AI — estimating, drafting, fabrication, finishing, and installation. We match you with the best professionals."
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
                Order Millwork Services.{" "}
                <br className="hidden md:block" />
                <span className="text-secondary italic">We Handle the Rest.</span>
              </h1>

              <p className="text-lg text-white/50 max-w-2xl mx-auto mb-10 leading-relaxed">
                From estimating to installation — choose the service you need, submit your project,
                and our team assigns the perfect professional. No searching, no guesswork.
              </p>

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
                {services.map((svc) => (
                  <button
                    key={svc.id}
                    onClick={() => setActiveFilter(svc.id)}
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
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredServices.map((svc) => (
              <div
                key={svc.id}
                className={`group relative rounded-2xl border ${svc.borderColor} bg-gradient-to-b ${svc.color} p-6 transition-all duration-300`}
              >
                {svc.popular && (
                  <div className="absolute top-4 right-4 px-2.5 py-1 rounded-full bg-secondary/15 border border-secondary/25">
                    <span className="text-[10px] font-semibold text-secondary uppercase tracking-wider">Popular</span>
                  </div>
                )}

                <div className={`w-14 h-14 rounded-2xl ${svc.iconBg} ${svc.iconColor} flex items-center justify-center mb-5`}>
                  {svc.icon}
                </div>

                <h3 className="text-xl font-display font-bold text-white mb-1">
                  {svc.title}
                </h3>
                <p className={`text-sm font-medium ${svc.accentColor} mb-3`}>{svc.tagline}</p>
                <p className="text-sm text-white/40 leading-relaxed mb-5">{svc.desc}</p>

                <div className="mb-5">
                  <div className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/25 mb-2">What you get</div>
                  <div className="space-y-1.5">
                    {svc.deliverables.map((d) => (
                      <div key={d} className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-secondary/60 flex-shrink-0" />
                        <span className="text-xs text-white/50">{d}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-4 mb-5 pt-4 border-t border-white/[0.06]">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-white/25" />
                    <span className="text-xs text-white/40">{svc.turnaround}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <DollarSign className="w-3.5 h-3.5 text-white/25" />
                    <span className="text-xs text-white/40">{svc.startingAt}</span>
                  </div>
                </div>

                <Link
                  href="/meeting"
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-secondary/15 border border-secondary/25 text-secondary text-sm font-semibold hover:bg-secondary/25 transition-all group-hover:bg-secondary/20"
                >
                  <ShoppingCart className="w-4 h-4" />
                  Request This Service
                </Link>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-white/[0.04]">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="text-center mb-14">
              <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">
                How It Works
              </h2>
              <p className="text-white/40 max-w-lg mx-auto">
                You order the service — we assign the right professional and manage everything from start to finish.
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
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">
                Why Order Through Bidally?
              </h2>
              <p className="text-white/40 max-w-lg mx-auto">
                We're not a freelancer marketplace — we're a managed service. You get the work done right, guaranteed.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {whyBidally.map((item) => (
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
              <div className="relative p-10 md:p-16 text-center">
                <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">
                  Need a Custom Scope?
                </h2>
                <p className="text-white/50 max-w-lg mx-auto mb-8">
                  For large-scale or multi-trade projects, talk to our team directly. We'll build a custom service package tailored to your needs.
                </p>
                <div className="flex items-center justify-center gap-4 flex-wrap">
                  <Link
                    href="/meeting"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-secondary text-[#0a200a] font-semibold text-sm hover:bg-secondary/90 transition-all hover:scale-105"
                  >
                    <CalendarDays className="w-4 h-4" />
                    Book a Consultation
                  </Link>
                  <a
                    href="tel:+15125476984"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/[0.06] border border-white/[0.1] text-white font-semibold text-sm hover:bg-white/[0.1] transition-all"
                  >
                    <Phone className="w-4 h-4" />
                    (512) 547-6984
                  </a>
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
                  Are you a millwork professional?
                </span>
              </div>
              <Link
                href="/millwork-estimator"
                className="inline-flex items-center gap-2 text-sm font-semibold text-secondary hover:text-secondary/80 transition-colors"
              >
                <HardHat className="w-4 h-4" />
                Join Our Network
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
