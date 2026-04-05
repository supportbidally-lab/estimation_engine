import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button, Card, CardContent } from "@/components/ui";
import {
  Plus, Loader2, Trash2, Copy, Star, StarOff, Pencil, X,
  ArrowLeft, Save, Upload, FileText, Eye, EyeOff,
  Ruler, FileSearch, HelpCircle, BarChart3, Gavel, ShieldAlert,
  ToggleLeft, ToggleRight, ChevronDown,
} from "lucide-react";
import { Link } from "wouter";

const BASE = () => import.meta.env.BASE_URL.replace(/\/$/, "");

interface ServiceType {
  type: string;
  label: string;
  description: string;
  defaultSectionCount: number;
}

interface Section {
  id: string;
  title: string;
  enabled: boolean;
  order: number;
  content: string;
  type: string;
}

interface Visibility {
  showCompanyLogo: boolean;
  showCompanyName: boolean;
  showProjectName: boolean;
  showDate: boolean;
  showRefNumber: boolean;
  showClientInfo: boolean;
  showPageNumbers: boolean;
  showWatermark: boolean;
  showConfidentialNotice: boolean;
  customVisibility: Array<{ key: string; label: string; enabled: boolean }>;
}

interface Theme {
  id: string;
  name: string;
  colors: { primary: string; accent: string; bg: string };
}

interface ServiceTemplate {
  id: number;
  serviceType: string;
  name: string;
  description: string | null;
  theme: string;
  sections: Section[];
  visibility: Visibility;
  isUploaded: boolean;
  uploadedFileName: string | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

const serviceIcons: Record<string, React.ReactNode> = {
  takeoff: <Ruler className="w-4 h-4" />,
  scope: <FileSearch className="w-4 h-4" />,
  rfi: <HelpCircle className="w-4 h-4" />,
  "project-report": <BarChart3 className="w-4 h-4" />,
  bid: <Gavel className="w-4 h-4" />,
  risk: <ShieldAlert className="w-4 h-4" />,
};

export default function ServiceTemplates() {
  const { isAuthenticated, isLoading: authLoading, login } = useAuth();
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([]);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [activeType, setActiveType] = useState<string>("takeoff");
  const [templates, setTemplates] = useState<ServiceTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formTheme, setFormTheme] = useState("professional");
  const [formSections, setFormSections] = useState<Section[]>([]);
  const [formVisibility, setFormVisibility] = useState<Visibility>({
    showCompanyLogo: true, showCompanyName: true, showProjectName: true,
    showDate: true, showRefNumber: true, showClientInfo: true,
    showPageNumbers: true, showWatermark: false, showConfidentialNotice: false,
    customVisibility: [],
  });
  const [formIsDefault, setFormIsDefault] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [visibilityOpen, setVisibilityOpen] = useState(false);

  useEffect(() => {
    fetch(`${BASE()}/api/service-templates/service-types`).then(r => r.json()).then(d => {
      setServiceTypes(d.data || []);
    });
    fetch(`${BASE()}/api/service-templates/themes`).then(r => r.json()).then(d => {
      setThemes(d.data || []);
    });
  }, []);

