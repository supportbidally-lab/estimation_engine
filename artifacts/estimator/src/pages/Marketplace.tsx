import { useState } from "react";
import { Link } from "wouter";
import { SEOHead } from "@/components/seo/SEOHead";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  HardHat, PenTool, Hammer, PaintBucket, Warehouse, ArrowRight,
  Shield, CheckCircle2, Sparkles, Clock, Star, Heart,
  Search, Phone, ShoppingCart, CalendarDays, ChevronDown,
  MapPin, ThumbsUp, Repeat, Filter, SlidersHorizontal, TrendingUp,
  Award, Zap, BadgeCheck, Tag, Eye, MessageCircle,
  DollarSign, Users, Briefcase, Upload, Mail, User, Building2, FileText, Globe,
} from "lucide-react";

const categories = [
  { id: "all", label: "All Services", icon: <Sparkles className="w-4 h-4" /> },
  { id: "estimating", label: "Estimating", icon: <HardHat className="w-4 h-4" /> },
  { id: "drafting", label: "Drafting", icon: <PenTool className="w-4 h-4" /> },
  { id: "fabrication", label: "Fabrication", icon: <Hammer className="w-4 h-4" /> },
  { id: "finishing", label: "Finishing", icon: <PaintBucket className="w-4 h-4" /> },
  { id: "installation", label: "Installation", icon: <Warehouse className="w-4 h-4" /> },
];

type Gig = {
  id: string;
  category: string;
  sellerName: string;
  sellerTitle: string;
  sellerLevel: string;
  sellerAvatar: string;
  rating: number;
  reviews: number;
  title: string;
  desc: string;
  tags: string[];
  price: string;
  delivery: string;
  ordersInQueue: number;
  thumbUrl: string;
  thumbGradient: string;
  thumbIcon: React.ReactNode;
  featured?: boolean;
  topRated?: boolean;
  repeatBuyers: number;
};

