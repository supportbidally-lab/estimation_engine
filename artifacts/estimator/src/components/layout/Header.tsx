import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import {
  Phone, Mail, BookOpen, User, LogOut, Loader2, BarChart3,
  ChevronDown, Ruler, ClipboardList, MessageSquareWarning,
  ShieldAlert, Layers, FileCheck, MapPin, FileEdit, MessageCircle, Clock,
  DollarSign, ArrowRight, Sparkles, Zap, Gift, Users, CalendarDays, Code2,
  HardHat, Store, Hammer, PaintBucket, Sofa, Warehouse, PenTool,
} from "lucide-react";

const takeoffServices = [
  {
    icon: <Ruler className="w-5 h-5" />,
    title: "Online Takeoff",
    desc: "AI-powered quantity extraction from your architectural drawings",
    outcome: "Never miss a line item",
    color: "text-blue-400",
    bg: "bg-blue-500/10",
    hoverBg: "group-hover/item:bg-blue-500/[0.08]",
    href: "/takeoff",
  },
  {
    icon: <ClipboardList className="w-5 h-5" />,
    title: "Scope of Work",
    desc: "Structured Level → Room → Item breakdown with quantities",
    outcome: "Airtight scope in minutes",
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    hoverBg: "group-hover/item:bg-emerald-500/[0.08]",
    href: "/scope-of-work",
  },
  {
    icon: <MessageSquareWarning className="w-5 h-5" />,
    title: "RFI Generation",
    desc: "Auto-identify missing info, ambiguities & coordination gaps",
    outcome: "Ask the right questions first",
    color: "text-violet-400",
    bg: "bg-violet-500/10",
    hoverBg: "group-hover/item:bg-violet-500/[0.08]",
    href: "/rfi-log",
  },
  {
    icon: <BarChart3 className="w-5 h-5" />,
    title: "Project Report",
    desc: "Executive summary, complexity rating & drawing coverage",
    outcome: "See the full picture before you bid",
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    hoverBg: "group-hover/item:bg-amber-500/[0.08]",
    href: "/project-report",
  },
];

const estimationServices = [
  {
    icon: <DollarSign className="w-5 h-5" />,
    title: "Online Bid Creator",
    desc: "AI scope extraction, pricing engine & professional bid package",
    outcome: "Price with confidence",
    color: "text-yellow-400",
    bg: "bg-yellow-500/10",
    hoverBg: "group-hover/item:bg-yellow-500/[0.08]",
    href: "/bid-creator",
  },
  {
    icon: <ShieldAlert className="w-5 h-5" />,
    title: "Risk Analysis",
    desc: "Coordination issues, material risks & constructability flags",
    outcome: "Catch problems early",
    color: "text-cyan-400",
    bg: "bg-cyan-500/10",
    hoverBg: "group-hover/item:bg-cyan-500/[0.08]",
    href: "/risk-analysis",
  },
];

const marketplaceServices = [
  {
    icon: <HardHat className="w-5 h-5" />,
    title: "Millwork Estimator",
    desc: "Join the Bidally network — create your profile & get matched to jobs",
    outcome: "Earn on your expertise",
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    hoverBg: "group-hover/item:bg-emerald-500/[0.08]",
    href: "/millwork-estimator",
  },
  {
    icon: <PenTool className="w-5 h-5" />,
    title: "Millwork Drafter",
    desc: "CAD & shop drawing specialists for custom millwork detailing",
    outcome: "Precision drawings delivered",
    color: "text-sky-400",
    bg: "bg-sky-500/10",
    hoverBg: "group-hover/item:bg-sky-500/[0.08]",
    href: "/millwork-estimator",
  },
  {
    icon: <Hammer className="w-5 h-5" />,
    title: "Millwork Fabrication",
    desc: "Connect with certified fabrication shops for custom millwork production",
    outcome: "Quality craftsmanship on demand",
    color: "text-orange-400",
    bg: "bg-orange-500/10",
    hoverBg: "group-hover/item:bg-orange-500/[0.08]",
    href: "/millwork-estimator",
  },
  {
    icon: <PaintBucket className="w-5 h-5" />,
    title: "Finishing & Coating",
    desc: "Staining, lacquer, paint & specialty finish services for millwork",
    outcome: "Perfect finish every time",
    color: "text-pink-400",
    bg: "bg-pink-500/10",
    hoverBg: "group-hover/item:bg-pink-500/[0.08]",
    href: "/millwork-estimator",
  },
  {
    icon: <Warehouse className="w-5 h-5" />,
    title: "Installation Services",
    desc: "Find skilled millwork installers for commercial & residential projects",
    outcome: "Reliable install crews",
    color: "text-teal-400",
    bg: "bg-teal-500/10",
    hoverBg: "group-hover/item:bg-teal-500/[0.08]",
    href: "/millwork-estimator",
  },
];

