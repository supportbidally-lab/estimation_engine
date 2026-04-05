import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEOHead } from "@/components/seo/SEOHead";
import { Card, CardContent, Button, Input, Label, Textarea } from "@/components/ui";
import {
  Calendar, Clock, Video, Phone, MessageSquare, CheckCircle2,
  Mail, User, Building2, FileText, ArrowRight, Sparkles,
  Globe, Shield, Zap, CalendarDays
} from "lucide-react";
import { useState, FormEvent } from "react";

const BASE = import.meta.env.VITE_API_URL || "";

const TOPICS = [
  "General Questions",
  "Platform Demo & Walkthrough",
  "Pricing & Plans",
  "Enterprise Solutions",
  "AI Takeoff & Estimating Tools",
  "Team & Account Setup",
  "Custom Integration Needs",
  "Partnership Opportunities",
  "Technical Support",
  "Other",
];

const TIME_SLOTS = [
  "9:00 AM", "9:30 AM", "10:00 AM", "10:30 AM",
  "11:00 AM", "11:30 AM", "12:00 PM", "12:30 PM",
  "1:00 PM", "1:30 PM", "2:00 PM", "2:30 PM",
  "3:00 PM", "3:30 PM", "4:00 PM", "4:30 PM",
  "5:00 PM",
];

const MEETING_TYPES = [
  {
    id: "video",
    icon: Video,
    label: "Video Call",
    desc: "Face-to-face via Google Meet or Zoom",
    duration: "30 min",
  },
  {
    id: "phone",
    icon: Phone,
    label: "Phone Call",
    desc: "Quick conversation at your convenience",
    duration: "15 min",
  },
  {
    id: "consultation",
    icon: MessageSquare,
    label: "In-Depth Consultation",
    desc: "Detailed walkthrough of your needs",
    duration: "60 min",
  },
];

const BENEFITS = [
  {
    icon: Sparkles,
    title: "Live Platform Demo",
    desc: "See Bidally AI in action with your own project drawings",
  },
  {
    icon: Shield,
    title: "Expert Guidance",
    desc: "Get personalized advice from experienced millwork estimators",
  },
  {
    icon: Zap,
    title: "Quick Answers",
    desc: "Get immediate clarity on pricing, features, and capabilities",
  },
  {
    icon: Globe,
    title: "Custom Solutions",
    desc: "Discuss enterprise needs, integrations, and team workflows",
  },
];

function getMinDate() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split("T")[0];
}

function getMaxDate() {
  const d = new Date();
  d.setDate(d.getDate() + 60);
  return d.toISOString().split("T")[0];
}