const gigs: Gig[] = [
  {
    id: "g1",
    category: "estimating",
    sellerName: "A2Z Estimating",
    sellerTitle: "Certified Millwork Estimator",
    sellerLevel: "Top Rated Plus",
    sellerAvatar: "AE",
    rating: 4.9,
    reviews: 347,
    title: "I will provide a complete millwork takeoff and bid-ready estimate",
    desc: "Full material takeoff, labor analysis, bid package with alternate pricing and value engineering options",
    tags: ["Takeoff", "Bid Package", "Value Engineering"],
    price: "499",
    delivery: "3 days",
    ordersInQueue: 12,
    thumbUrl: "",
    thumbGradient: "from-emerald-600/30 via-emerald-700/20 to-emerald-900/40",
    thumbIcon: <HardHat className="w-16 h-16 text-emerald-400/40" />,
    featured: true,
    topRated: true,
    repeatBuyers: 78,
  },
  {
    id: "g2",
    category: "estimating",
    sellerName: "ProEstimate Co",
    sellerTitle: "CPE Certified Estimator",
    sellerLevel: "Level 2",
    sellerAvatar: "PE",
    rating: 4.8,
    reviews: 189,
    title: "I will create a detailed commercial millwork cost estimate with breakdowns",
    desc: "Itemized cost estimate with material, labor, overhead, and profit breakdowns for bid submission",
    tags: ["Commercial", "Cost Breakdown", "Itemized"],
    price: "799",
    delivery: "5 days",
    ordersInQueue: 6,
    thumbUrl: "",
    thumbGradient: "from-emerald-600/20 via-green-700/15 to-emerald-900/30",
    thumbIcon: <HardHat className="w-16 h-16 text-emerald-400/30" />,
    topRated: true,
    repeatBuyers: 52,
  },
  {
    id: "g3",
    category: "drafting",
    sellerName: "ShopDraw Studio",
    sellerTitle: "Senior CAD Drafter",
    sellerLevel: "Top Rated",
    sellerAvatar: "SD",
    rating: 5.0,
    reviews: 224,
    title: "I will create production-ready millwork shop drawings in AutoCAD",
    desc: "Detailed shop drawings with sections, elevations, cut lists, and hardware schedules ready for fabrication",
    tags: ["AutoCAD", "Shop Drawings", "Cut Lists"],
    price: "349",
    delivery: "4 days",
    ordersInQueue: 9,
    thumbUrl: "",
    thumbGradient: "from-sky-600/30 via-sky-700/20 to-sky-900/40",
    thumbIcon: <PenTool className="w-16 h-16 text-sky-400/40" />,
    featured: true,
    topRated: true,
    repeatBuyers: 91,
  },
  {
    id: "g4",
    category: "drafting",
    sellerName: "DetailWorks",
    sellerTitle: "Millwork Detail Specialist",
    sellerLevel: "Level 2",
    sellerAvatar: "DW",
    rating: 4.7,
    reviews: 132,
    title: "I will draft custom cabinetry and casework shop drawings with 3D views",
    desc: "Shop drawings with 3D isometric views, assembly details, and material specifications",
    tags: ["3D Views", "Cabinetry", "Assembly"],
    price: "599",
    delivery: "6 days",
    ordersInQueue: 4,
    thumbUrl: "",
    thumbGradient: "from-sky-600/20 via-blue-700/15 to-sky-900/30",
    thumbIcon: <PenTool className="w-16 h-16 text-sky-400/30" />,
    repeatBuyers: 38,
  },
  {
    id: "g5",
    category: "fabrication",
    sellerName: "A2Z Millwork Shop",
    sellerTitle: "AWI Certified Fabricator",
    sellerLevel: "Top Rated Plus",
    sellerAvatar: "AM",
    rating: 4.9,
    reviews: 156,
    title: "I will fabricate custom architectural millwork and casework to your specs",
    desc: "Custom cabinetry, casework, paneling, and specialty millwork — premium woods, factory finish, shipped nationwide",
    tags: ["Custom Build", "AWI Quality", "Nationwide"],
    price: "2,500",
    delivery: "3 weeks",
    ordersInQueue: 3,
    thumbUrl: "",
    thumbGradient: "from-orange-600/30 via-orange-700/20 to-orange-900/40",
    thumbIcon: <Hammer className="w-16 h-16 text-orange-400/40" />,
    featured: true,
    repeatBuyers: 64,
  },
  {
    id: "g6",
    category: "finishing",
    sellerName: "FinishPro LLC",
    sellerTitle: "Finishing Specialist",
    sellerLevel: "Level 2",
    sellerAvatar: "FP",
    rating: 4.8,
    reviews: 98,
    title: "I will apply custom stain, lacquer, or specialty finish to your millwork",
    desc: "Color matching, multi-step finishing systems, lacquer, conversion varnish, and specialty coatings",
    tags: ["Color Match", "Lacquer", "Custom Stain"],
    price: "800",
    delivery: "1 week",
    ordersInQueue: 5,
    thumbUrl: "",
    thumbGradient: "from-pink-600/30 via-pink-700/20 to-pink-900/40",
    thumbIcon: <PaintBucket className="w-16 h-16 text-pink-400/40" />,
    repeatBuyers: 45,
  },
  {
    id: "g7",
    category: "installation",
    sellerName: "InstallRight Crew",
    sellerTitle: "OSHA 30 Certified",
    sellerLevel: "Top Rated",
    sellerAvatar: "IR",
    rating: 4.6,
    reviews: 201,
    title: "I will install your millwork with a professional crew — commercial & residential",
    desc: "2-person crew, on-site coordination, punch list completion, post-install walkthrough included",
    tags: ["Commercial", "Residential", "Punch List"],
    price: "850",
    delivery: "Scheduled",
    ordersInQueue: 7,
    thumbUrl: "",
    thumbGradient: "from-teal-600/30 via-teal-700/20 to-teal-900/40",
    thumbIcon: <Warehouse className="w-16 h-16 text-teal-400/40" />,
    topRated: true,
    repeatBuyers: 56,
  },
  {
    id: "g8",
    category: "estimating",
    sellerName: "BidReady Inc",
    sellerTitle: "Bid Specialist",
    sellerLevel: "Level 1",
    sellerAvatar: "BR",
    rating: 4.6,
    reviews: 74,
    title: "I will prepare a residential millwork estimate with material list",
    desc: "Detailed material list, quantity takeoff, and budget estimate for residential millwork projects",
    tags: ["Residential", "Material List", "Budget"],
    price: "299",
    delivery: "2 days",
    ordersInQueue: 8,
    thumbUrl: "",
    thumbGradient: "from-emerald-600/15 via-green-700/10 to-emerald-900/20",
    thumbIcon: <HardHat className="w-16 h-16 text-emerald-400/20" />,
    repeatBuyers: 22,
  },
];

