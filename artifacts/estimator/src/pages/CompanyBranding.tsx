import { useState, useEffect } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button, Card, CardContent } from "@/components/ui";
import {
  ArrowLeft, Save, Loader2, Upload, Globe, Paintbrush, Type,
  X, ExternalLink, Image, Palette,
} from "lucide-react";
import { Link } from "wouter";

const BASE = () => import.meta.env.BASE_URL.replace(/\/$/, "");

interface BrandingData {
  companyName: string | null;
  companyWebsite: string | null;
  logoData: string | null;
  logoFileName: string | null;
  brandPrimaryColor: string | null;
  brandAccentColor: string | null;
  brandFont: string | null;
  brandTagline: string | null;
}

const FONT_OPTIONS = [
  { value: "inter", label: "Inter", style: "'Inter', sans-serif" },
  { value: "roboto", label: "Roboto", style: "'Roboto', sans-serif" },
  { value: "playfair", label: "Playfair Display", style: "'Playfair Display', serif" },
  { value: "montserrat", label: "Montserrat", style: "'Montserrat', sans-serif" },
  { value: "lato", label: "Lato", style: "'Lato', sans-serif" },
  { value: "open-sans", label: "Open Sans", style: "'Open Sans', sans-serif" },
  { value: "merriweather", label: "Merriweather", style: "'Merriweather', serif" },
  { value: "poppins", label: "Poppins", style: "'Poppins', sans-serif" },
  { value: "georgia", label: "Georgia", style: "'Georgia', serif" },
  { value: "arial", label: "Arial", style: "'Arial', sans-serif" },
];

