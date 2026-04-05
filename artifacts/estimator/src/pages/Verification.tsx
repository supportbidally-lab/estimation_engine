import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button, Card, CardContent } from "@/components/ui";
import {
  ArrowLeft, Loader2, Mail, Phone, Shield, CheckCircle2,
  AlertCircle, Send, RefreshCw,
} from "lucide-react";
import { Link } from "wouter";

const BASE = () => import.meta.env.BASE_URL.replace(/\/$/, "");

interface VerificationStatus {
  email: string | null;
  emailVerified: boolean;
  phoneNumber: string | null;
  phoneVerified: boolean;
  hasEmail: boolean;
  hasPhone: boolean;
}

type VerifyTab = "email" | "phone";

export default function Verification() {
  const { isAuthenticated, isLoading: authLoading, login } = useAuth();
  const [status, setStatus] = useState<VerificationStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<VerifyTab>("email");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [phoneInput, setPhoneInput] = useState("");
  const [expiresIn, setExpiresIn] = useState(0);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const loadStatus = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const r = await fetch(`${BASE()}/api/verify/status`, { credentials: "include" });
      if (r.ok) {
        const d = await r.json();
        setStatus(d.data);
        if (d.data.phoneNumber) {
          setPhoneInput("");
        }
      }
    } catch {}
    setLoading(false);
  }, [isAuthenticated]);

  useEffect(() => { loadStatus(); }, [loadStatus]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown(c => Math.max(0, c - 1)), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  useEffect(() => {
    if (expiresIn <= 0) return;
    const timer = setInterval(() => setExpiresIn(e => Math.max(0, e - 1)), 1000);
    return () => clearInterval(timer);
  }, [expiresIn]);

  const handleSendOTP = async () => {
    setSending(true);
    setMessage(null);
    setOtpDigits(["", "", "", "", "", ""]);

    const body: any = { type: activeTab };
    if (activeTab === "phone" && phoneInput.trim()) {
      body.phoneNumber = phoneInput.trim();
    }

    try {
      const r = await fetch(`${BASE()}/api/verify/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      const d = await r.json();

      if (!r.ok) {
        setMessage({ text: d.error || "Failed to send code", type: "error" });
        if (d.retryAfter) setCountdown(d.retryAfter);
      } else {
        setCodeSent(true);
        setMessage({ text: d.data.message, type: "success" });
        setCountdown(60);
        setExpiresIn(d.data.expiresInSeconds || 300);
        setTimeout(() => inputRefs.current[0]?.focus(), 100);
        loadStatus();
      }
    } catch {
      setMessage({ text: "Network error. Please try again.", type: "error" });
    }
    setSending(false);
  };

  const handleVerifyOTP = async () => {
    const code = otpDigits.join("");
    if (code.length !== 6) return;

    setVerifying(true);
    setMessage(null);

    try {
      const r = await fetch(`${BASE()}/api/verify/check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ type: activeTab, code }),
      });
      const d = await r.json();

      if (!r.ok) {
        setMessage({ text: d.error || "Verification failed", type: "error" });
        setOtpDigits(["", "", "", "", "", ""]);
        inputRefs.current[0]?.focus();
      } else {
        setMessage({ text: d.data.message, type: "success" });
        setCodeSent(false);
        setExpiresIn(0);
        loadStatus();
      }
    } catch {
      setMessage({ text: "Network error. Please try again.", type: "error" });
    }
    setVerifying(false);
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value && !/^\d$/.test(value)) return;

    const newDigits = [...otpDigits];
    newDigits[index] = value;
    setOtpDigits(newDigits);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    if (newDigits.every(d => d !== "") && newDigits.join("").length === 6) {
      setTimeout(() => {
        const code = newDigits.join("");
        if (code.length === 6) handleVerifyOTP();
      }, 200);
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted.length === 0) return;
    const newDigits = [...otpDigits];
    for (let i = 0; i < pasted.length && i < 6; i++) {
      newDigits[i] = pasted[i];
    }
    setOtpDigits(newDigits);
    const nextEmpty = newDigits.findIndex(d => d === "");
    if (nextEmpty !== -1) {
      inputRefs.current[nextEmpty]?.focus();
    } else {
      inputRefs.current[5]?.focus();
    }
  };

  const switchTab = (tab: VerifyTab) => {
    setActiveTab(tab);
    setCodeSent(false);
    setMessage(null);
    setOtpDigits(["", "", "", "", "", ""]);
    setExpiresIn(0);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-cream">
        <Header />
        <div className="flex items-center justify-center py-32">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-cream">
        <Header />
        <div className="text-center py-32 space-y-4">
          <Shield className="w-12 h-12 mx-auto text-muted-foreground/30" />
          <p className="text-muted-foreground">Sign in to verify your identity</p>
          <Button onClick={() => login()} variant="secondary">Sign In</Button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream">
      <Header />
      <main className="max-w-lg mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/account">
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-display font-bold text-primary">Verification</h1>
            <p className="text-xs text-muted-foreground">
              Verify your email and phone number for account security
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-4">
            {status && (
              <div className="grid grid-cols-2 gap-3">
                <div className={`flex items-center gap-2 px-4 py-3 rounded-xl border ${
                  status.emailVerified
                    ? "bg-green-50 border-green-200"
                    : "bg-amber-50 border-amber-200"
                }`}>
                  <Mail className={`w-4 h-4 ${status.emailVerified ? "text-green-600" : "text-amber-600"}`} />
                  <div>
                    <div className="text-xs font-medium">Email</div>
                    <div className={`text-[10px] font-mono ${status.emailVerified ? "text-green-600" : "text-amber-600"}`}>
                      {status.emailVerified ? "Verified" : "Not verified"}
                    </div>
                  </div>
                  {status.emailVerified && <CheckCircle2 className="w-4 h-4 text-green-500 ml-auto" />}
                </div>
                <div className={`flex items-center gap-2 px-4 py-3 rounded-xl border ${
                  status.phoneVerified
                    ? "bg-green-50 border-green-200"
                    : status.hasPhone
                      ? "bg-amber-50 border-amber-200"
                      : "bg-gray-50 border-gray-200"
                }`}>
                  <Phone className={`w-4 h-4 ${
                    status.phoneVerified ? "text-green-600"
                      : status.hasPhone ? "text-amber-600" : "text-gray-400"
                  }`} />
                  <div>
                    <div className="text-xs font-medium">Phone</div>
                    <div className={`text-[10px] font-mono ${
                      status.phoneVerified ? "text-green-600"
                        : status.hasPhone ? "text-amber-600" : "text-gray-400"
                    }`}>
                      {status.phoneVerified ? "Verified" : status.hasPhone ? "Not verified" : "Not set"}
                    </div>
                  </div>
                  {status.phoneVerified && <CheckCircle2 className="w-4 h-4 text-green-500 ml-auto" />}
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => switchTab("email")}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  activeTab === "email"
                    ? "bg-primary text-white shadow-md"
                    : "bg-white text-muted-foreground hover:bg-gray-50 border"
                }`}
                disabled={status?.emailVerified}
              >
                <Mail className="w-4 h-4" />
                Verify Email
                {status?.emailVerified && <CheckCircle2 className="w-4 h-4 text-green-300" />}
              </button>
              <button
                onClick={() => switchTab("phone")}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  activeTab === "phone"
                    ? "bg-primary text-white shadow-md"
                    : "bg-white text-muted-foreground hover:bg-gray-50 border"
                }`}
                disabled={status?.phoneVerified}
              >
                <Phone className="w-4 h-4" />
                Verify Phone
                {status?.phoneVerified && <CheckCircle2 className="w-4 h-4 text-green-300" />}
              </button>
            </div>

            <Card>
              <CardContent className="p-6 space-y-5">
                {activeTab === "email" && status?.emailVerified ? (
                  <div className="text-center py-8 space-y-3">
                    <CheckCircle2 className="w-12 h-12 mx-auto text-green-500" />
                    <h3 className="font-display font-bold text-primary">Email Verified</h3>
                    <p className="text-sm text-muted-foreground">
                      Your email {status.email} is verified.
                    </p>
                  </div>
                ) : activeTab === "phone" && status?.phoneVerified ? (
                  <div className="text-center py-8 space-y-3">
                    <CheckCircle2 className="w-12 h-12 mx-auto text-green-500" />
                    <h3 className="font-display font-bold text-primary">Phone Verified</h3>
                    <p className="text-sm text-muted-foreground">
                      Your phone number {status.phoneNumber} is verified.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="text-center">
                      <div className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center mb-3 ${
                        activeTab === "email" ? "bg-emerald-50" : "bg-purple-50"
                      }`}>
                        {activeTab === "email"
                          ? <Mail className="w-7 h-7 text-emerald-500" />
                          : <Phone className="w-7 h-7 text-purple-500" />
                        }
                      </div>
                      <h3 className="font-display font-bold text-primary">
                        Verify Your {activeTab === "email" ? "Email" : "Phone Number"}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        {activeTab === "email"
                          ? `We'll send a 6-digit code to ${status?.email || "your email"}`
                          : "Enter your phone number to receive a verification code"
                        }
                      </p>
                      {activeTab === "phone" && (
                        <p className="text-[10px] text-amber-600 mt-1">
                          SMS delivery not yet configured — code will be sent to your email
                        </p>
                      )}
                    </div>

                    {activeTab === "phone" && !codeSent && (
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Phone Number</label>
                        <input
                          className="w-full mt-1 px-4 py-3 border rounded-xl text-sm text-center font-mono tracking-wider"
                          value={phoneInput}
                          onChange={e => setPhoneInput(e.target.value)}
                          placeholder="+1 (512) 555-0123"
                          type="tel"
                        />
                      </div>
                    )}

                    {!codeSent ? (
                      <Button
                        onClick={handleSendOTP}
                        disabled={sending || countdown > 0 || (activeTab === "phone" && !phoneInput.trim() && !status?.hasPhone)}
                        className="w-full gap-2 py-3"
                      >
                        {sending ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                        {countdown > 0
                          ? `Resend in ${countdown}s`
                          : "Send Verification Code"
                        }
                      </Button>
                    ) : (
                      <div className="space-y-4">
                        <div>
                          <label className="text-xs font-medium text-muted-foreground block text-center mb-3">
                            Enter the 6-digit code
                          </label>
                          <div className="flex justify-center gap-2" onPaste={handleOtpPaste}>
                            {otpDigits.map((digit, i) => (
                              <input
                                key={i}
                                ref={el => { inputRefs.current[i] = el; }}
                                type="text"
                                inputMode="numeric"
                                maxLength={1}
                                value={digit}
                                onChange={e => handleOtpChange(i, e.target.value)}
                                onKeyDown={e => handleOtpKeyDown(i, e)}
                                className={`w-12 h-14 text-center text-xl font-bold font-mono border-2 rounded-xl transition-all focus:outline-none focus:ring-2 focus:ring-secondary/50 ${
                                  digit ? "border-primary bg-primary/5" : "border-gray-200"
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        {expiresIn > 0 && (
                          <div className="text-center text-xs text-muted-foreground">
                            Code expires in <span className="font-mono font-semibold text-primary">{formatTime(expiresIn)}</span>
                          </div>
                        )}

                        <Button
                          onClick={handleVerifyOTP}
                          disabled={verifying || otpDigits.some(d => d === "")}
                          className="w-full gap-2 py-3"
                        >
                          {verifying ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Shield className="w-4 h-4" />
                          )}
                          Verify Code
                        </Button>

                        <div className="text-center">
                          <button
                            onClick={handleSendOTP}
                            disabled={sending || countdown > 0}
                            className="text-xs text-muted-foreground hover:text-primary transition-colors inline-flex items-center gap-1"
                          >
                            <RefreshCw className="w-3 h-3" />
                            {countdown > 0
                              ? `Resend in ${countdown}s`
                              : "Resend code"
                            }
                          </button>
                        </div>
                      </div>
                    )}

                    {message && (
                      <div className={`flex items-start gap-2 px-4 py-3 rounded-xl text-sm ${
                        message.type === "success"
                          ? "bg-green-50 text-green-700 border border-green-200"
                          : "bg-red-50 text-red-700 border border-red-200"
                      }`}>
                        {message.type === "success"
                          ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                          : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        }
                        {message.text}
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
