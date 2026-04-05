import { useState } from "react";
import { Link } from "wouter";
import { SEOHead } from "@/components/seo/SEOHead";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  HardHat, PenTool, Hammer, PaintBucket, Warehouse, ArrowRight,
  Shield, CheckCircle2, Clock, Phone, ChevronRight,
  ThumbsUp, TrendingUp, Award, Zap, BadgeCheck, MessageCircle,
  DollarSign, Users, Briefcase, Mail, User, Building2, FileText, Globe,
  ClipboardList, Ruler, Layers, Star, CalendarCheck,
} from "lucide-react";

const services = [
  {
    icon: <HardHat className="w-7 h-7" />,
    title: "Millwork Estimating",
    desc: "Complete material takeoffs, labor analysis, and bid-ready cost estimates for commercial and residential millwork projects.",
    deliverables: ["Material Takeoff Report", "Labor Cost Analysis", "Bid-Ready Estimate Package", "Value Engineering Options"],
    turnaround: "3–5 business days",
    starting: "$499",
    popular: true,
  },
  {
    icon: <PenTool className="w-7 h-7" />,
    title: "CAD & Shop Drawings",
    desc: "Production-ready shop drawings with sections, elevations, cut lists, and hardware schedules — AutoCAD, Revit, or SketchUp.",
    deliverables: ["Detailed Shop Drawings", "Cut Lists & Hardware Schedules", "3D Isometric Views", "Assembly Details"],
    turnaround: "4–7 business days",
    starting: "$349",
    popular: true,
  },
  {
    icon: <Hammer className="w-7 h-7" />,
    title: "Millwork Fabrication",
    desc: "Custom cabinetry, casework, paneling, and specialty millwork built to AWI standards. Premium woods, factory finish, shipped nationwide.",
    deliverables: ["Custom Built Millwork", "AWI-Certified Quality", "Factory-Applied Finish", "Crated & Shipped Nationwide"],
    turnaround: "2–4 weeks",
    starting: "$2,500",
  },
  {
    icon: <PaintBucket className="w-7 h-7" />,
    title: "Finishing & Coating",
    desc: "Expert color matching, multi-step finishing systems — lacquer, conversion varnish, stain, and specialty coatings for any millwork.",
    deliverables: ["Color Match Samples", "Multi-Step Finish Systems", "Lacquer & Varnish Application", "Touch-Up & Repair"],
    turnaround: "1–2 weeks",
    starting: "$800",
  },
  {
    icon: <Warehouse className="w-7 h-7" />,
    title: "Millwork Installation",
    desc: "Professional installation crews for commercial and residential projects. On-site coordination, punch list completion, and post-install walkthrough.",
    deliverables: ["Certified Install Crew", "On-Site Coordination", "Punch List Completion", "Post-Install Walkthrough"],
    turnaround: "Scheduled",
    starting: "$850",
  },
  {
    icon: <Ruler className="w-7 h-7" />,
    title: "Project Management",
    desc: "End-to-end millwork project oversight — from procurement to punch list. Dedicated PM, weekly reports, and timeline management.",
    deliverables: ["Dedicated Project Manager", "Weekly Status Reports", "Timeline & Budget Tracking", "Vendor Coordination"],
    turnaround: "Ongoing",
    starting: "$1,200/mo",
  },
];

const processSteps = [
  {
    num: "01",
    title: "Tell Us What You Need",
    desc: "Describe your project, upload drawings or specifications, and select the services you require. Our team reviews every request personally.",
    icon: <ClipboardList className="w-6 h-6" />,
  },
  {
    num: "02",
    title: "We Match You With Experts",
    desc: "Based on your project scope, timeline, and budget, we assign vetted professionals from our network who specialize in your exact needs.",
    icon: <Users className="w-6 h-6" />,
  },
  {
    num: "03",
    title: "Work Gets Delivered",
    desc: "Your assigned professional completes the work under Bidally's oversight. You receive deliverables on time with quality guaranteed.",
    icon: <Layers className="w-6 h-6" />,
  },
  {
    num: "04",
    title: "Review & Approve",
    desc: "Review all deliverables, request revisions if needed, and approve when you're satisfied. Payment is released only after your approval.",
    icon: <ThumbsUp className="w-6 h-6" />,
  },
];

const specialties = [
  { value: "", label: "Select your specialty" },
  { value: "estimating", label: "Millwork Estimating" },
  { value: "drafting", label: "CAD / Shop Drawings" },
  { value: "fabrication", label: "Millwork Fabrication" },
  { value: "finishing", label: "Finishing & Coating" },
  { value: "installation", label: "Millwork Installation" },
  { value: "project-management", label: "Project Management" },
  { value: "design", label: "Millwork Design" },
  { value: "other", label: "Other" },
];

