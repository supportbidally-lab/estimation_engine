import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import {
  Phone, Mail, BookOpen, User, LogOut, Loader2, BarChart3,
  ChevronDown, Ruler, ClipboardList, MessageSquareWarning,
  Calculator, ShieldAlert, Layers, FileCheck, MapPin, FileEdit, MessageCircle, Clock,
  DollarSign,
} from "lucide-react";

const services = [
  {
    icon: <Ruler className="w-5 h-5" />,
    title: "Online Takeoff",
    desc: "AI-powered quantity extraction from architectural drawings",
    color: "text-blue-400",
    bg: "bg-blue-500/10",
    href: "/takeoff",
  },
  {
    icon: <ClipboardList className="w-5 h-5" />,
    title: "Scope of Work",
    desc: "Structured Level → Room → Item breakdown with quantities",
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    href: "/scope-of-work",
  },
  {
    icon: <MessageSquareWarning className="w-5 h-5" />,
    title: "RFI Generation",
    desc: "Auto-identify missing info, ambiguities & coordination gaps",
    color: "text-violet-400",
    bg: "bg-violet-500/10",
    href: "/rfi-log",
  },
  {
    icon: <BarChart3 className="w-5 h-5" />,
    title: "Project Report",
    desc: "Executive summary, complexity rating & drawing coverage",
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    href: "/project-report",
  },
  {
    icon: <Calculator className="w-5 h-5" />,
    title: "Online Estimation",
    desc: "Ballpark cost range with adjustable multipliers — PDF + Excel",
    color: "text-rose-400",
    bg: "bg-rose-500/10",
    href: "/estimation",
  },
  {
    icon: <ShieldAlert className="w-5 h-5" />,
    title: "Risk Analysis",
    desc: "Coordination issues, material risks & constructability flags",
    color: "text-cyan-400",
    bg: "bg-cyan-500/10",
    href: "/risk-analysis",
  },
  {
    icon: <DollarSign className="w-5 h-5" />,
    title: "Bid Creator",
    desc: "AI scope extraction, pricing engine & professional bid package",
    color: "text-yellow-400",
    bg: "bg-yellow-500/10",
    href: "/bid-creator",
  },
];

const tools = [
  {
    icon: <Layers className="w-5 h-5" />,
    title: "Online AI Estimator",
    desc: "Upload drawings → get all 6 deliverables in one go",
    color: "text-secondary",
    bg: "bg-secondary/10",
    href: "/",
  },
  {
    icon: <BarChart3 className="w-5 h-5" />,
    title: "Takeoff Generator",
    desc: "Standalone millwork quantity takeoff with PDF & Excel export",
    color: "text-secondary",
    bg: "bg-secondary/10",
    href: "/takeoff",
  },
];

const upcomingProducts = [
  {
    icon: <FileCheck className="w-4 h-4" />,
    title: "Submittal Management",
    desc: "Track, review & manage millwork submittals end-to-end",
    color: "text-indigo-400",
    bg: "bg-indigo-500/10",
  },
  {
    icon: <MapPin className="w-4 h-4" />,
    title: "Field Verification",
    desc: "Digital field measurement & verification workflows",
    color: "text-teal-400",
    bg: "bg-teal-500/10",
  },
  {
    icon: <FileEdit className="w-4 h-4" />,
    title: "Online PDF Editor",
    desc: "Mark up, annotate & redline drawings in the browser",
    color: "text-orange-400",
    bg: "bg-orange-500/10",
  },
  {
    icon: <MessageCircle className="w-4 h-4" />,
    title: "RFI Management",
    desc: "Create, track & resolve RFIs with full audit trail",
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
    timeoutRef.current = setTimeout(() => setOpen(false), 200);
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
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-3 w-[640px] rounded-xl border border-white/10 bg-[#0a2239]/98 backdrop-blur-xl shadow-2xl shadow-black/40 overflow-hidden animate-fade-up"
                  style={{ animationDuration: "150ms" }}
                >
                  <div className="p-5">
                    <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/30 mb-3 px-1">
                      AI-Powered Tools
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {tools.map((t) => (
                        <Link
                          key={t.title}
                          href={t.href}
                          className="flex items-start gap-3 rounded-lg px-3 py-3 hover:bg-white/5 transition-colors group/item"
                        >
                          <div className={`flex-shrink-0 w-9 h-9 rounded-lg ${t.bg} ${t.color} flex items-center justify-center group-hover/item:scale-110 transition-transform`}>
                            {t.icon}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-white group-hover/item:text-secondary transition-colors">
                              {t.title}
                            </div>
                            <div className="text-[11px] text-white/40 leading-snug mt-0.5">
                              {t.desc}
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-white/5 p-5">
                    <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/30 mb-3 px-1">
                      Six Deliverables — One Upload
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {services.map((s) => (
                        <Link
                          key={s.title}
                          href={s.href}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 hover:bg-white/5 transition-colors group/item"
                        >
                          <div className={`flex-shrink-0 w-8 h-8 rounded-lg ${s.bg} ${s.color} flex items-center justify-center group-hover/item:scale-110 transition-transform`}>
                            {s.icon}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-white/90 group-hover/item:text-secondary transition-colors">
                              {s.title}
                            </div>
                            <div className="text-[10px] text-white/35 leading-snug truncate">
                              {s.desc}
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-white/5 p-5">
                    <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/30 mb-3 px-1 flex items-center gap-2">
                      <Clock className="w-3 h-3" />
                      Coming Soon
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {upcomingProducts.map((p) => (
                        <div
                          key={p.title}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 opacity-60"
                        >
                          <div className={`flex-shrink-0 w-7 h-7 rounded-lg ${p.bg} ${p.color} flex items-center justify-center`}>
                            {p.icon}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[12px] font-semibold text-white/70 flex items-center gap-1.5">
                              {p.title}
                              <span className="text-[8px] font-mono uppercase tracking-wider text-secondary/70 bg-secondary/10 px-1.5 py-0.5 rounded-full">Soon</span>
                            </div>
                            <div className="text-[10px] text-white/30 leading-snug truncate">
                              {p.desc}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-white/5 px-5 py-3 bg-white/[0.02] flex items-center justify-between">
                    <span className="text-[11px] text-white/30">
                      All tools are free — no subscription required
                    </span>
                    <Link href="/" className="text-[11px] font-semibold text-secondary hover:text-secondary/80 transition-colors">
                      Get Started →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <Link href="/learn" className="flex items-center gap-2 text-white/60 hover:text-secondary transition-colors text-xs font-semibold uppercase tracking-wider">
              <BookOpen className="w-3.5 h-3.5" />
              Learn
            </Link>
            <a href="tel:+15125476984" className="flex items-center gap-2 text-white/60 hover:text-secondary transition-colors text-xs font-mono">
              <Phone className="w-3.5 h-3.5" />
              (512) 547-6984
            </a>
            <div className="h-4 w-px bg-white/15" />
            <a href="mailto:estimate@a2zmillwork.com" className="flex items-center gap-2 text-white/60 hover:text-secondary transition-colors text-xs font-mono">
              <Mail className="w-3.5 h-3.5" />
              estimate@a2zmillwork.com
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
                className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-secondary/20 text-secondary hover:bg-secondary/30 transition-colors text-xs font-semibold"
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