export default function Meeting() {
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    company: "",
    topic: "",
    meetingType: "video",
    preferredDate: "",
    preferredTime: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError("");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.firstName || !form.email || !form.topic || !form.preferredDate || !form.preferredTime) {
      setError("Please fill in all required fields.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`${BASE}/api/meetings/schedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to schedule meeting");
      }
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SEOHead
        title="Schedule a Meeting | Bidally AI"
        description="Have questions about Bidally AI? Schedule a meeting with our team for a demo, consultation, or quick chat about millwork estimating."
        path="/meeting"
      />
      <Header />

      <main className="min-h-screen bg-gradient-to-b from-[#0a1628] via-[#0d1f3c] to-[#0a1628]">
        <section className="relative overflow-hidden py-20 lg:py-28">
          <div className="absolute inset-0">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-secondary/5 rounded-full blur-3xl" />
            <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl" />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.06] border border-white/[0.08] mb-6">
                <CalendarDays className="w-4 h-4 text-secondary" />
                <span className="text-xs font-mono uppercase tracking-[0.2em] text-secondary/90 font-semibold">
                  Schedule a Meeting
                </span>
              </div>

              <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-white mb-6">
                Have Questions?{" "}
                <span className="text-secondary italic">Let's Talk</span>
              </h1>
              <p className="text-lg text-white/50 max-w-2xl mx-auto leading-relaxed">
                Whether you need a platform demo, pricing details, or expert advice on
                millwork estimating — our team is ready to help. Pick a time that works for you.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-16">
              {BENEFITS.map((b) => (
                <div
                  key={b.title}
                  className="flex items-start gap-3 p-4 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.05] transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center flex-shrink-0">
                    <b.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white/90">{b.title}</h3>
                    <p className="text-xs text-white/40 mt-1 leading-relaxed">{b.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {submitted ? (
              <div className="max-w-2xl mx-auto">
                <Card className="border-white/[0.08] bg-gradient-to-b from-[#0f2440] to-[#0b1a30] shadow-2xl">
                  <CardContent className="p-12 text-center">
                    <div className="w-20 h-20 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center mx-auto mb-6">
                      <CheckCircle2 className="w-10 h-10 text-green-400" />
                    </div>
                    <h2 className="text-2xl font-display font-bold text-white mb-3">
                      Meeting Request Sent!
                    </h2>
                    <p className="text-white/50 mb-2 leading-relaxed">
                      We've received your meeting request and will get back to you within
                      one business day with a confirmed time and meeting link.
                    </p>
                    <div className="mt-6 p-4 rounded-xl bg-white/[0.04] border border-white/[0.06] text-left space-y-2">
                      <div className="flex items-center gap-2 text-sm">
                        <Calendar className="w-4 h-4 text-secondary" />
                        <span className="text-white/70">Preferred Date: <span className="text-white">{form.preferredDate}</span></span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Clock className="w-4 h-4 text-secondary" />
                        <span className="text-white/70">Preferred Time: <span className="text-white">{form.preferredTime} CST</span></span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <MessageSquare className="w-4 h-4 text-secondary" />
                        <span className="text-white/70">Topic: <span className="text-white">{form.topic}</span></span>
                      </div>
                    </div>
                    <p className="text-xs text-white/30 mt-6">
                      A confirmation email has been sent to {form.email}
                    </p>
                    <Button
                      className="mt-6 bg-secondary text-primary-foreground hover:bg-secondary/90"
                      onClick={() => {
                        setSubmitted(false);
                        setForm({
                          firstName: "", lastName: "", email: "", phone: "",
                          company: "", topic: "", meetingType: "video",
                          preferredDate: "", preferredTime: "", message: "",
                        });
                      }}
                    >
                      Schedule Another Meeting
                    </Button>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
                <div className="lg:col-span-2">
                  <Card className="border-white/[0.08] bg-gradient-to-b from-[#0f2440] to-[#0b1a30] shadow-2xl">
                    <CardContent className="p-8">
                      <h2 className="text-xl font-display font-bold text-white mb-6 flex items-center gap-2">
                        <Calendar className="w-5 h-5 text-secondary" />
                        Book Your Meeting
                      </h2>

                      <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-3">
                          <Label className="text-white/70 text-xs uppercase tracking-wider">
                            Meeting Type
                          </Label>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {MEETING_TYPES.map((mt) => (
                              <button
                                key={mt.id}
                                type="button"
                                onClick={() => handleChange("meetingType", mt.id)}
                                className={`p-4 rounded-xl border text-left transition-all ${
                                  form.meetingType === mt.id
                                    ? "border-secondary bg-secondary/10"
                                    : "border-white/[0.08] bg-white/[0.02] hover:border-white/[0.15]"
                                }`}
                              >
                                <mt.icon className={`w-5 h-5 mb-2 ${form.meetingType === mt.id ? "text-secondary" : "text-white/40"}`} />
                                <div className={`text-sm font-semibold ${form.meetingType === mt.id ? "text-white" : "text-white/70"}`}>
                                  {mt.label}
                                </div>
                                <div className="text-[11px] text-white/35 mt-1">{mt.desc}</div>
                                <div className={`text-[10px] mt-2 font-mono ${form.meetingType === mt.id ? "text-secondary" : "text-white/25"}`}>
                                  {mt.duration}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-white/70 text-xs uppercase tracking-wider" htmlFor="firstName">
                              First Name <span className="text-red-400">*</span>
                            </Label>
                            <Input
                              id="firstName"
                              value={form.firstName}
                              onChange={(e) => handleChange("firstName", e.target.value)}
                              placeholder="John"
                              className="bg-white/[0.04] border-white/[0.1] text-white placeholder:text-white/25 focus-visible:ring-secondary"
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-white/70 text-xs uppercase tracking-wider" htmlFor="lastName">
                              Last Name
                            </Label>
                            <Input
                              id="lastName"
                              value={form.lastName}
                              onChange={(e) => handleChange("lastName", e.target.value)}
                              placeholder="Doe"
                              className="bg-white/[0.04] border-white/[0.1] text-white placeholder:text-white/25 focus-visible:ring-secondary"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-white/70 text-xs uppercase tracking-wider" htmlFor="email">
                              Email Address <span className="text-red-400">*</span>
                            </Label>
                            <Input
                              id="email"
                              type="email"
                              value={form.email}
                              onChange={(e) => handleChange("email", e.target.value)}
                              placeholder="john@company.com"
                              className="bg-white/[0.04] border-white/[0.1] text-white placeholder:text-white/25 focus-visible:ring-secondary"
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-white/70 text-xs uppercase tracking-wider" htmlFor="phone">
                              Phone Number
                            </Label>
                            <Input
                              id="phone"
                              type="tel"
                              value={form.phone}
                              onChange={(e) => handleChange("phone", e.target.value)}
                              placeholder="(512) 555-0100"
                              className="bg-white/[0.04] border-white/[0.1] text-white placeholder:text-white/25 focus-visible:ring-secondary"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-white/70 text-xs uppercase tracking-wider" htmlFor="company">
                            Company Name
                          </Label>
                          <Input
                            id="company"
                            value={form.company}
                            onChange={(e) => handleChange("company", e.target.value)}
                            placeholder="Your company or organization"
                            className="bg-white/[0.04] border-white/[0.1] text-white placeholder:text-white/25 focus-visible:ring-secondary"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label className="text-white/70 text-xs uppercase tracking-wider" htmlFor="topic">
                            Meeting Topic <span className="text-red-400">*</span>
                          </Label>
                          <select
                            id="topic"
                            value={form.topic}
                            onChange={(e) => handleChange("topic", e.target.value)}
                            className="flex h-11 w-full rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-sm text-white ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-all shadow-sm"
                            required
                          >
                            <option value="" className="bg-[#0a200a] text-white/50">Select a topic...</option>
                            {TOPICS.map((t) => (
                              <option key={t} value={t} className="bg-[#0a200a] text-white">
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-white/70 text-xs uppercase tracking-wider" htmlFor="preferredDate">
                              Preferred Date <span className="text-red-400">*</span>
                            </Label>
                            <Input
                              id="preferredDate"
                              type="date"
                              value={form.preferredDate}
                              onChange={(e) => handleChange("preferredDate", e.target.value)}
                              min={getMinDate()}
                              max={getMaxDate()}
                              className="bg-white/[0.04] border-white/[0.1] text-white focus-visible:ring-secondary [color-scheme:dark]"
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-white/70 text-xs uppercase tracking-wider" htmlFor="preferredTime">
                              Preferred Time (CST) <span className="text-red-400">*</span>
                            </Label>
                            <select
                              id="preferredTime"
                              value={form.preferredTime}
                              onChange={(e) => handleChange("preferredTime", e.target.value)}
                              className="flex h-11 w-full rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-sm text-white ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-all shadow-sm"
                              required
                            >
                              <option value="" className="bg-[#0a200a] text-white/50">Select a time...</option>
                              {TIME_SLOTS.map((t) => (
                                <option key={t} value={t} className="bg-[#0a200a] text-white">
                                  {t}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-white/70 text-xs uppercase tracking-wider" htmlFor="message">
                            Additional Details
                          </Label>
                          <Textarea
                            id="message"
                            value={form.message}
                            onChange={(e) => handleChange("message", e.target.value)}
                            placeholder="Tell us more about what you'd like to discuss, any specific questions, or project details..."
                            rows={4}
                            className="bg-white/[0.04] border-white/[0.1] text-white placeholder:text-white/25 focus-visible:ring-secondary resize-y"
                          />
                        </div>

                        {error && (
                          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300 text-sm">
                            {error}
                          </div>
                        )}

                        <Button
                          type="submit"
                          disabled={submitting}
                          className="w-full h-12 bg-secondary text-primary-foreground hover:bg-secondary/90 text-base font-semibold shadow-lg"
                        >
                          {submitting ? (
                            <>
                              <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin mr-2" />
                              Scheduling...
                            </>
                          ) : (
                            <>
                              Schedule Meeting
                              <ArrowRight className="w-4 h-4 ml-2" />
                            </>
                          )}
                        </Button>

                        <p className="text-[11px] text-white/25 text-center">
                          All times are in Central Standard Time (CST). We'll confirm your
                          meeting within one business day.
                        </p>
                      </form>
                    </CardContent>
                  </Card>
                </div>

                <div className="space-y-6">
                  <Card className="border-white/[0.08] bg-gradient-to-b from-[#0f2440] to-[#0b1a30] shadow-2xl">
                    <CardContent className="p-6">
                      <h3 className="text-sm font-display font-bold text-white mb-4 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-secondary" />
                        Availability
                      </h3>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                          <span className="text-sm text-white/60">Monday - Friday</span>
                          <span className="text-sm text-white font-medium">9 AM - 5 PM CST</span>
                        </div>
                        <div className="flex items-center justify-between p-3 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                          <span className="text-sm text-white/60">Saturday</span>
                          <span className="text-sm text-white/40">By appointment</span>
                        </div>
                        <div className="flex items-center justify-between p-3 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                          <span className="text-sm text-white/60">Sunday</span>
                          <span className="text-sm text-white/40">Closed</span>
                        </div>
                      </div>
                      <p className="text-[11px] text-white/25 mt-3">
                        Response time: within 1 business day
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="border-white/[0.08] bg-gradient-to-b from-[#0f2440] to-[#0b1a30] shadow-2xl">
                    <CardContent className="p-6">
                      <h3 className="text-sm font-display font-bold text-white mb-4 flex items-center gap-2">
                        <Mail className="w-4 h-4 text-secondary" />
                        Prefer Email?
                      </h3>
                      <p className="text-sm text-white/50 mb-3 leading-relaxed">
                        Not ready for a call? Send us your questions directly.
                      </p>
                      <a
                        href="mailto:support@bidally.ai"
                        className="flex items-center gap-2 text-sm text-secondary hover:text-secondary/80 transition-colors font-medium"
                      >
                        support@bidally.ai
                        <ArrowRight className="w-3 h-3" />
                      </a>
                    </CardContent>
                  </Card>

                  <Card className="border-white/[0.08] bg-gradient-to-b from-[#0f2440] to-[#0b1a30] shadow-2xl">
                    <CardContent className="p-6">
                      <h3 className="text-sm font-display font-bold text-white mb-4 flex items-center gap-2">
                        <Phone className="w-4 h-4 text-secondary" />
                        Call Us
                      </h3>
                      <a
                        href="tel:+15125476984"
                        className="flex items-center gap-2 text-sm text-secondary hover:text-secondary/80 transition-colors font-medium"
                      >
                        +1 (512) 547-6984
                        <ArrowRight className="w-3 h-3" />
                      </a>
                      <p className="text-[11px] text-white/25 mt-2">
                        Available Monday - Friday, 9 AM - 5 PM CST
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="border-secondary/20 bg-gradient-to-b from-secondary/[0.08] to-secondary/[0.03] shadow-2xl">
                    <CardContent className="p-6">
                      <h3 className="text-sm font-display font-bold text-white mb-2 flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-secondary" />
                        A2Z Millwork Design LLC
                      </h3>
                      <p className="text-xs text-white/40 leading-relaxed">
                        The engineering force behind Bidally AI. AWI Gold Partner with
                        offices in Austin, TX and Windsor, ON.
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