function ServiceCard({ service }: { service: typeof services[0] }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] overflow-hidden hover:border-white/[0.1] transition-all duration-300 group">
      <div className="p-6 md:p-8">
        <div className="flex items-start gap-5">
          <div className="w-14 h-14 rounded-xl bg-secondary/10 border border-secondary/15 text-secondary flex items-center justify-center flex-shrink-0">
            {service.icon}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <h3 className="text-xl font-display font-bold text-white">{service.title}</h3>
              {service.popular && (
                <span className="px-2.5 py-0.5 rounded-full bg-secondary/15 text-secondary text-[10px] font-bold uppercase tracking-wider border border-secondary/20">
                  Most Requested
                </span>
              )}
            </div>
            <p className="text-sm text-white/45 leading-relaxed mb-4">{service.desc}</p>

            <div className="flex flex-wrap items-center gap-4 mb-4">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-white/25" />
                <span className="text-xs text-white/40">{service.turnaround}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5 text-secondary/60" />
                <span className="text-xs text-white/40">Starting at <span className="text-white font-semibold">{service.starting}</span></span>
              </div>
            </div>

            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1.5 text-xs text-secondary/70 hover:text-secondary transition-colors"
            >
              {expanded ? "Hide details" : "View deliverables"}
              <ChevronRight className={`w-3.5 h-3.5 transition-transform duration-200 ${expanded ? "rotate-90" : ""}`} />
            </button>

            {expanded && (
              <div className="mt-4 pt-4 border-t border-white/[0.06]">
                <p className="text-[10px] text-white/30 uppercase tracking-wider font-semibold mb-3">What You'll Receive</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {service.deliverables.map((d) => (
                    <div key={d} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-secondary/50 flex-shrink-0" />
                      <span className="text-xs text-white/50">{d}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link
            href="/meeting"
            className="hidden md:inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-secondary/10 border border-secondary/20 text-secondary text-sm font-semibold hover:bg-secondary/20 transition-all flex-shrink-0"
          >
            Get Started
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <Link
          href="/meeting"
          className="md:hidden mt-4 w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-secondary/10 border border-secondary/20 text-secondary text-sm font-semibold hover:bg-secondary/20 transition-all"
        >
          Get Started
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

function ProviderRegistration() {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    company: "",
    specialty: "",
    experience: "",
    portfolio: "",
    about: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await new Promise(res => setTimeout(res, 1500));
    setSubmitting(false);
    setSubmitted(true);
  };

  return (
    <div id="provider-registration" className="border-t border-white/[0.04]">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary/10 border border-secondary/20 text-secondary text-xs font-semibold mb-5">
              <Briefcase className="w-3.5 h-3.5" />
              For Millwork Professionals
            </span>
            <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">
              Join Our <span className="text-secondary italic">Provider Network</span>
            </h2>
            <p className="text-sm text-white/40 max-w-2xl mx-auto leading-relaxed">
              We're always looking for skilled millwork professionals — estimators, drafters, fabricators, finishers, and installers. 
              Register below and our team will review your application within 2 business days.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-14">
            {[
              { icon: <DollarSign className="w-5 h-5" />, stat: "$15/hr", label: "Avg. Provider Rate" },
              { icon: <Briefcase className="w-5 h-5" />, stat: "200+", label: "Active Projects" },
              { icon: <CalendarCheck className="w-5 h-5" />, stat: "48hrs", label: "Avg. Match Time" },
              { icon: <Star className="w-5 h-5" />, stat: "92%", label: "Provider Satisfaction" },
            ].map((item) => (
              <div key={item.label} className="text-center p-5 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                <div className="w-10 h-10 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center mx-auto mb-3">{item.icon}</div>
                <div className="text-xl font-display font-bold text-secondary">{item.stat}</div>
                <div className="text-[11px] text-white/40 mt-0.5">{item.label}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
            <div className="lg:col-span-2 space-y-5">
              <h3 className="text-lg font-display font-bold text-white mb-2">Why Providers Choose Bidally</h3>
              {[
                { icon: <DollarSign className="w-4 h-4" />, title: "Competitive Pay", desc: "Set your own rates. Get paid on time, every time through secure escrow." },
                { icon: <Users className="w-4 h-4" />, title: "Steady Project Flow", desc: "We match you with clients — no chasing leads or marketing yourself." },
                { icon: <Shield className="w-4 h-4" />, title: "Payment Protection", desc: "Funds held in escrow before work begins. Guaranteed payment on approval." },
                { icon: <Award className="w-4 h-4" />, title: "Build Your Reputation", desc: "Earn badges, collect reviews, and level up to Top Rated status." },
                { icon: <Globe className="w-4 h-4" />, title: "Work Nationwide", desc: "Remote services or on-site — we have projects across the U.S." },
                { icon: <Zap className="w-4 h-4" />, title: "Dedicated Support", desc: "A Bidally project manager handles client communication for you." },
              ].map((b) => (
                <div key={b.title} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center flex-shrink-0 mt-0.5">{b.icon}</div>
                  <div>
                    <h4 className="text-sm font-bold text-white mb-0.5">{b.title}</h4>
                    <p className="text-xs text-white/35 leading-relaxed">{b.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-3">
              {submitted ? (
                <div className="rounded-2xl bg-white/[0.03] border border-secondary/20 p-10 text-center">
                  <div className="w-16 h-16 rounded-full bg-secondary/15 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 className="w-8 h-8 text-secondary" />
                  </div>
                  <h3 className="text-xl font-display font-bold text-white mb-2">Application Submitted!</h3>
                  <p className="text-sm text-white/40 mb-4 max-w-md mx-auto">
                    Thank you for applying to join the Bidally Provider Network. Our team will review your application and get back to you within 2 business days.
                  </p>
                  <p className="text-xs text-white/25">Check your email for a confirmation.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="rounded-2xl bg-white/[0.03] border border-white/[0.08] p-6 md:p-8 space-y-5">
                  <div className="flex items-center gap-3 mb-1">
                    <div className="w-8 h-8 rounded-lg bg-secondary/15 flex items-center justify-center">
                      <FileText className="w-4 h-4 text-secondary" />
                    </div>
                    <div>
                      <h3 className="text-base font-display font-bold text-white">Provider Application</h3>
                      <p className="text-[11px] text-white/30">All fields marked * are required</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-white/50 mb-1.5">Full Name *</label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                        <input type="text" required placeholder="John Smith" value={formData.fullName} onChange={e => handleChange("fullName", e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40 transition-colors" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-white/50 mb-1.5">Email Address *</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                        <input type="email" required placeholder="john@company.com" value={formData.email} onChange={e => handleChange("email", e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40 transition-colors" />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-white/50 mb-1.5">Phone Number *</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                        <input type="tel" required placeholder="(555) 123-4567" value={formData.phone} onChange={e => handleChange("phone", e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40 transition-colors" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-white/50 mb-1.5">Company Name</label>
                      <div className="relative">
                        <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                        <input type="text" placeholder="Your Company LLC" value={formData.company} onChange={e => handleChange("company", e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40 transition-colors" />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-white/50 mb-1.5">Primary Specialty *</label>
                      <select required value={formData.specialty} onChange={e => handleChange("specialty", e.target.value)} className="w-full px-4 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-secondary/40 transition-colors cursor-pointer">
                        {specialties.map(s => (
                          <option key={s.value} value={s.value} className="bg-[#0a200a] text-white">{s.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-white/50 mb-1.5">Years of Experience *</label>
                      <select required value={formData.experience} onChange={e => handleChange("experience", e.target.value)} className="w-full px-4 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-secondary/40 transition-colors cursor-pointer">
                        <option value="" className="bg-[#0a200a]">Select experience</option>
                        <option value="1-3" className="bg-[#0a200a]">1–3 years</option>
                        <option value="3-5" className="bg-[#0a200a]">3–5 years</option>
                        <option value="5-10" className="bg-[#0a200a]">5–10 years</option>
                        <option value="10+" className="bg-[#0a200a]">10+ years</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-white/50 mb-1.5">Portfolio / Website URL</label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                      <input type="url" placeholder="https://yourportfolio.com" value={formData.portfolio} onChange={e => handleChange("portfolio", e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40 transition-colors" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-white/50 mb-1.5">About You *</label>
                    <textarea required rows={3} placeholder="Tell us about your experience, certifications, and what type of projects you specialize in..." value={formData.about} onChange={e => handleChange("about", e.target.value)} className="w-full px-4 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40 transition-colors resize-none" />
                  </div>

                  <div className="flex items-start gap-2">
                    <input type="checkbox" required id="terms" className="mt-1 accent-[#C9A84C]" />
                    <label htmlFor="terms" className="text-xs text-white/35">
                      I agree to the Bidally <span className="text-secondary/70 underline cursor-pointer">Provider Terms of Service</span> and <span className="text-secondary/70 underline cursor-pointer">Privacy Policy</span>. I confirm the information provided is accurate.
                    </label>
                  </div>

                  <button type="submit" disabled={submitting} className="w-full py-3 rounded-xl bg-secondary text-[#0a200a] font-bold text-sm hover:bg-secondary/90 transition-all disabled:opacity-60 flex items-center justify-center gap-2">
                    {submitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-[#0a200a]/30 border-t-[#0a200a] rounded-full animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Briefcase className="w-4 h-4" />
                        Submit Application
                      </>
                    )}
                  </button>

                  <p className="text-[10px] text-white/20 text-center">
                    Applications reviewed within 2 business days. We'll contact you at the email provided.
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Outsource() {
  return (
    <>
      <Header />
      <div className="min-h-screen bg-[#040d04]">
        <SEOHead
          title="Outsource — Millwork Services & Provider Network | Bidally AI"
          description="Hire expert millwork professionals for estimating, drafting, fabrication, finishing, and installation. Or join as a provider and grow your business with Bidally AI."
        />

        <div className="relative overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-0 left-1/4 w-[700px] h-[400px] bg-secondary/[0.03] rounded-full blur-[140px]" />
            <div className="absolute bottom-0 right-1/4 w-[500px] h-[300px] bg-emerald-600/[0.02] rounded-full blur-[120px]" />
          </div>

          <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 relative">
            <div className="max-w-3xl mx-auto text-center">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary/10 border border-secondary/20 text-secondary text-xs font-semibold mb-6">
                <Zap className="w-3.5 h-3.5" />
                Bidally AI Outsource
              </span>
              <h1 className="text-4xl md:text-5xl font-display font-bold text-white mb-5 leading-tight">
                Expert Millwork Services,<br />
                <span className="text-secondary italic">Delivered With Confidence</span>
              </h1>
              <p className="text-base text-white/40 leading-relaxed max-w-2xl mx-auto mb-3">
                You don't know the service provider — and you shouldn't have to. We vet every professional, manage every project, and run a 5-level quality check on every deliverable before your money is spent.
              </p>
              <p className="text-sm text-secondary/60 font-semibold mb-8">
                Your payment is only released after you approve the work.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <a
                  href="#services"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-secondary text-[#0a200a] font-bold text-sm hover:bg-secondary/90 transition-all"
                >
                  <ClipboardList className="w-4 h-4" />
                  Hire a Professional
                </a>
                <a
                  href="#provider-registration"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-white/[0.06] border border-white/[0.1] text-white font-semibold text-sm hover:bg-white/[0.1] transition-all"
                >
                  <Briefcase className="w-4 h-4" />
                  Register as a Provider
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.04] bg-white/[0.01]">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
              {[
                { num: "$12M+", label: "Services Delivered" },
                { num: "2,400+", label: "Projects Completed" },
                { num: "98%", label: "Client Satisfaction" },
                { num: "350+", label: "Vetted Professionals" },
              ].map((s) => (
                <div key={s.label} className="text-center">
                  <div className="text-2xl md:text-3xl font-display font-bold text-secondary">{s.num}</div>
                  <div className="text-xs text-white/35 mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div id="services" className="border-t border-white/[0.04]">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="max-w-3xl mx-auto text-center mb-14">
              <h2 className="text-3xl font-display font-bold text-white mb-3">Services You Can Hire</h2>
              <p className="text-sm text-white/40 leading-relaxed">
                From estimating to installation, we provide end-to-end millwork services through our network of vetted professionals. 
                Every project is managed by Bidally to ensure quality and on-time delivery.
              </p>
            </div>
            <div className="max-w-4xl mx-auto space-y-4">
              {services.map((service) => (
                <ServiceCard key={service.title} service={service} />
              ))}
            </div>

            <div className="max-w-4xl mx-auto mt-10">
              <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] p-8 text-center">
                <h3 className="text-lg font-display font-bold text-white mb-2">Need a custom scope?</h3>
                <p className="text-sm text-white/35 mb-5 max-w-lg mx-auto">
                  If your project requires multiple services or a custom combination, book a consultation and we'll build a tailored package for you.
                </p>
                <Link
                  href="/meeting"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-secondary/15 border border-secondary/25 text-secondary font-semibold text-sm hover:bg-secondary/25 transition-all"
                >
                  <Phone className="w-4 h-4" />
                  Book a Free Consultation
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.04] bg-white/[0.01]">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="max-w-3xl mx-auto text-center mb-14">
              <h2 className="text-3xl font-display font-bold text-white mb-3">How It Works</h2>
              <p className="text-sm text-white/40">A simple, managed process from request to delivery.</p>
            </div>
            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
              {processSteps.map((step, i) => (
                <div key={step.num} className="flex items-start gap-5 p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
                  <div className="w-12 h-12 rounded-xl bg-secondary/10 border border-secondary/15 text-secondary flex items-center justify-center flex-shrink-0">
                    {step.icon}
                  </div>
                  <div>
                    <div className="text-[10px] text-secondary/50 font-bold uppercase tracking-wider mb-1">Step {step.num}</div>
                    <h4 className="text-sm font-bold text-white mb-1.5">{step.title}</h4>
                    <p className="text-xs text-white/35 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.04] bg-white/[0.01]">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="max-w-3xl mx-auto text-center mb-6">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary/10 border border-secondary/20 text-secondary text-xs font-semibold mb-5">
                <Shield className="w-3.5 h-3.5" />
                Quality Guaranteed
              </span>
              <h2 className="text-3xl font-display font-bold text-white mb-4">
                You Don't Know the Provider.<br />
                <span className="text-secondary italic">We Make Sure You Don't Have To.</span>
              </h2>
              <p className="text-sm text-white/40 leading-relaxed max-w-2xl mx-auto">
                Every deliverable goes through our rigorous 5-level quality check before it reaches you. Your money is held securely and only released after you review and approve the work.
              </p>
            </div>

            <div className="max-w-4xl mx-auto mt-12">
              <div className="relative">
                <div className="absolute left-6 top-0 bottom-0 w-px bg-gradient-to-b from-secondary/30 via-secondary/15 to-transparent hidden md:block" />
                <div className="space-y-6">
                  {[
                    { level: "1", title: "Provider Vetting", desc: "Every professional is background-checked, credential-verified, and portfolio-reviewed before joining the Bidally network. Only qualified experts are accepted.", icon: <BadgeCheck className="w-5 h-5" /> },
                    { level: "2", title: "Scope & Requirements Review", desc: "Before work begins, our project manager reviews your requirements with the assigned provider to ensure alignment on scope, deliverables, and timeline.", icon: <ClipboardList className="w-5 h-5" /> },
                    { level: "3", title: "In-Progress Quality Audit", desc: "During execution, we conduct milestone check-ins and spot audits to catch issues early — before they become costly rework.", icon: <Layers className="w-5 h-5" /> },
                    { level: "4", title: "Final Deliverable Inspection", desc: "Every completed deliverable is reviewed by a Bidally quality specialist against industry standards, your specifications, and our internal benchmarks.", icon: <Award className="w-5 h-5" /> },
                    { level: "5", title: "Client Approval Gate", desc: "You receive the deliverable, review it, and request revisions if needed. Your payment is only released after you approve. Full money-back guarantee if standards aren't met.", icon: <ThumbsUp className="w-5 h-5" /> },
                  ].map((check) => (
                    <div key={check.level} className="flex items-start gap-5 md:pl-2">
                      <div className="w-12 h-12 rounded-xl bg-secondary/15 border border-secondary/20 text-secondary flex items-center justify-center flex-shrink-0 relative z-10">
                        {check.icon}
                      </div>
                      <div className="flex-1 pb-2">
                        <div className="flex items-center gap-3 mb-1.5">
                          <span className="text-[10px] font-bold text-secondary/50 uppercase tracking-wider">Level {check.level}</span>
                        </div>
                        <h4 className="text-sm font-bold text-white mb-1">{check.title}</h4>
                        <p className="text-xs text-white/35 leading-relaxed">{check.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="max-w-4xl mx-auto mt-12">
              <div className="rounded-2xl bg-secondary/[0.06] border border-secondary/15 p-8 text-center">
                <div className="flex items-center justify-center gap-2 mb-3">
                  <Shield className="w-5 h-5 text-secondary" />
                  <h3 className="text-lg font-display font-bold text-white">Your Money Is Protected</h3>
                </div>
                <p className="text-sm text-white/40 leading-relaxed max-w-xl mx-auto">
                  Funds are held in secure escrow from the moment you place an order. Payment is only released to the provider after all 5 quality levels are cleared and you give your final approval. If the work doesn't meet standards, you get a full refund.
                </p>
              </div>
            </div>
          </div>
        </div>

        <ProviderRegistration />
      </div>
      <Footer />
    </>
  );
}