export default function CompanyBranding() {
  const { isAuthenticated, isLoading: authLoading, login } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [fetchUrl, setFetchUrl] = useState("");
  const [fetchResult, setFetchResult] = useState<any>(null);

  const [branding, setBranding] = useState<BrandingData>({
    companyName: null, companyWebsite: null,
    logoData: null, logoFileName: null,
    brandPrimaryColor: "#1a365d", brandAccentColor: "#c8a951",
    brandFont: "inter", brandTagline: null,
  });

  useEffect(() => {
    if (!isAuthenticated) return;
    setLoading(true);
    fetch(`${BASE()}/api/company-profile/branding`, { credentials: "include" })
      .then(r => r.json())
      .then(d => {
        if (d.data) {
          setBranding({
            companyName: d.data.companyName || null,
            companyWebsite: d.data.companyWebsite || null,
            logoData: d.data.logoData || null,
            logoFileName: d.data.logoFileName || null,
            brandPrimaryColor: d.data.brandPrimaryColor || "#1a365d",
            brandAccentColor: d.data.brandAccentColor || "#c8a951",
            brandFont: d.data.brandFont || "inter",
            brandTagline: d.data.brandTagline || null,
          });
          if (d.data.companyWebsite) setFetchUrl(d.data.companyWebsite);
        }
      })
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert("Logo file must be under 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setBranding(prev => ({
        ...prev,
        logoData: reader.result as string,
        logoFileName: file.name,
      }));
    };
    reader.readAsDataURL(file);
  };

  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setSaveMsg(null);
    const resp = await fetch(`${BASE()}/api/company-profile/branding`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        logoData: branding.logoData,
        logoFileName: branding.logoFileName,
        brandPrimaryColor: branding.brandPrimaryColor,
        brandAccentColor: branding.brandAccentColor,
        brandFont: branding.brandFont,
        brandTagline: branding.brandTagline,
      }),
    });
    setSaving(false);
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({ error: "Save failed" }));
      setSaveMsg(err.error || "Failed to save branding");
      return;
    }
    setSaveMsg("Branding saved successfully");
    setTimeout(() => setSaveMsg(null), 3000);
  };

  const handleFetchWebsite = async () => {
    if (!fetchUrl.trim()) return;
    setFetching(true);
    setFetchResult(null);
    try {
      const r = await fetch(`${BASE()}/api/company-profile/fetch-website`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ url: fetchUrl.trim() }),
      });
      const d = await r.json();
      if (d.data) {
        setFetchResult(d.data);
      } else {
        setFetchResult({ error: d.error || "Could not fetch website" });
      }
    } catch {
      setFetchResult({ error: "Network error" });
    }
    setFetching(false);
  };

  const applyFetchedColor = (color: string) => {
    setBranding(prev => ({ ...prev, brandPrimaryColor: color }));
  };

  const applyFetchedTagline = (tagline: string) => {
    setBranding(prev => ({ ...prev, brandTagline: tagline }));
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
          <Palette className="w-12 h-12 mx-auto text-muted-foreground/30" />
          <p className="text-muted-foreground">Sign in to manage company branding</p>
          <Button onClick={() => login()} variant="secondary">Sign In</Button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream">
      <Header />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/account">
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-display font-bold text-primary">Company Branding</h1>
            <p className="text-xs text-muted-foreground">
              Upload your logo, set brand colors and fonts — applied across all your reports and bids
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardContent className="p-5 space-y-4">
                  <h3 className="font-display font-bold text-sm text-primary flex items-center gap-2">
                    <Image className="w-4 h-4 text-secondary" /> Company Logo
                  </h3>

                  <div className="flex items-center gap-4">
                    {branding.logoData ? (
                      <div className="relative group">
                        <img
                          src={branding.logoData}
                          alt="Company logo"
                          className="w-24 h-24 object-contain border rounded-lg bg-white p-2"
                        />
                        <button
                          onClick={() => setBranding(prev => ({ ...prev, logoData: null, logoFileName: null }))}
                          className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <div
                        className="w-24 h-24 border-2 border-dashed rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-secondary/50 transition-colors"
                        onClick={() => document.getElementById("logo-upload")?.click()}
                      >
                        <Upload className="w-6 h-6 text-muted-foreground/40" />
                        <span className="text-[10px] text-muted-foreground mt-1">Upload</span>
                      </div>
                    )}
                    <div className="flex-1 space-y-2">
                      <p className="text-xs text-muted-foreground">
                        {branding.logoFileName || "No logo uploaded"}
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs gap-1"
                        onClick={() => document.getElementById("logo-upload")?.click()}
                      >
                        <Upload className="w-3 h-3" />
                        {branding.logoData ? "Replace" : "Upload"} Logo
                      </Button>
                      <p className="text-[10px] text-muted-foreground">PNG, JPG, SVG — max 2MB</p>
                    </div>
                  </div>
                  <input
                    id="logo-upload"
                    type="file"
                    className="hidden"
                    accept="image/png,image/jpeg,image/svg+xml"
                    onChange={handleLogoUpload}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-5 space-y-4">
                  <h3 className="font-display font-bold text-sm text-primary flex items-center gap-2">
                    <Paintbrush className="w-4 h-4 text-secondary" /> Brand Colors
                  </h3>

                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <label className="text-xs text-muted-foreground w-24">Primary</label>
                      <input
                        type="color"
                        value={branding.brandPrimaryColor || "#1a365d"}
                        onChange={e => setBranding(prev => ({ ...prev, brandPrimaryColor: e.target.value }))}
                        className="w-8 h-8 rounded cursor-pointer border"
                      />
                      <input
                        type="text"
                        value={branding.brandPrimaryColor || "#1a365d"}
                        onChange={e => setBranding(prev => ({ ...prev, brandPrimaryColor: e.target.value }))}
                        className="px-2 py-1 border rounded text-xs font-mono w-24"
                      />
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="text-xs text-muted-foreground w-24">Accent</label>
                      <input
                        type="color"
                        value={branding.brandAccentColor || "#c8a951"}
                        onChange={e => setBranding(prev => ({ ...prev, brandAccentColor: e.target.value }))}
                        className="w-8 h-8 rounded cursor-pointer border"
                      />
                      <input
                        type="text"
                        value={branding.brandAccentColor || "#c8a951"}
                        onChange={e => setBranding(prev => ({ ...prev, brandAccentColor: e.target.value }))}
                        className="px-2 py-1 border rounded text-xs font-mono w-24"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 mt-2">
                    <div
                      className="h-8 flex-1 rounded"
                      style={{ backgroundColor: branding.brandPrimaryColor || "#1a365d" }}
                    />
                    <div
                      className="h-8 flex-1 rounded"
                      style={{ backgroundColor: branding.brandAccentColor || "#c8a951" }}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-5 space-y-4">
                  <h3 className="font-display font-bold text-sm text-primary flex items-center gap-2">
                    <Type className="w-4 h-4 text-secondary" /> Font & Tagline
                  </h3>

                  <div>
                    <label className="text-xs text-muted-foreground">Brand Font</label>
                    <select
                      value={branding.brandFont || "inter"}
                      onChange={e => setBranding(prev => ({ ...prev, brandFont: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
                    >
                      {FONT_OPTIONS.map(f => (
                        <option key={f.value} value={f.value}>{f.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs text-muted-foreground">Company Tagline</label>
                    <input
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
                      value={branding.brandTagline || ""}
                      onChange={e => setBranding(prev => ({ ...prev, brandTagline: e.target.value }))}
                      placeholder="e.g. Excellence in Millwork Since 2005"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-5 space-y-4">
                  <h3 className="font-display font-bold text-sm text-primary flex items-center gap-2">
                    <Globe className="w-4 h-4 text-secondary" /> Auto-Fetch from Website
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Enter your website URL and we'll try to pull your logo, brand color, and tagline automatically.
                  </p>

                  <div className="flex gap-2">
                    <input
                      className="flex-1 px-3 py-2 border rounded-lg text-sm"
                      value={fetchUrl}
                      onChange={e => setFetchUrl(e.target.value)}
                      placeholder="yourcompany.com"
                    />
                    <Button
                      onClick={handleFetchWebsite}
                      disabled={fetching || !fetchUrl.trim()}
                      variant="outline"
                      size="sm"
                      className="gap-1 shrink-0"
                    >
                      {fetching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ExternalLink className="w-3.5 h-3.5" />}
                      Fetch
                    </Button>
                  </div>

                  {fetchResult && (
                    <div className="space-y-2 text-xs">
                      {fetchResult.error ? (
                        <p className="text-red-500">{fetchResult.error}</p>
                      ) : (
                        <>
                          {fetchResult.title && (
                            <div className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg">
                              <span className="text-muted-foreground">Title: <strong className="text-primary">{fetchResult.title}</strong></span>
                            </div>
                          )}
                          {fetchResult.description && (
                            <div className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg">
                              <span className="text-muted-foreground truncate flex-1 mr-2">{fetchResult.description}</span>
                              <Button variant="ghost" size="sm" className="h-6 text-[10px] shrink-0" onClick={() => applyFetchedTagline(fetchResult.description)}>
                                Use as Tagline
                              </Button>
                            </div>
                          )}
                          {fetchResult.themeColor && (
                            <div className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg">
                              <span className="text-muted-foreground flex items-center gap-2">
                                Theme Color:
                                <span className="w-4 h-4 rounded" style={{ backgroundColor: fetchResult.themeColor }} />
                                <span className="font-mono">{fetchResult.themeColor}</span>
                              </span>
                              <Button variant="ghost" size="sm" className="h-6 text-[10px]" onClick={() => applyFetchedColor(fetchResult.themeColor)}>
                                Apply
                              </Button>
                            </div>
                          )}
                          {fetchResult.logoUrl && (
                            <div className="flex items-center gap-3 bg-gray-50 px-3 py-2 rounded-lg">
                              <img src={fetchResult.logoUrl} alt="Fetched logo" className="w-10 h-10 object-contain rounded" />
                              <span className="text-muted-foreground flex-1 truncate">{fetchResult.logoUrl}</span>
                            </div>
                          )}
                          {!fetchResult.title && !fetchResult.themeColor && !fetchResult.logoUrl && (
                            <p className="text-muted-foreground">No brand information found on this website.</p>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardContent className="p-5">
                <h3 className="font-display font-bold text-sm text-primary mb-4">Preview</h3>
                <div
                  className="border rounded-lg p-6"
                  style={{ borderColor: branding.brandPrimaryColor || "#1a365d" }}
                >
                  <div className="flex items-center gap-4 mb-4">
                    {branding.logoData && (
                      <img src={branding.logoData} alt="Logo" className="w-12 h-12 object-contain" />
                    )}
                    <div>
                      <div
                        className="text-lg font-bold"
                        style={{ color: branding.brandPrimaryColor || "#1a365d" }}
                      >
                        {branding.companyName || "Your Company Name"}
                      </div>
                      {branding.brandTagline && (
                        <div className="text-xs" style={{ color: branding.brandAccentColor || "#c8a951" }}>
                          {branding.brandTagline}
                        </div>
                      )}
                    </div>
                  </div>
                  <div
                    className="h-1 rounded-full mb-3"
                    style={{ backgroundColor: branding.brandAccentColor || "#c8a951" }}
                  />
                  <div className="text-xs text-muted-foreground">
                    This is how your branding will appear on report headers and bid documents.
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex items-center justify-end gap-3">
              {saveMsg && (
                <span className={`text-sm ${saveMsg.includes("success") ? "text-green-600" : "text-red-500"}`}>
                  {saveMsg}
                </span>
              )}
              <Button onClick={handleSave} disabled={saving} className="gap-1.5 px-8">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Branding
              </Button>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