  const loadTemplates = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const r = await fetch(`${BASE()}/api/service-templates?serviceType=${activeType}`, { credentials: "include" });
      const d = await r.json();
      setTemplates(d.data || []);
    } catch { setTemplates([]); }
    setLoading(false);
  }, [isAuthenticated, activeType]);

  useEffect(() => { loadTemplates(); }, [loadTemplates]);

  const loadDefaults = async (svcType: string) => {
    const r = await fetch(`${BASE()}/api/service-templates/defaults/${svcType}`);
    const d = await r.json();
    setFormSections(d.data?.sections || []);
    setFormVisibility(d.data?.visibility || formVisibility);
  };

  const startCreate = async () => {
    setEditingId(null);
    setShowCreate(true);
    setShowUpload(false);
    setFormName("");
    setFormDesc("");
    setFormTheme("professional");
    setFormIsDefault(false);
    await loadDefaults(activeType);
  };

  const startEdit = (t: ServiceTemplate) => {
    setEditingId(t.id);
    setShowCreate(true);
    setShowUpload(false);
    setFormName(t.name);
    setFormDesc(t.description || "");
    setFormTheme(t.theme);
    setFormSections(t.sections);
    setFormVisibility(t.visibility);
    setFormIsDefault(t.isDefault);
  };

  const handleSave = async () => {
    if (!formName.trim()) return;
    setSaving(true);
    const body = {
      serviceType: activeType,
      name: formName.trim(),
      description: formDesc.trim() || null,
      theme: formTheme,
      sections: formSections,
      visibility: formVisibility,
      isDefault: formIsDefault,
    };
    const url = editingId
      ? `${BASE()}/api/service-templates/${editingId}`
      : `${BASE()}/api/service-templates`;
    const resp = await fetch(url, {
      method: editingId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });
    setSaving(false);
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({ error: "Save failed" }));
      alert(err.error || "Failed to save template");
      return;
    }
    setShowCreate(false);
    setEditingId(null);
    loadTemplates();
  };

  const handleUpload = async () => {
    if (!uploadFile || !formName.trim()) return;
    setSaving(true);
    const reader = new FileReader();
    reader.onload = async () => {
      await fetch(`${BASE()}/api/service-templates/upload`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          serviceType: activeType,
          name: formName.trim(),
          description: formDesc.trim() || null,
          fileName: uploadFile.name,
          fileData: reader.result as string,
          isDefault: formIsDefault,
        }),
      });
      setSaving(false);
      setShowCreate(false);
      setShowUpload(false);
      setUploadFile(null);
      loadTemplates();
    };
    reader.readAsDataURL(uploadFile);
  };

  const handleDelete = async (id: number) => {
    await fetch(`${BASE()}/api/service-templates/${id}`, { method: "DELETE", credentials: "include" });
    loadTemplates();
  };

  const handleDuplicate = async (id: number) => {
    await fetch(`${BASE()}/api/service-templates/${id}/duplicate`, { method: "POST", credentials: "include" });
    loadTemplates();
  };

  const handleSetDefault = async (id: number, isDefault: boolean) => {
    await fetch(`${BASE()}/api/service-templates/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ isDefault: !isDefault }),
    });
    loadTemplates();
  };

  const toggleSection = (idx: number) => {
    setFormSections(prev => prev.map((s, i) => i === idx ? { ...s, enabled: !s.enabled } : s));
  };

  const toggleVis = (key: keyof Omit<Visibility, "customVisibility">) => {
    setFormVisibility(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const currentServiceLabel = serviceTypes.find(s => s.type === activeType)?.label || activeType;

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
          <FileText className="w-12 h-12 mx-auto text-muted-foreground/30" />
          <p className="text-muted-foreground">Sign in to manage service templates</p>
          <Button onClick={() => login()} variant="secondary">Sign In</Button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream">
      <Header />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/account">
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-display font-bold text-primary">Service Templates</h1>
            <p className="text-xs text-muted-foreground">
              Customize report templates for each analysis type — sections, visibility, and themes
            </p>
          </div>
        </div>

        <div className="flex gap-2 mb-6 flex-wrap">
          {serviceTypes.map(st => (
            <button
              key={st.type}
              onClick={() => { setActiveType(st.type); setShowCreate(false); setEditingId(null); }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                activeType === st.type
                  ? "bg-primary text-white shadow-md"
                  : "bg-white text-muted-foreground hover:bg-gray-50 border"
              }`}
            >
              {serviceIcons[st.type]}
              {st.label}
            </button>
          ))}
        </div>

        {showCreate ? (
          <Card className="mb-6">
            <CardContent className="p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-primary">
                  {editingId ? "Edit" : showUpload ? "Upload" : "Create"} {currentServiceLabel} Template
                </h3>
                <div className="flex gap-2">
                  {!showUpload && !editingId && (
                    <Button variant="outline" size="sm" onClick={() => { setShowUpload(true); setFormName(""); }}>
                      <Upload className="w-3.5 h-3.5 mr-1" /> Upload Instead
                    </Button>
                  )}
                  {showUpload && !editingId && (
                    <Button variant="outline" size="sm" onClick={() => setShowUpload(false)}>
                      <Plus className="w-3.5 h-3.5 mr-1" /> Create Instead
                    </Button>
                  )}
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setShowCreate(false); setEditingId(null); }}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Template Name</label>
                  <input
                    className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    placeholder={`My ${currentServiceLabel} template`}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Description</label>
                  <input
                    className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
                    value={formDesc}
                    onChange={e => setFormDesc(e.target.value)}
                    placeholder="Optional description"
                  />
                </div>
              </div>

              {showUpload ? (
                <div className="space-y-3">
                  <label className="text-xs font-medium text-muted-foreground">Upload Template File (PDF, Word, Excel)</label>
                  <div
                    className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:border-secondary/50 transition-colors"
                    onClick={() => document.getElementById("svc-upload")?.click()}
                  >
                    <Upload className="w-8 h-8 mx-auto text-muted-foreground/40 mb-2" />
                    <p className="text-sm text-muted-foreground">
                      {uploadFile ? uploadFile.name : "Click to select a file"}
                    </p>
                    <input
                      id="svc-upload"
                      type="file"
                      className="hidden"
                      accept=".pdf,.doc,.docx,.xls,.xlsx"
                      onChange={e => setUploadFile(e.target.files?.[0] || null)}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="svc-default-up" checked={formIsDefault} onChange={() => setFormIsDefault(!formIsDefault)} />
                    <label htmlFor="svc-default-up" className="text-xs text-muted-foreground">Set as default for {currentServiceLabel}</label>
                  </div>
                  <Button onClick={handleUpload} disabled={saving || !uploadFile || !formName.trim()} className="gap-1.5">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    Upload Template
                  </Button>
                </div>
              ) : (
                <>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Theme</label>
                    <div className="flex gap-2 mt-1 flex-wrap">
                      {themes.map(t => (
                        <button
                          key={t.id}
                          onClick={() => setFormTheme(t.id)}
                          className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs transition-all ${
                            formTheme === t.id ? "border-secondary bg-secondary/5 shadow-sm" : "hover:border-gray-300"
                          }`}
                        >
                          <div className="flex gap-0.5">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: t.colors.primary }} />
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: t.colors.accent }} />
                          </div>
                          {t.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Report Sections</label>
                    <div className="mt-2 space-y-1.5">
                      {formSections.map((s, i) => (
                        <div key={s.id} className="flex items-center gap-3 px-3 py-2 bg-white rounded-lg border">
                          <button onClick={() => toggleSection(i)} className="shrink-0">
                            {s.enabled
                              ? <ToggleRight className="w-5 h-5 text-green-500" />
                              : <ToggleLeft className="w-5 h-5 text-gray-300" />
                            }
                          </button>
                          <span className={`text-sm flex-1 ${s.enabled ? "text-primary" : "text-muted-foreground line-through"}`}>
                            {s.title}
                          </span>
                          <span className="text-[10px] text-muted-foreground font-mono uppercase">{s.type}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <button
                      onClick={() => setVisibilityOpen(!visibilityOpen)}
                      className="flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-primary transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Visibility Controls
                      <ChevronDown className={`w-3 h-3 transition-transform ${visibilityOpen ? "rotate-180" : ""}`} />
                    </button>
                    {visibilityOpen && (
                      <div className="mt-3 grid grid-cols-2 md:grid-cols-3 gap-2">
                        {[
                          { key: "showCompanyLogo" as const, label: "Company Logo" },
                          { key: "showCompanyName" as const, label: "Company Name" },
                          { key: "showProjectName" as const, label: "Project Name" },
                          { key: "showDate" as const, label: "Date" },
                          { key: "showRefNumber" as const, label: "Reference Number" },
                          { key: "showClientInfo" as const, label: "Client Info" },
                          { key: "showPageNumbers" as const, label: "Page Numbers" },
                          { key: "showWatermark" as const, label: "Watermark" },
                          { key: "showConfidentialNotice" as const, label: "Confidential Notice" },
                        ].map(({ key, label }) => (
                          <button
                            key={key}
                            onClick={() => toggleVis(key)}
                            className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs transition-all ${
                              formVisibility[key]
                                ? "border-green-200 bg-green-50 text-green-700"
                                : "border-gray-200 bg-gray-50 text-muted-foreground"
                            }`}
                          >
                            {formVisibility[key] ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                            {label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <input type="checkbox" id="svc-default" checked={formIsDefault} onChange={() => setFormIsDefault(!formIsDefault)} />
                    <label htmlFor="svc-default" className="text-xs text-muted-foreground">Set as default for {currentServiceLabel}</label>
                  </div>

                  <Button onClick={handleSave} disabled={saving || !formName.trim()} className="gap-1.5">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    {editingId ? "Save Changes" : "Create Template"}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="mb-6">
            <Button onClick={startCreate} className="gap-1.5">
              <Plus className="w-4 h-4" /> New {currentServiceLabel} Template
            </Button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : templates.length === 0 ? (
          <div className="text-center py-16 space-y-3">
            {serviceIcons[activeType] || <FileText className="w-10 h-10 mx-auto text-muted-foreground/30" />}
            <p className="text-muted-foreground text-sm">No templates for {currentServiceLabel} yet</p>
            <p className="text-xs text-muted-foreground">
              Create a template to customize how your {currentServiceLabel.toLowerCase()} reports look
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templates.map(t => {
              const themeInfo = themes.find(th => th.id === t.theme);
              return (
                <Card key={t.id} className={`relative ${t.isDefault ? "ring-2 ring-secondary/40" : ""}`}>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-semibold text-primary text-sm flex items-center gap-2">
                          {t.name}
                          {t.isDefault && <span className="text-[10px] bg-secondary/10 text-secondary px-1.5 py-0.5 rounded font-mono">DEFAULT</span>}
                          {t.isUploaded && <span className="text-[10px] bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded font-mono">UPLOADED</span>}
                        </div>
                        {t.description && <p className="text-xs text-muted-foreground mt-0.5">{t.description}</p>}
                      </div>
                      {themeInfo && (
                        <div className="flex gap-0.5">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: themeInfo.colors.primary }} />
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: themeInfo.colors.accent }} />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {t.sections.filter(s => s.enabled).map(s => (
                        <span key={s.id} className="text-[10px] bg-gray-100 text-muted-foreground px-1.5 py-0.5 rounded">
                          {s.title}
                        </span>
                      ))}
                      {t.sections.filter(s => !s.enabled).length > 0 && (
                        <span className="text-[10px] bg-gray-50 text-muted-foreground/50 px-1.5 py-0.5 rounded">
                          +{t.sections.filter(s => !s.enabled).length} hidden
                        </span>
                      )}
                    </div>

                    <div className="text-[10px] text-muted-foreground">
                      Created {new Date(t.createdAt).toLocaleDateString()}
                    </div>

                    <div className="flex gap-1.5 pt-1">
                      {!t.isUploaded && (
                        <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => startEdit(t)}>
                          <Pencil className="w-3 h-3" /> Edit
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => handleDuplicate(t.id)}>
                        <Copy className="w-3 h-3" /> Copy
                      </Button>
                      <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => handleSetDefault(t.id, t.isDefault)}>
                        {t.isDefault ? <StarOff className="w-3 h-3" /> : <Star className="w-3 h-3" />}
                        {t.isDefault ? "Unset" : "Default"}
                      </Button>
                      <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-red-500 hover:text-red-600" onClick={() => handleDelete(t.id)}>
                        <Trash2 className="w-3 h-3" /> Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
