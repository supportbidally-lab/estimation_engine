import { useState, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import { SEOHead } from "@/components/seo/SEOHead";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  User, Briefcase, Star, MapPin, Clock, DollarSign,
  ChevronRight, Plus, Trash2, Edit3, Save, X, Award,
  Code2, Layers, CheckCircle2, AlertCircle, Loader2,
  Building2, Calendar, FileText, Send, Eye, Shield,
  Wrench, GraduationCap, Globe, Linkedin, Link as LinkIcon,
  ArrowRight, Sparkles, Users, Target, TrendingUp,
  HardHat, Hammer,
} from "lucide-react";

const API = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/api/estimator-marketplace`;

const SPECIALTIES = [
  "Architectural Millwork", "Custom Cabinetry", "Commercial Casework",
  "Finish Carpentry", "Solid Surface", "Countertops",
  "Store Fixtures", "Healthcare Casework", "Lab Casework",
  "Hospitality FF&E", "Residential Millwork", "Historical Restoration",
  "Wood Paneling", "Doors & Frames", "Stairs & Railings",
  "Reception Desks", "Built-in Furniture", "Acoustic Panels",
];

const CERTIFICATIONS_LIST = [
  "AWI Certified", "WI Certified", "OSHA 30", "OSHA 10",
  "PMP", "LEED AP", "CPE (Certified Professional Estimator)",
  "ASPE Member", "ICC Certified", "First Aid/CPR",
];

const SOFTWARE_LIST = [
  "AutoCAD", "SketchUp", "Bluebeam Revu", "PlanSwift",
  "On-Screen Takeoff", "Cabinet Vision", "Microvellum",
  "WoodWOP", "SolidWorks", "Revit", "Excel Advanced",
  "Bidally AI", "ProEst", "STACK", "Sage Estimating",
];

const PROJECT_TYPES = [
  "Commercial Office", "Healthcare", "Hospitality", "Education",
  "Retail", "Restaurant", "Residential High-End", "Government",
  "Religious", "Multi-Family", "Lab/Research", "Industrial",
];

const AVAILABILITY_OPTIONS = [
  { value: "available", label: "Available Now", color: "text-emerald-400", bg: "bg-emerald-500/10" },
  { value: "limited", label: "Limited Availability", color: "text-amber-400", bg: "bg-amber-500/10" },
  { value: "unavailable", label: "Not Available", color: "text-red-400", bg: "bg-red-500/10" },
];

interface ProfileData {
  displayName: string;
  headline: string;
  bio: string;
  avatarUrl: string;
  city: string;
  state: string;
  country: string;
  hourlyRate: string;
  yearsExperience: string;
  availability: string;
  specialties: string[];
  certifications: string[];
  software: string[];
  projectTypes: string[];
  languages: string[];
  linkedinUrl: string;
  websiteUrl: string;
}

interface PortfolioItem {
  id?: number;
  title: string;
  description: string;
  projectType: string;
  projectValue: string;
  completionYear: string;
  clientName: string;
  location: string;
  role: string;
  duration: string;
  tags: string[];
}

interface Job {
  id: number;
  title: string;
  description: string;
  projectType: string;
  estimatedValue: string;
  location: string;
  deadline: string | null;
  requiredSpecialties: string[];
  requiredExperience: number | null;
  budgetRange: string;
  status: string;
  applicantCount: number;
  createdAt: string;
}

const emptyProfile: ProfileData = {
  displayName: "", headline: "", bio: "", avatarUrl: "",
  city: "", state: "", country: "US", hourlyRate: "",
  yearsExperience: "", availability: "available",
  specialties: [], certifications: [], software: [],
  projectTypes: [], languages: ["English"],
  linkedinUrl: "", websiteUrl: "",
};

const emptyPortfolio: PortfolioItem = {
  title: "", description: "", projectType: "", projectValue: "",
  completionYear: "", clientName: "", location: "", role: "",
  duration: "", tags: [],
};

type Tab = "overview" | "profile" | "portfolio" | "jobs" | "applications";

export default function BeAnEstimator() {
  const { isAuthenticated, login, isLoading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const [tab, setTab] = useState<Tab>("overview");
  const [profile, setProfile] = useState<ProfileData>(emptyProfile);
  const [savedProfile, setSavedProfile] = useState<any>(null);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [editingPortfolio, setEditingPortfolio] = useState<PortfolioItem | null>(null);
  const [editingPortfolioId, setEditingPortfolioId] = useState<number | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await fetch(`${API}/profile`, { credentials: "include" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.profile) {
        setSavedProfile(data.profile);
        setProfile({
          displayName: data.profile.displayName || "",
          headline: data.profile.headline || "",
          bio: data.profile.bio || "",
          avatarUrl: data.profile.avatarUrl || "",
          city: data.profile.city || "",
          state: data.profile.state || "",
          country: data.profile.country || "US",
          hourlyRate: data.profile.hourlyRate?.toString() || "",
          yearsExperience: data.profile.yearsExperience?.toString() || "",
          availability: data.profile.availability || "available",
          specialties: data.profile.specialties || [],
          certifications: data.profile.certifications || [],
          software: data.profile.software || [],
          projectTypes: data.profile.projectTypes || [],
          languages: data.profile.languages || ["English"],
          linkedinUrl: data.profile.linkedinUrl || "",
          websiteUrl: data.profile.websiteUrl || "",
        });
        if (data.portfolio) {
          setPortfolio(data.portfolio.map((p: any) => ({
            id: p.id,
            title: p.title || "",
            description: p.description || "",
            projectType: p.projectType || "",
            projectValue: p.projectValue?.toString() || "",
            completionYear: p.completionYear?.toString() || "",
            clientName: p.clientName || "",
            location: p.location || "",
            role: p.role || "",
            duration: p.duration || "",
            tags: p.tags || [],
          })));
        }
      }
    } catch {}
    setLoading(false);
  }, []);

  const fetchJobs = useCallback(async () => {
    try {
      const res = await fetch(`${API}/jobs`, { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setJobs(data.jobs || []);
      }
    } catch {}
  }, []);

  const fetchApplications = useCallback(async () => {
    try {
      const res = await fetch(`${API}/my-applications`, { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setApplications(data.applications || []);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchProfile();
      fetchJobs();
      fetchApplications();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated, fetchProfile, fetchJobs, fetchApplications]);

  const saveProfile = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`${API}/profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(profile),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSavedProfile(data.profile);
      setMessage({ type: "success", text: "Profile saved successfully!" });
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
    setSaving(false);
  };

  const savePortfolioItem = async (item: PortfolioItem, id?: number) => {
    setSaving(true);
    try {
      const url = id ? `${API}/portfolio/${id}` : `${API}/portfolio`;
      const res = await fetch(url, {
        method: id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(item),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setEditingPortfolio(null);
      setEditingPortfolioId(null);
      fetchProfile();
      setMessage({ type: "success", text: id ? "Project updated!" : "Project added to portfolio!" });
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
    setSaving(false);
  };

  const deletePortfolioItem = async (id: number) => {
    try {
      await fetch(`${API}/portfolio/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      setPortfolio((prev) => prev.filter((p) => p.id !== id));
      setMessage({ type: "success", text: "Project removed from portfolio" });
    } catch {}
  };

  const applyToJob = async (jobId: number, coverLetter: string, proposedRate: string) => {
    setSaving(true);
    try {
      const res = await fetch(`${API}/jobs/${jobId}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ coverLetter, proposedRate }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ type: "success", text: "Application submitted successfully!" });
      fetchJobs();
      fetchApplications();
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
    setSaving(false);
  };

  const toggleArrayItem = (arr: string[], item: string): string[] => {
    return arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];
  };

  const tabs: { key: Tab; label: string; icon: any }[] = [
    { key: "overview", label: "Overview", icon: Eye },
    { key: "profile", label: "My Profile", icon: User },
    { key: "portfolio", label: "Portfolio", icon: Briefcase },
    { key: "jobs", label: "Available Jobs", icon: Target },
    { key: "applications", label: "My Applications", icon: FileText },
  ];

  return (
    <>
    <Header />
    <div className="min-h-screen bg-gradient-to-b from-[#040d04] via-[#061206] to-[#040d04]">
      <SEOHead
        title="Millwork Estimator | Bidally AI"
        description="Join the Bidally AI estimator marketplace. Create your profile, showcase your portfolio, and get matched with millwork estimating jobs."
      />

      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-secondary/5 via-transparent to-transparent" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-secondary/5 rounded-full blur-[120px]" />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8 relative">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-secondary/20 to-secondary/5 border border-secondary/20 flex items-center justify-center">
              <HardHat className="w-7 h-7 text-secondary" />
            </div>
            <div>
              <h1 className="text-3xl font-display font-bold text-white">
                Millwork <span className="text-secondary">Estimator</span>
              </h1>
              <p className="text-sm text-white/50 mt-1">
                Join the Bidally AI network — get matched with millwork estimating jobs
              </p>
            </div>
          </div>

          {!isAuthenticated && !authLoading && (
            <div className="mt-6 bg-gradient-to-r from-secondary/10 to-transparent border border-secondary/20 rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-white">Ready to start earning?</h3>
                  <p className="text-sm text-white/50 mt-1">Log in to create your estimator profile and browse available jobs</p>
                </div>
                <button
                  onClick={login}
                  className="px-6 py-3 rounded-xl bg-secondary text-[#0a200a] font-bold text-sm hover:bg-secondary/90 transition-all flex items-center gap-2"
                >
                  <User className="w-4 h-4" />
                  Log In to Get Started
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {!isAuthenticated && !authLoading && (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            {[
              { icon: User, title: "Create Your Profile", desc: "Build a professional estimator profile with your expertise, certifications, and experience" },
              { icon: Briefcase, title: "Showcase Your Work", desc: "Upload your portfolio of past projects, include details about scope and complexity" },
              { icon: Target, title: "Get Matched to Jobs", desc: "The Bidally team reviews projects and assigns them to qualified estimators" },
            ].map((item, i) => (
              <div key={i} className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6 hover:border-secondary/20 transition-all group">
                <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <item.icon className="w-6 h-6 text-secondary" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{item.title}</h3>
                <p className="text-sm text-white/40 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="bg-white/[0.02] border border-white/[0.06] rounded-2xl p-8">
            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <Shield className="w-5 h-5 text-secondary" />
              How It Works
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {[
                { step: "01", title: "Sign Up & Build Profile", desc: "Create your account and fill out your estimator profile with expertise, certifications, and rates" },
                { step: "02", title: "Upload Portfolio", desc: "Add your best projects — include scope, value, and your role in each" },
                { step: "03", title: "Get Reviewed", desc: "Bidally team reviews your profile and verifies your qualifications" },
                { step: "04", title: "Receive Jobs", desc: "Qualified estimators receive job assignments from the Bidally team based on expertise match" },
              ].map((item, i) => (
                <div key={i} className="relative">
                  <div className="text-4xl font-display font-bold text-secondary/10 mb-2">{item.step}</div>
                  <h4 className="text-sm font-bold text-white mb-1">{item.title}</h4>
                  <p className="text-xs text-white/35 leading-relaxed">{item.desc}</p>
                  {i < 3 && <ChevronRight className="hidden md:block absolute top-1/2 -right-4 w-4 h-4 text-white/10" />}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {isAuthenticated && (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          {message && (
            <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 ${
              message.type === "success"
                ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
                : "bg-red-500/10 border border-red-500/20 text-red-400"
            }`}>
              {message.type === "success" ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
              <span className="text-sm font-medium">{message.text}</span>
              <button onClick={() => setMessage(null)} className="ml-auto"><X className="w-4 h-4" /></button>
            </div>
          )}

          <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap ${
                  tab === t.key
                    ? "bg-secondary/20 text-secondary border border-secondary/30"
                    : "bg-white/[0.03] text-white/40 border border-white/[0.06] hover:text-white/60 hover:border-white/10"
                }`}
              >
                <t.icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-24">
              <Loader2 className="w-8 h-8 animate-spin text-secondary" />
            </div>
          ) : (
            <>
              {tab === "overview" && <OverviewTab profile={savedProfile} portfolioCount={portfolio.length} jobCount={jobs.length} appCount={applications.length} setTab={setTab} />}
              {tab === "profile" && (
                <ProfileTab
                  profile={profile}
                  setProfile={setProfile}
                  savedProfile={savedProfile}
                  saving={saving}
                  onSave={saveProfile}
                  toggleArrayItem={toggleArrayItem}
                />
              )}
              {tab === "portfolio" && (
                <PortfolioTab
                  portfolio={portfolio}
                  editing={editingPortfolio}
                  editingId={editingPortfolioId}
                  saving={saving}
                  onEdit={(item, id) => { setEditingPortfolio(item); setEditingPortfolioId(id ?? null); }}
                  onSave={savePortfolioItem}
                  onDelete={deletePortfolioItem}
                  onCancel={() => { setEditingPortfolio(null); setEditingPortfolioId(null); }}
                />
              )}
              {tab === "jobs" && <JobsTab jobs={jobs} saving={saving} onApply={applyToJob} applications={applications} />}
              {tab === "applications" && <ApplicationsTab applications={applications} />}
            </>
          )}
        </div>
      )}
    </div>
    <Footer />
    </>
  );
}

function OverviewTab({ profile, portfolioCount, jobCount, appCount, setTab }: {
  profile: any; portfolioCount: number; jobCount: number; appCount: number; setTab: (t: Tab) => void;
}) {
  const completionSteps = [
    { done: !!profile, label: "Create Profile", tab: "profile" as Tab },
    { done: !!profile?.bio, label: "Add Bio", tab: "profile" as Tab },
    { done: (profile?.specialties?.length || 0) > 0, label: "Add Specialties", tab: "profile" as Tab },
    { done: portfolioCount > 0, label: "Upload Portfolio", tab: "portfolio" as Tab },
    { done: !!profile?.hourlyRate, label: "Set Hourly Rate", tab: "profile" as Tab },
  ];
  const completedCount = completionSteps.filter((s) => s.done).length;
  const pct = Math.round((completedCount / completionSteps.length) * 100);

  return (
    <div className="space-y-6">
      <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-secondary" />
          Profile Completion — {pct}%
        </h3>
        <div className="w-full bg-white/5 rounded-full h-2.5 mb-4">
          <div className="h-2.5 rounded-full bg-gradient-to-r from-secondary/60 to-secondary transition-all" style={{ width: `${pct}%` }} />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {completionSteps.map((s, i) => (
            <button
              key={i}
              onClick={() => setTab(s.tab)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                s.done
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                  : "bg-white/[0.03] text-white/40 border border-white/[0.06] hover:text-white/60"
              }`}
            >
              <CheckCircle2 className={`w-3.5 h-3.5 ${s.done ? "text-emerald-400" : "text-white/15"}`} />
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { icon: User, label: "Profile Status", value: profile?.approved ? "Approved" : profile ? "Pending Review" : "Not Created", color: profile?.approved ? "text-emerald-400" : "text-amber-400", tab: "profile" as Tab },
          { icon: Briefcase, label: "Portfolio Items", value: portfolioCount.toString(), color: "text-emerald-400", tab: "portfolio" as Tab },
          { icon: Target, label: "Open Jobs", value: jobCount.toString(), color: "text-violet-400", tab: "jobs" as Tab },
          { icon: FileText, label: "Applications", value: appCount.toString(), color: "text-emerald-400", tab: "applications" as Tab },
        ].map((card, i) => (
          <button key={i} onClick={() => setTab(card.tab)} className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-5 text-left hover:border-secondary/20 transition-all group">
            <card.icon className={`w-5 h-5 ${card.color} mb-3`} />
            <p className="text-2xl font-bold text-white">{card.value}</p>
            <p className="text-xs text-white/40 mt-1">{card.label}</p>
          </button>
        ))}
      </div>

      {!profile && (
        <div className="bg-gradient-to-r from-secondary/10 to-transparent border border-secondary/20 rounded-2xl p-8 text-center">
          <HardHat className="w-12 h-12 text-secondary mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">Get Started as an Estimator</h3>
          <p className="text-sm text-white/40 mb-6 max-w-md mx-auto">
            Create your professional profile to start receiving job assignments from the Bidally team
          </p>
          <button
            onClick={() => setTab("profile")}
            className="px-6 py-3 rounded-xl bg-secondary text-[#0a200a] font-bold text-sm hover:bg-secondary/90 transition-all inline-flex items-center gap-2"
          >
            Create My Profile
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

function ProfileTab({ profile, setProfile, savedProfile, saving, onSave, toggleArrayItem }: {
  profile: ProfileData; setProfile: (p: ProfileData) => void; savedProfile: any; saving: boolean;
  onSave: () => void; toggleArrayItem: (arr: string[], item: string) => string[];
}) {
  const update = (field: keyof ProfileData, value: any) => setProfile({ ...profile, [field]: value });

  return (
    <div className="space-y-6">
      <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6">
        <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
          <User className="w-5 h-5 text-secondary" />
          Basic Information
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5 uppercase tracking-wider">Display Name *</label>
            <input
              value={profile.displayName}
              onChange={(e) => update("displayName", e.target.value)}
              placeholder="Your professional name"
              className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5 uppercase tracking-wider">Professional Headline</label>
            <input
              value={profile.headline}
              onChange={(e) => update("headline", e.target.value)}
              placeholder="e.g., Senior Millwork Estimator | 15+ Years"
              className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-white/50 mb-1.5 uppercase tracking-wider">Bio / About Me *</label>
            <textarea
              rows={4}
              value={profile.bio}
              onChange={(e) => update("bio", e.target.value)}
              placeholder="Tell potential clients about your experience, approach to estimating, and what sets you apart..."
              className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40 resize-none"
            />
          </div>
        </div>
      </div>

      <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6">
        <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
          <MapPin className="w-5 h-5 text-secondary" />
          Location & Availability
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5 uppercase tracking-wider">City</label>
            <input value={profile.city} onChange={(e) => update("city", e.target.value)} placeholder="City" className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5 uppercase tracking-wider">State</label>
            <input value={profile.state} onChange={(e) => update("state", e.target.value)} placeholder="State" className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5 uppercase tracking-wider">Availability</label>
            <div className="flex gap-2">
              {AVAILABILITY_OPTIONS.map((opt) => (
                <button key={opt.value} onClick={() => update("availability", opt.value)}
                  className={`flex-1 px-3 py-2.5 rounded-xl text-xs font-semibold text-center transition-all border ${
                    profile.availability === opt.value
                      ? `${opt.bg} ${opt.color} border-current/30`
                      : "bg-white/[0.02] text-white/30 border-white/[0.06] hover:text-white/50"
                  }`}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5 uppercase tracking-wider">Hourly Rate ($)</label>
            <input type="number" value={profile.hourlyRate} onChange={(e) => update("hourlyRate", e.target.value)} placeholder="e.g., 75" className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5 uppercase tracking-wider">Years of Experience</label>
            <input type="number" value={profile.yearsExperience} onChange={(e) => update("yearsExperience", e.target.value)} placeholder="e.g., 12" className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5 uppercase tracking-wider">LinkedIn</label>
            <input value={profile.linkedinUrl} onChange={(e) => update("linkedinUrl", e.target.value)} placeholder="https://linkedin.com/in/..." className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40" />
          </div>
        </div>
      </div>

      <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <Wrench className="w-5 h-5 text-secondary" />
          Specialties *
        </h3>
        <div className="flex flex-wrap gap-2">
          {SPECIALTIES.map((s) => (
            <button key={s} onClick={() => update("specialties", toggleArrayItem(profile.specialties, s))}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                profile.specialties.includes(s)
                  ? "bg-secondary/15 text-secondary border-secondary/30"
                  : "bg-white/[0.02] text-white/30 border-white/[0.06] hover:text-white/50"
              }`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <GraduationCap className="w-5 h-5 text-secondary" />
          Certifications
        </h3>
        <div className="flex flex-wrap gap-2">
          {CERTIFICATIONS_LIST.map((c) => (
            <button key={c} onClick={() => update("certifications", toggleArrayItem(profile.certifications, c))}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                profile.certifications.includes(c)
                  ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                  : "bg-white/[0.02] text-white/30 border-white/[0.06] hover:text-white/50"
              }`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <Code2 className="w-5 h-5 text-secondary" />
          Software & Tools
        </h3>
        <div className="flex flex-wrap gap-2">
          {SOFTWARE_LIST.map((s) => (
            <button key={s} onClick={() => update("software", toggleArrayItem(profile.software, s))}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                profile.software.includes(s)
                  ? "bg-violet-500/15 text-violet-400 border-violet-500/30"
                  : "bg-white/[0.02] text-white/30 border-white/[0.06] hover:text-white/50"
              }`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <Building2 className="w-5 h-5 text-secondary" />
          Project Types
        </h3>
        <div className="flex flex-wrap gap-2">
          {PROJECT_TYPES.map((t) => (
            <button key={t} onClick={() => update("projectTypes", toggleArrayItem(profile.projectTypes, t))}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                profile.projectTypes.includes(t)
                  ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                  : "bg-white/[0.02] text-white/30 border-white/[0.06] hover:text-white/50"
              }`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="sticky bottom-4 bg-[#0a200a]/90 backdrop-blur-xl border border-white/[0.08] rounded-2xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {savedProfile?.approved && (
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" /> Approved
            </span>
          )}
          {savedProfile && !savedProfile.approved && (
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 text-xs font-semibold">
              <Clock className="w-3.5 h-3.5" /> Pending Review
            </span>
          )}
        </div>
        <button
          onClick={onSave}
          disabled={saving || !profile.displayName}
          className="px-8 py-3 rounded-xl bg-secondary text-[#0a200a] font-bold text-sm hover:bg-secondary/90 transition-all disabled:opacity-50 flex items-center gap-2"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Profile
        </button>
      </div>
    </div>
  );
}

function PortfolioTab({ portfolio, editing, editingId, saving, onEdit, onSave, onDelete, onCancel }: {
  portfolio: PortfolioItem[]; editing: PortfolioItem | null; editingId: number | null;
  saving: boolean;
  onEdit: (item: PortfolioItem, id?: number) => void;
  onSave: (item: PortfolioItem, id?: number) => void;
  onDelete: (id: number) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<PortfolioItem>(editing || emptyPortfolio);
  const [tagInput, setTagInput] = useState("");

  useEffect(() => {
    if (editing) setForm(editing);
  }, [editing]);

  if (editing !== null) {
    return (
      <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6">
        <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
          <Plus className="w-5 h-5 text-secondary" />
          {editingId ? "Edit Portfolio Project" : "Add Portfolio Project"}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5 uppercase tracking-wider">Project Title *</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Downtown Office Tower Millwork" className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5 uppercase tracking-wider">Project Type</label>
            <select value={form.projectType} onChange={(e) => setForm({ ...form, projectType: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-secondary/40">
              <option value="">Select type...</option>
              {PROJECT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-white/50 mb-1.5 uppercase tracking-wider">Description</label>
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe the scope, challenges, and your contributions..." className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40 resize-none" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5 uppercase tracking-wider">Project Value ($)</label>
            <input type="number" value={form.projectValue} onChange={(e) => setForm({ ...form, projectValue: e.target.value })} placeholder="e.g., 500000" className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5 uppercase tracking-wider">Completion Year</label>
            <input type="number" value={form.completionYear} onChange={(e) => setForm({ ...form, completionYear: e.target.value })} placeholder="e.g., 2025" className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5 uppercase tracking-wider">Client Name</label>
            <input value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} placeholder="Client or GC name" className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5 uppercase tracking-wider">Location</label>
            <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g., Austin, TX" className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5 uppercase tracking-wider">Your Role</label>
            <input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="e.g., Lead Estimator" className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5 uppercase tracking-wider">Duration</label>
            <input value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} placeholder="e.g., 3 months" className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-white/50 mb-1.5 uppercase tracking-wider">Tags</label>
            <div className="flex items-center gap-2 mb-2">
              <input value={tagInput} onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && tagInput.trim()) {
                    e.preventDefault();
                    setForm({ ...form, tags: [...form.tags, tagInput.trim()] });
                    setTagInput("");
                  }
                }}
                placeholder="Type a tag and press Enter" className="flex-1 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40" />
            </div>
            <div className="flex flex-wrap gap-2">
              {form.tags.map((tag, i) => (
                <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-secondary/10 text-secondary text-xs font-medium border border-secondary/20">
                  {tag}
                  <button onClick={() => setForm({ ...form, tags: form.tags.filter((_, j) => j !== i) })}><X className="w-3 h-3" /></button>
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 mt-6 pt-6 border-t border-white/[0.06]">
          <button onClick={onCancel} className="px-5 py-2.5 rounded-xl text-white/40 text-sm font-semibold hover:text-white/60 transition-colors">Cancel</button>
          <button
            onClick={() => onSave(form, editingId ?? undefined)}
            disabled={saving || !form.title}
            className="px-6 py-2.5 rounded-xl bg-secondary text-[#0a200a] font-bold text-sm hover:bg-secondary/90 transition-all disabled:opacity-50 flex items-center gap-2"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {editingId ? "Update Project" : "Add Project"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-secondary" />
          My Portfolio ({portfolio.length})
        </h3>
        <button
          onClick={() => onEdit(emptyPortfolio)}
          className="px-5 py-2.5 rounded-xl bg-secondary/10 text-secondary font-semibold text-sm border border-secondary/20 hover:bg-secondary/20 transition-all flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Project
        </button>
      </div>

      {portfolio.length === 0 ? (
        <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-12 text-center">
          <Briefcase className="w-10 h-10 text-white/10 mx-auto mb-3" />
          <h4 className="text-sm font-bold text-white/50 mb-1">No portfolio projects yet</h4>
          <p className="text-xs text-white/30 mb-4">Add your past projects to showcase your experience</p>
          <button onClick={() => onEdit(emptyPortfolio)} className="px-5 py-2.5 rounded-xl bg-secondary text-[#0a200a] font-bold text-sm hover:bg-secondary/90 transition-all inline-flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Your First Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {portfolio.map((item) => (
            <div key={item.id} className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-5 hover:border-white/10 transition-all">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h4 className="text-sm font-bold text-white">{item.title}</h4>
                  {item.projectType && <span className="text-[10px] text-secondary/70 font-medium">{item.projectType}</span>}
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => onEdit(item, item.id)} className="p-1.5 rounded-lg hover:bg-white/5 text-white/30 hover:text-white/60 transition-all"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => item.id && onDelete(item.id)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-white/30 hover:text-red-400 transition-all"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              {item.description && <p className="text-xs text-white/35 leading-relaxed mb-3 line-clamp-2">{item.description}</p>}
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-white/30">
                {item.projectValue && <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />${parseInt(item.projectValue).toLocaleString()}</span>}
                {item.completionYear && <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{item.completionYear}</span>}
                {item.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{item.location}</span>}
                {item.role && <span className="flex items-center gap-1"><User className="w-3 h-3" />{item.role}</span>}
              </div>
              {item.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {item.tags.map((tag, i) => (
                    <span key={i} className="px-2 py-0.5 rounded bg-white/[0.04] text-[10px] text-white/25">{tag}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function JobsTab({ jobs, saving, onApply, applications }: {
  jobs: Job[]; saving: boolean;
  onApply: (jobId: number, coverLetter: string, proposedRate: string) => void;
  applications: any[];
}) {
  const [applyingTo, setApplyingTo] = useState<number | null>(null);
  const [coverLetter, setCoverLetter] = useState("");
  const [proposedRate, setProposedRate] = useState("");

  const appliedJobIds = new Set(applications.map((a: any) => a.application?.jobId || a.job?.id));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <Target className="w-5 h-5 text-secondary" />
          Available Jobs ({jobs.length})
        </h3>
        <span className="text-xs text-white/30 flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5" />
          Jobs are posted & assigned by the Bidally team
        </span>
      </div>

      {jobs.length === 0 ? (
        <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-12 text-center">
          <Target className="w-10 h-10 text-white/10 mx-auto mb-3" />
          <h4 className="text-sm font-bold text-white/50 mb-1">No open jobs right now</h4>
          <p className="text-xs text-white/30">New estimating jobs are posted regularly by the Bidally team. Check back soon!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => {
            const hasApplied = appliedJobIds.has(job.id);
            return (
              <div key={job.id} className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-6 hover:border-white/10 transition-all">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="text-base font-bold text-white">{job.title}</h4>
                    <div className="flex items-center gap-3 mt-1">
                      {job.projectType && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-secondary/10 text-secondary/70 font-medium">{job.projectType}</span>
                      )}
                      {job.location && (
                        <span className="text-[10px] text-white/30 flex items-center gap-1"><MapPin className="w-3 h-3" />{job.location}</span>
                      )}
                      {job.budgetRange && (
                        <span className="text-[10px] text-white/30 flex items-center gap-1"><DollarSign className="w-3 h-3" />{job.budgetRange}</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-semibold ${
                      job.status === "open" ? "bg-emerald-500/10 text-emerald-400" : "bg-white/5 text-white/30"
                    }`}>
                      {job.status === "open" ? "Open" : job.status}
                    </span>
                    <p className="text-[10px] text-white/20 mt-1">{job.applicantCount} applicant{job.applicantCount !== 1 ? "s" : ""}</p>
                  </div>
                </div>
                <p className="text-xs text-white/40 leading-relaxed mb-4">{job.description}</p>

                {job.requiredSpecialties && job.requiredSpecialties.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {job.requiredSpecialties.map((s, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-medium">{s}</span>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-3 text-[10px] text-white/25 mb-4">
                  {job.estimatedValue && <span>Est. Value: {job.estimatedValue}</span>}
                  {job.requiredExperience && <span>Min. {job.requiredExperience}+ years</span>}
                  {job.deadline && <span>Due: {new Date(job.deadline).toLocaleDateString()}</span>}
                  <span>Posted: {new Date(job.createdAt).toLocaleDateString()}</span>
                </div>

                {hasApplied ? (
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/10 text-emerald-400 text-xs font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Applied
                  </span>
                ) : applyingTo === job.id ? (
                  <div className="border-t border-white/[0.06] pt-4 mt-2 space-y-3">
                    <textarea rows={3} value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} placeholder="Write a brief cover letter explaining why you're a great fit for this job..." className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40 resize-none" />
                    <div className="flex items-center gap-3">
                      <input type="number" value={proposedRate} onChange={(e) => setProposedRate(e.target.value)} placeholder="Proposed hourly rate ($)" className="w-48 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40" />
                      <button onClick={() => { onApply(job.id, coverLetter, proposedRate); setApplyingTo(null); setCoverLetter(""); setProposedRate(""); }}
                        disabled={saving}
                        className="px-5 py-2.5 rounded-xl bg-secondary text-[#0a200a] font-bold text-sm hover:bg-secondary/90 transition-all disabled:opacity-50 flex items-center gap-2">
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                        Submit Application
                      </button>
                      <button onClick={() => setApplyingTo(null)} className="px-4 py-2.5 text-white/40 text-sm hover:text-white/60 transition-colors">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setApplyingTo(job.id)}
                    className="px-5 py-2.5 rounded-xl bg-secondary/10 text-secondary font-semibold text-sm border border-secondary/20 hover:bg-secondary/20 transition-all flex items-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Apply for this Job
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ApplicationsTab({ applications }: { applications: any[] }) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-white flex items-center gap-2">
        <FileText className="w-5 h-5 text-secondary" />
        My Applications ({applications.length})
      </h3>

      {applications.length === 0 ? (
        <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-12 text-center">
          <FileText className="w-10 h-10 text-white/10 mx-auto mb-3" />
          <h4 className="text-sm font-bold text-white/50 mb-1">No applications yet</h4>
          <p className="text-xs text-white/30">Browse available jobs and submit your first application</p>
        </div>
      ) : (
        <div className="space-y-3">
          {applications.map((a: any, i: number) => {
            const app = a.application;
            const job = a.job;
            const statusColors: Record<string, string> = {
              pending: "bg-amber-500/10 text-amber-400",
              accepted: "bg-emerald-500/10 text-emerald-400",
              rejected: "bg-red-500/10 text-red-400",
              withdrawn: "bg-white/5 text-white/30",
            };

            return (
              <div key={i} className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-5 hover:border-white/10 transition-all">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-white">{job?.title || "Job"}</h4>
                    <div className="flex items-center gap-3 mt-1 text-[10px] text-white/30">
                      {job?.projectType && <span>{job.projectType}</span>}
                      {job?.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{job.location}</span>}
                      <span>Applied: {new Date(app?.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-[10px] font-semibold capitalize ${statusColors[app?.status] || statusColors.pending}`}>
                    {app?.status || "pending"}
                  </span>
                </div>
                {app?.coverLetter && <p className="text-xs text-white/30 mt-3 line-clamp-2">{app.coverLetter}</p>}
                {app?.proposedRate && <p className="text-[10px] text-white/20 mt-2">Proposed Rate: ${app.proposedRate}/hr</p>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