const upcomingProducts = [
  {
    icon: <FileCheck className="w-4 h-4" />,
    title: "Submittal Management",
    color: "text-indigo-400",
    bg: "bg-indigo-500/10",
  },
  {
    icon: <MapPin className="w-4 h-4" />,
    title: "Field Verification",
    color: "text-teal-400",
    bg: "bg-teal-500/10",
  },
  {
    icon: <FileEdit className="w-4 h-4" />,
    title: "Online PDF Editor",
    color: "text-orange-400",
    bg: "bg-orange-500/10",
  },
  {
    icon: <MessageCircle className="w-4 h-4" />,
    title: "RFI Management",
    color: "text-pink-400",
    bg: "bg-pink-500/10",
  },
];

export function Header() {
  const { user, isLoading, isAuthenticated, login, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const [location] = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMouseEnter = () => {
    clearTimeout(timeoutRef.current);
    setOpen(true);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => setOpen(false), 250);
  };

  return (
    <header className="sticky top-0 z-50 w-full navy-gradient">
      <div className="h-px w-full gold-gradient" />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-[72px] items-center justify-between">
          <Link href="/" className="flex items-center gap-3.5 hover:opacity-90 transition-opacity group">
            <div className="relative flex h-11 w-11 items-center justify-center rounded-lg gold-gradient font-display font-bold text-primary text-lg shadow-lg shadow-secondary/25 group-hover:shadow-secondary/40 transition-shadow">
              B
              <div className="absolute inset-0 rounded-lg border border-white/20" />
            </div>
            <div className="flex flex-col">
              <span className="font-display text-[17px] font-bold text-white leading-none tracking-wide">
                Bid<span className="text-secondary">ally</span> <span className="text-secondary font-normal italic">AI</span>
              </span>
              <span className="text-[10px] tracking-[0.25em] text-white/60 font-mono mt-1.5 uppercase">
                Your Ally in Bidding
              </span>
            </div>
          </Link>

          <div className="hidden md:flex items-center gap-5">
            <div
              ref={dropdownRef}
              className="relative"
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
            >
              <button
                onClick={() => setOpen(!open)}
                className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
                  open ? "text-secondary" : "text-white/60 hover:text-secondary"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Products & Services
                <ChevronDown className={`w-3 h-3 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
              </button>

              {open && (
                <div
                  className="absolute top-full left-1/2 -translate-x-1/2 mt-4 w-[1080px] rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#0a200a] to-[#061406] backdrop-blur-xl shadow-2xl shadow-black/50 overflow-hidden"
                  style={{ animation: "fade-up 180ms ease-out forwards" }}
                >
                  <div className="absolute top-0 left-0 right-0 h-px gold-gradient opacity-60" />

                  <div className="p-6">
                    <div className="flex items-center justify-between mb-5">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-secondary" />
                        <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-secondary/80 font-semibold">
                          AI-Powered Estimating Suite
                        </span>
                      </div>
                      <span className="text-[10px] text-white/25 font-mono">6 tools + marketplace</span>
                    </div>

                    <div className="grid grid-cols-3 gap-6">
                      <div>
                        <div className="flex items-center gap-2 mb-3 px-1">
                          <Ruler className="w-3.5 h-3.5 text-blue-400" />
                          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-blue-400/80 font-semibold">
                            Takeoff
                          </span>
                          <div className="flex-1 h-px bg-white/[0.06]" />
                        </div>
                        <div className="space-y-1">
                          {takeoffServices.map((s) => (
                            <Link
                              key={s.title}
                              href={s.href}
                              className={`group/item flex items-start gap-3.5 rounded-xl px-4 py-3 transition-all duration-200 hover:bg-white/[0.04] ${s.hoverBg}`}
                            >
                              <div className={`flex-shrink-0 w-10 h-10 rounded-xl ${s.bg} ${s.color} flex items-center justify-center group-hover/item:scale-110 transition-transform duration-200 shadow-sm`}>
                                {s.icon}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-[13px] font-bold text-white/90 group-hover/item:text-white transition-colors">
                                    {s.title}
                                  </span>
                                  <ArrowRight className="w-3 h-3 text-white/0 group-hover/item:text-secondary group-hover/item:translate-x-0.5 transition-all duration-200" />
                                </div>
                                <p className="text-[11px] text-white/35 leading-relaxed mt-0.5 group-hover/item:text-white/45 transition-colors">
                                  {s.desc}
                                </p>
                                <span className="text-[10px] font-semibold text-secondary/60 group-hover/item:text-secondary/80 transition-colors mt-1 inline-block">
                                  {s.outcome}
                                </span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center gap-2 mb-3 px-1">
                          <DollarSign className="w-3.5 h-3.5 text-yellow-400" />
                          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-yellow-400/80 font-semibold">
                            Estimation
                          </span>
                          <div className="flex-1 h-px bg-white/[0.06]" />
                        </div>
                        <div className="space-y-1">
                          {estimationServices.map((s) => (
                            <Link
                              key={s.title}
                              href={s.href}
                              className={`group/item flex items-start gap-3.5 rounded-xl px-4 py-3 transition-all duration-200 hover:bg-white/[0.04] ${s.hoverBg}`}
                            >
                              <div className={`flex-shrink-0 w-10 h-10 rounded-xl ${s.bg} ${s.color} flex items-center justify-center group-hover/item:scale-110 transition-transform duration-200 shadow-sm`}>
                                {s.icon}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-[13px] font-bold text-white/90 group-hover/item:text-white transition-colors">
                                    {s.title}
                                  </span>
                                  <ArrowRight className="w-3 h-3 text-white/0 group-hover/item:text-secondary group-hover/item:translate-x-0.5 transition-all duration-200" />
                                </div>
                                <p className="text-[11px] text-white/35 leading-relaxed mt-0.5 group-hover/item:text-white/45 transition-colors">
                                  {s.desc}
                                </p>
                                <span className="text-[10px] font-semibold text-secondary/60 group-hover/item:text-secondary/80 transition-colors mt-1 inline-block">
                                  {s.outcome}
                                </span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center gap-2 mb-3 px-1">
                          <Store className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-400/80 font-semibold">
                            Marketplace
                          </span>
                          <div className="flex-1 h-px bg-white/[0.06]" />
                        </div>
                        <div className="space-y-1">
                          {marketplaceServices.map((s) => (
                            <Link
                              key={s.title}
                              href={s.href}
                              className={`group/item flex items-start gap-3.5 rounded-xl px-4 py-3 transition-all duration-200 hover:bg-white/[0.04] ${s.hoverBg}`}
                            >
                              <div className={`flex-shrink-0 w-10 h-10 rounded-xl ${s.bg} ${s.color} flex items-center justify-center group-hover/item:scale-110 transition-transform duration-200 shadow-sm`}>
                                {s.icon}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-[13px] font-bold text-white/90 group-hover/item:text-white transition-colors">
                                    {s.title}
                                  </span>
                                  <ArrowRight className="w-3 h-3 text-white/0 group-hover/item:text-secondary group-hover/item:translate-x-0.5 transition-all duration-200" />
                                </div>
                                <p className="text-[11px] text-white/35 leading-relaxed mt-0.5 group-hover/item:text-white/45 transition-colors">
                                  {s.desc}
                                </p>
                                <span className="text-[10px] font-semibold text-secondary/60 group-hover/item:text-secondary/80 transition-colors mt-1 inline-block">
                                  {s.outcome}
                                </span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-white/[0.04] mx-6" />

                  <div className="px-6 py-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Clock className="w-3.5 h-3.5 text-white/25" />
                      <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/25 font-medium">
                        Coming Soon
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {upcomingProducts.map((p) => (
                        <div
                          key={p.title}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.02] border border-white/[0.04]"
                        >
                          <div className={`w-6 h-6 rounded-md ${p.bg} ${p.color} flex items-center justify-center`}>
                            {p.icon}
                          </div>
                          <span className="text-[11px] text-white/40 font-medium">{p.title}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-white/[0.04]">
                    <div className="px-6 py-3.5 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary/10">
                          <Zap className="w-3 h-3 text-secondary" />
                          <span className="text-[10px] font-semibold text-secondary">Free</span>
                        </div>
                        <span className="text-[11px] text-white/30">
                          3 estimates per week — no credit card required
                        </span>
                      </div>
                      <Link
                        href="/pricing"
                        className="flex items-center gap-1.5 text-[11px] font-bold text-secondary hover:text-secondary/80 transition-colors group/link"
                      >
                        View All Plans
                        <ArrowRight className="w-3 h-3 group-hover/link:translate-x-0.5 transition-transform" />
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Link href="/learn" className="flex items-center gap-2 text-white/60 hover:text-secondary transition-colors text-xs font-semibold uppercase tracking-wider">
              <BookOpen className="w-3.5 h-3.5" />
              Learn
            </Link>
            <Link href="/api-docs" className="flex items-center gap-2 text-white/60 hover:text-secondary transition-colors text-xs font-semibold uppercase tracking-wider">
              <Code2 className="w-3.5 h-3.5" />
              API
            </Link>
            <Link href="/pricing" className="flex items-center gap-2 text-white/60 hover:text-secondary transition-colors text-xs font-semibold uppercase tracking-wider">
              <DollarSign className="w-3.5 h-3.5" />
              Pricing
            </Link>
            <Link href="/offers" className="flex items-center gap-2 text-white/60 hover:text-secondary transition-colors text-xs font-semibold uppercase tracking-wider">
              <Gift className="w-3.5 h-3.5" />
              Offers
            </Link>
            <Link href="/team" className="flex items-center gap-2 text-white/60 hover:text-secondary transition-colors text-xs font-semibold uppercase tracking-wider">
              <Users className="w-3.5 h-3.5" />
              Team
            </Link>
            <Link href="/millwork-estimator" className="flex items-center gap-2 text-white/60 hover:text-secondary transition-colors text-xs font-semibold uppercase tracking-wider">
              <HardHat className="w-3.5 h-3.5" />
              Millwork Estimator
            </Link>
            <div className="h-4 w-px bg-white/15" />
            <Link href="/meeting" className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary/10 border border-secondary/20 text-secondary hover:bg-secondary/20 transition-all text-xs font-semibold uppercase tracking-wider">
              <CalendarDays className="w-3.5 h-3.5" />
              Book a Meeting
            </Link>
            <a href="tel:+15125476984" className="flex items-center gap-2 text-white/60 hover:text-secondary transition-colors text-xs font-mono">
              <Phone className="w-3.5 h-3.5" />
              (512) 547-6984
            </a>
            <div className="h-4 w-px bg-white/15" />

            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-white/40" />
            ) : isAuthenticated ? (
              <div className="flex items-center gap-3">
                <Link href="/account" className="flex items-center gap-2 text-white/70 hover:text-secondary transition-colors text-xs">
                  {user?.profileImageUrl ? (
                    <img src={user.profileImageUrl} alt="" className="w-6 h-6 rounded-full" />
                  ) : (
                    <User className="w-4 h-4" />
                  )}
                  <span className="font-semibold">{user?.firstName || "Account"}</span>
                </Link>
                <button
                  onClick={logout}
                  className="flex items-center gap-1 text-white/40 hover:text-red-400 transition-colors text-xs"
                  title="Log out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={login}
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-secondary/20 text-secondary hover:bg-secondary/30 transition-colors text-xs font-semibold border border-secondary/15"
              >
                <User className="w-3.5 h-3.5" />
                Log In
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="h-px w-full bg-white/5" />
    </header>
  );
}