const sortOptions = [
  { value: "recommended", label: "Recommended" },
  { value: "bestselling", label: "Best Selling" },
  { value: "rating", label: "Highest Rated" },
  { value: "price-low", label: "Price: Low to High" },
  { value: "price-high", label: "Price: High to Low" },
  { value: "newest", label: "Newest" },
];

function StarRating({ rating, size = "sm" }: { rating: number; size?: "sm" | "md" }) {
  const starSize = size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4";
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={`${starSize} ${s <= Math.floor(rating) ? "text-yellow-400 fill-yellow-400" : s <= rating ? "text-yellow-400 fill-yellow-400/50" : "text-white/15"}`}
        />
      ))}
    </div>
  );
}

function SellerBadge({ level }: { level: string }) {
  const colors = level === "Top Rated Plus"
    ? "bg-secondary/15 text-secondary border-secondary/25"
    : level === "Top Rated"
      ? "bg-blue-500/15 text-blue-400 border-blue-500/25"
      : level === "Level 2"
        ? "bg-purple-500/15 text-purple-400 border-purple-500/25"
        : "bg-white/[0.06] text-white/50 border-white/[0.08]";

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border ${colors}`}>
      {(level === "Top Rated Plus" || level === "Top Rated") && <Award className="w-3 h-3" />}
      {level}
    </span>
  );
}

function GigCard({ gig }: { gig: Gig }) {
  const [liked, setLiked] = useState(false);

  return (
    <div className="group rounded-xl border border-white/[0.06] bg-white/[0.02] overflow-hidden hover:border-white/[0.12] hover:bg-white/[0.03] transition-all duration-300 hover:shadow-xl hover:shadow-black/20 flex flex-col">
      <div className={`relative h-40 bg-gradient-to-br ${gig.thumbGradient} flex items-center justify-center overflow-hidden`}>
        {gig.thumbIcon}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />

        {gig.featured && (
          <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-secondary text-[#0a200a] text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
            <Zap className="w-3 h-3" /> Bidally's Choice
          </div>
        )}

        <button
          onClick={(e) => { e.preventDefault(); setLiked(!liked); }}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center hover:bg-black/60 transition-colors"
        >
          <Heart className={`w-4 h-4 ${liked ? "text-red-400 fill-red-400" : "text-white/70"}`} />
        </button>

        <div className="absolute bottom-3 right-3 flex items-center gap-1.5 px-2 py-1 rounded bg-black/50 backdrop-blur-sm">
          <Eye className="w-3 h-3 text-white/60" />
          <span className="text-[10px] text-white/60">{gig.ordersInQueue} in queue</span>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center gap-2.5 mb-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-secondary/30 to-secondary/10 flex items-center justify-center text-[10px] font-bold text-secondary flex-shrink-0">
            {gig.sellerAvatar}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white truncate">{gig.sellerName}</span>
              <SellerBadge level={gig.sellerLevel} />
            </div>
            <span className="text-[10px] text-white/30">{gig.sellerTitle}</span>
          </div>
        </div>

        <Link href="/meeting" className="block mb-3 flex-1">
          <h3 className="text-sm font-semibold text-white/80 leading-snug group-hover:text-white transition-colors line-clamp-2">
            {gig.title}
          </h3>
        </Link>

        <div className="flex items-center gap-2 mb-3">
          <StarRating rating={gig.rating} />
          <span className="text-xs font-bold text-yellow-400">{gig.rating}</span>
          <span className="text-[10px] text-white/30">({gig.reviews})</span>
        </div>

        <div className="flex flex-wrap gap-1.5 mb-4">
          {gig.tags.map((tag) => (
            <span key={tag} className="px-2 py-0.5 rounded text-[10px] text-white/40 bg-white/[0.04] border border-white/[0.06]">
              {tag}
            </span>
          ))}
        </div>

        {gig.repeatBuyers > 30 && (
          <div className="flex items-center gap-1.5 mb-3">
            <Repeat className="w-3 h-3 text-secondary/50" />
            <span className="text-[10px] text-white/30">{gig.repeatBuyers}% repeat buyers</span>
          </div>
        )}

        <div className="mt-auto pt-3 border-t border-white/[0.06] flex items-center justify-between">
          <div>
            <span className="text-[10px] text-white/30 uppercase tracking-wider">Starting at</span>
            <div className="text-lg font-display font-bold text-white">${gig.price}</div>
          </div>
          <Link
            href="/meeting"
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-secondary/15 border border-secondary/25 text-secondary text-xs font-semibold hover:bg-secondary/25 transition-all"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            Order Now
          </Link>
        </div>
      </div>
    </div>
  );
}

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
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary/10 border border-secondary/20 text-secondary text-xs font-semibold mb-4">
              <Briefcase className="w-3.5 h-3.5" />
              For Service Providers
            </span>
            <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-3">
              Join the Bidally <span className="text-secondary italic">Provider Network</span>
            </h2>
            <p className="text-sm text-white/40 max-w-xl mx-auto">
              Register as a millwork professional and get matched with projects. We bring the clients — you deliver expert work.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
            {[
              { icon: <DollarSign className="w-5 h-5" />, stat: "$85/hr", label: "Avg. Provider Rate", desc: "Top providers earn $120+/hr" },
              { icon: <Briefcase className="w-5 h-5" />, stat: "200+", label: "Active Projects", desc: "New projects posted weekly" },
              { icon: <Users className="w-5 h-5" />, stat: "48hrs", label: "Avg. Match Time", desc: "Get your first project fast" },
              { icon: <TrendingUp className="w-5 h-5" />, stat: "92%", label: "Provider Satisfaction", desc: "Based on provider surveys" },
            ].map((item) => (
              <div key={item.label} className="text-center p-5 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                <div className="w-10 h-10 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center mx-auto mb-3">{item.icon}</div>
                <div className="text-xl font-display font-bold text-secondary mb-0.5">{item.stat}</div>
                <div className="text-xs font-semibold text-white mb-0.5">{item.label}</div>
                <div className="text-[10px] text-white/30">{item.desc}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
            <div className="lg:col-span-2 space-y-6">
              <h3 className="text-lg font-display font-bold text-white">Why Join Bidally?</h3>
              {[
                { icon: <DollarSign className="w-4 h-4" />, title: "Competitive Pay", desc: "Set your own rates. Get paid on time, every time through secure escrow." },
                { icon: <Users className="w-4 h-4" />, title: "Steady Project Flow", desc: "We match you with clients — no chasing leads or marketing yourself." },
                { icon: <Shield className="w-4 h-4" />, title: "Payment Protection", desc: "Funds held in escrow before work begins. Guaranteed payment on approval." },
                { icon: <Award className="w-4 h-4" />, title: "Build Your Reputation", desc: "Earn badges, collect reviews, and level up to Top Rated status." },
                { icon: <Globe className="w-4 h-4" />, title: "Work Nationwide", desc: "Remote services or on-site — we have projects across the U.S." },
                { icon: <Zap className="w-4 h-4" />, title: "Dedicated Support", desc: "A Bidally project manager handles client communication for you." },
              ].map((benefit) => (
                <div key={benefit.title} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center flex-shrink-0 mt-0.5">
                    {benefit.icon}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white mb-0.5">{benefit.title}</h4>
                    <p className="text-xs text-white/35 leading-relaxed">{benefit.desc}</p>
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
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 rounded-lg bg-secondary/15 flex items-center justify-center">
                      <FileText className="w-4 h-4 text-secondary" />
                    </div>
                    <div>
                      <h3 className="text-base font-display font-bold text-white">Provider Registration</h3>
                      <p className="text-[11px] text-white/30">Fill out the form below to apply</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-white/50 mb-1.5">Full Name *</label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                        <input
                          type="text"
                          required
                          placeholder="John Smith"
                          value={formData.fullName}
                          onChange={e => handleChange("fullName", e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40 transition-colors"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-white/50 mb-1.5">Email Address *</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                        <input
                          type="email"
                          required
                          placeholder="john@company.com"
                          value={formData.email}
                          onChange={e => handleChange("email", e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40 transition-colors"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-white/50 mb-1.5">Phone Number *</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                        <input
                          type="tel"
                          required
                          placeholder="(555) 123-4567"
                          value={formData.phone}
                          onChange={e => handleChange("phone", e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40 transition-colors"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-white/50 mb-1.5">Company Name</label>
                      <div className="relative">
                        <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                        <input
                          type="text"
                          placeholder="Your Company LLC"
                          value={formData.company}
                          onChange={e => handleChange("company", e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40 transition-colors"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-white/50 mb-1.5">Primary Specialty *</label>
                      <select
                        required
                        value={formData.specialty}
                        onChange={e => handleChange("specialty", e.target.value)}
                        className="w-full px-4 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-secondary/40 transition-colors cursor-pointer"
                      >
                        {specialties.map(s => (
                          <option key={s.value} value={s.value} className="bg-[#0a200a] text-white">
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-white/50 mb-1.5">Years of Experience *</label>
                      <select
                        required
                        value={formData.experience}
                        onChange={e => handleChange("experience", e.target.value)}
                        className="w-full px-4 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-secondary/40 transition-colors cursor-pointer"
                      >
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
                      <input
                        type="url"
                        placeholder="https://yourportfolio.com"
                        value={formData.portfolio}
                        onChange={e => handleChange("portfolio", e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40 transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-white/50 mb-1.5">About You *</label>
                    <textarea
                      required
                      rows={3}
                      placeholder="Tell us about your experience, certifications, and what type of projects you specialize in..."
                      value={formData.about}
                      onChange={e => handleChange("about", e.target.value)}
                      className="w-full px-4 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-secondary/40 transition-colors resize-none"
                    />
                  </div>

                  <div className="flex items-start gap-2">
                    <input type="checkbox" required id="terms" className="mt-1 accent-[#C9A84C]" />
                    <label htmlFor="terms" className="text-xs text-white/35">
                      I agree to the Bidally <span className="text-secondary/70 underline cursor-pointer">Provider Terms of Service</span> and <span className="text-secondary/70 underline cursor-pointer">Privacy Policy</span>. I confirm the information provided is accurate.
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-secondary text-[#0a200a] font-bold text-sm hover:bg-secondary/90 transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-[#0a200a]/30 border-t-[#0a200a] rounded-full animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Briefcase className="w-4 h-4" />
                        Apply to Join Provider Network
                      </>
                    )}
                  </button>

                  <p className="text-[10px] text-white/20 text-center">
                    Applications are reviewed within 2 business days. We'll contact you at the email provided.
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

export default function Marketplace() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("recommended");

  const filtered = gigs
    .filter(g => activeCategory === "all" || g.category === activeCategory)
    .filter(g => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return g.title.toLowerCase().includes(q) || g.tags.some(t => t.toLowerCase().includes(q)) || g.sellerName.toLowerCase().includes(q);
    });

  const resultCount = filtered.length;

  return (
    <>
      <Header />
      <div className="min-h-screen bg-[#040d04]">
        <SEOHead
          title="Marketplace — Buy Millwork Services | Bidally AI"
          description="Browse and buy millwork services — estimating, drafting, fabrication, finishing, and installation from vetted professionals. Bidally AI Marketplace."
        />

        <div className="relative overflow-hidden border-b border-white/[0.04]">
          <div className="absolute inset-0">
            <div className="absolute top-0 left-1/3 w-[600px] h-[300px] bg-secondary/[0.03] rounded-full blur-[120px]" />
          </div>

          <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8 relative">
            <div className="max-w-3xl mx-auto text-center mb-8">
              <h1 className="text-3xl md:text-4xl font-display font-bold text-white mb-3">
                Find Millwork Services <span className="text-secondary italic">You Need</span>
              </h1>
              <p className="text-sm text-white/40">
                Browse services from vetted professionals. Order directly. We manage delivery.
              </p>
            </div>

            <div className="max-w-2xl mx-auto mb-6">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
                <input
                  type="text"
                  placeholder='Try "millwork estimate" or "shop drawings"'
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-32 py-3.5 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white placeholder:text-white/25 focus:outline-none focus:border-secondary/40 focus:bg-white/[0.07] transition-all text-sm"
                />
                <button className="absolute right-2 top-1/2 -translate-y-1/2 px-5 py-2 rounded-lg bg-secondary text-[#0a200a] text-sm font-semibold hover:bg-secondary/90 transition-colors">
                  Search
                </button>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 flex-wrap">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                    activeCategory === cat.id
                      ? "bg-secondary/20 text-secondary border border-secondary/30"
                      : "bg-white/[0.03] text-white/50 border border-white/[0.06] hover:bg-white/[0.06] hover:text-white/70"
                  }`}
                >
                  {cat.icon}
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <span className="text-sm text-white/50">
                <span className="font-bold text-white">{resultCount}</span> services available
              </span>
              {activeCategory !== "all" && (
                <span className="text-xs text-white/30">
                  in {categories.find(c => c.id === activeCategory)?.label}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5 text-white/30" />
                <span className="text-xs text-white/30">Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-white/[0.04] border border-white/[0.08] rounded-lg px-3 py-1.5 text-xs text-white/70 focus:outline-none focus:border-secondary/30 cursor-pointer"
                >
                  {sortOptions.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-[#0a200a] text-white">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filtered.map((gig) => (
              <GigCard key={gig.id} gig={gig} />
            ))}
          </div>

          {filtered.length === 0 && (
            <div className="text-center py-20">
              <Search className="w-12 h-12 text-white/10 mx-auto mb-4" />
              <h3 className="text-lg font-display font-bold text-white/50 mb-2">No services found</h3>
              <p className="text-sm text-white/30">Try adjusting your search or browse a different category.</p>
            </div>
          )}
        </div>

        <div className="border-t border-white/[0.04] bg-white/[0.01]">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-display font-bold text-white mb-2">How It Works</h2>
              <p className="text-sm text-white/35">Simple. Transparent. Guaranteed.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
              {[
                { num: "1", icon: <Search className="w-5 h-5" />, title: "Browse & Choose", desc: "Find the service that fits your project scope and budget" },
                { num: "2", icon: <ShoppingCart className="w-5 h-5" />, title: "Place Your Order", desc: "Submit requirements, upload drawings, and confirm your order" },
                { num: "3", icon: <BadgeCheck className="w-5 h-5" />, title: "We Deliver", desc: "Our vetted professional completes the work — managed by Bidally" },
                { num: "4", icon: <ThumbsUp className="w-5 h-5" />, title: "Review & Approve", desc: "Review deliverables, request revisions, and approve when satisfied" },
              ].map((step) => (
                <div key={step.num} className="text-center">
                  <div className="w-12 h-12 rounded-xl bg-secondary/10 border border-secondary/15 flex items-center justify-center text-secondary mx-auto mb-3">
                    {step.icon}
                  </div>
                  <h4 className="text-sm font-bold text-white mb-1">{step.title}</h4>
                  <p className="text-xs text-white/35 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.04]">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {[
                { icon: <Shield className="w-5 h-5" />, title: "Buyer Protection", desc: "Money-back guarantee on every order" },
                { icon: <BadgeCheck className="w-5 h-5" />, title: "Vetted Sellers", desc: "Every provider verified & certified" },
                { icon: <MessageCircle className="w-5 h-5" />, title: "24/7 Support", desc: "Bidally team manages your project" },
                { icon: <Repeat className="w-5 h-5" />, title: "Free Revisions", desc: "Revision rounds included in every package" },
              ].map((item) => (
                <div key={item.title} className="text-center">
                  <div className="w-10 h-10 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center mx-auto mb-3">
                    {item.icon}
                  </div>
                  <h4 className="text-xs font-bold text-white mb-1">{item.title}</h4>
                  <p className="text-[11px] text-white/30">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <ProviderRegistration />
      </div>
      <Footer />
    </>
  );
}
