import { useState, useEffect } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button, Card, CardContent } from "@/components/ui";
import {
  Plus, Loader2, Trash2, Copy, Star, StarOff, Pencil, X,
  ArrowLeft, Save, Upload, FileText, Palette, ChevronUp,
  ChevronDown, ToggleLeft, ToggleRight, Eye, GripVertical,
  FileUp, BookOpen, PenTool,
} from "lucide-react";
import { Link } from "wouter";

interface TemplateSection {
  id: string;
  title: string;
  enabled: boolean;
  order: number;
  content: string;
  type: "cover" | "executive-summary" | "pricing-table" | "scope" | "terms" | "exclusions" | "timeline" | "qualifications" | "custom";
}

interface BidTemplate {
  id: number;
  name: string;
  description: string | null;
  theme: string;
  sections: TemplateSection[];
  isUploaded: boolean;
  uploadedFileName: string | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Theme {
  id: string;
  name: string;
  description: string;
  colors: { primary: string; accent: string; bg: string };
}

const sectionTypeLabels: Record<string, string> = {
  cover: "Cover Page",
  "executive-summary": "Executive Summary",
  "pricing-table": "Pricing Table",
  scope: "Scope of Work",
  terms: "Terms & Conditions",
  exclusions: "Exclusions & Clarifications",
  timeline: "Project Timeline",
  qualifications: "Company Qualifications",
  custom: "Custom Section",
};

const sectionTypeIcons: Record<string, React.ReactNode> = {
  cover: <BookOpen className="w-3.5 h-3.5" />,
  "executive-summary": <FileText className="w-3.5 h-3.5" />,
  "pricing-table": <FileText className="w-3.5 h-3.5" />,
  scope: <FileText className="w-3.5 h-3.5" />,
  terms: <FileText className="w-3.5 h-3.5" />,
  exclusions: <FileText className="w-3.5 h-3.5" />,
  timeline: <FileText className="w-3.5 h-3.5" />,
  qualifications: <FileText className="w-3.5 h-3.5" />,
  custom: <PenTool className="w-3.5 h-3.5" />,
};

const defaultSections: TemplateSection[] = [
  { id: "cover", title: "Cover Page", enabled: true, order: 1, content: "", type: "cover" },
  { id: "exec-summary", title: "Executive Summary", enabled: true, order: 2, content: "", type: "executive-summary" },
  { id: "scope", title: "Scope of Work", enabled: true, order: 3, content: "", type: "scope" },
  { id: "pricing", title: "Pricing Table", enabled: true, order: 4, content: "", type: "pricing-table" },
  { id: "timeline", title: "Project Timeline", enabled: true, order: 5, content: "", type: "timeline" },
  { id: "exclusions", title: "Exclusions & Clarifications", enabled: true, order: 6, content: "", type: "exclusions" },
  { id: "qualifications", title: "Company Qualifications", enabled: false, order: 7, content: "", type: "qualifications" },
  { id: "terms", title: "Terms & Conditions", enabled: true, order: 8, content: "", type: "terms" },
];

export default function BidTemplates() {
  const { isAuthenticated, login } = useAuth();
  const [templates, setTemplates] = useState<BidTemplate[]>([]);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"list" | "create" | "upload" | "edit">("list");
  const [saving, setSaving] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<BidTemplate | null>(null);
  const [activeTab, setActiveTab] = useState<string | null>(null);

  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formTheme, setFormTheme] = useState("professional");
  const [formSections, setFormSections] = useState<TemplateSection[]>(defaultSections);
  const [formIsDefault, setFormIsDefault] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);

  const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const [tplRes, themeRes] = await Promise.all([
        fetch(`${baseUrl}/api/bid-templates`, { credentials: "include" }),
        fetch(`${baseUrl}/api/bid-templates/themes`, { credentials: "include" }),
      ]);
      const tplData = await tplRes.json();
      const themeData = await themeRes.json();
      setTemplates(tplData.data || []);
      setThemes(themeData.data || []);
    } catch { /* empty */ }
    setLoading(false);
  };

  useEffect(() => {
    if (isAuthenticated) fetchTemplates();
  }, [isAuthenticated]);

  const resetForm = () => {
    setFormName("");
    setFormDescription("");
    setFormTheme("professional");
    setFormSections(defaultSections);
    setFormIsDefault(false);
    setUploadFile(null);
    setActiveTab(null);
    setEditingTemplate(null);
  };

  const toBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleSave = async () => {
    if (!formName.trim()) return;
    setSaving(true);

    try {
      const body = {
        name: formName.trim(),
        description: formDescription.trim() || null,
        theme: formTheme,
        sections: formSections,
        isDefault: formIsDefault,
      };

      if (editingTemplate) {
        await fetch(`${baseUrl}/api/bid-templates/${editingTemplate.id}`, {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } else {
        await fetch(`${baseUrl}/api/bid-templates`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      }

      setMode("list");
      resetForm();
      await fetchTemplates();
    } catch { /* empty */ }
    setSaving(false);
  };

  const handleUploadTemplate = async () => {
    if (!formName.trim() || !uploadFile) return;
    setSaving(true);

    try {
      const fileData = await toBase64(uploadFile);

      await fetch(`${baseUrl}/api/bid-templates/upload`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formName.trim(),
          description: formDescription.trim() || null,
          fileName: uploadFile.name,
          fileData,
          isDefault: formIsDefault,
        }),
      });

      setMode("list");
      resetForm();
      await fetchTemplates();
    } catch { /* empty */ }
    setSaving(false);
  };

  const handleDelete = async (id: number) => {
    await fetch(`${baseUrl}/api/bid-templates/${id}`, { method: "DELETE", credentials: "include" });
    await fetchTemplates();
  };

  const handleDuplicate = async (id: number) => {
    await fetch(`${baseUrl}/api/bid-templates/${id}/duplicate`, { method: "POST", credentials: "include" });
    await fetchTemplates();
  };

  const handleSetDefault = async (id: number) => {
    await fetch(`${baseUrl}/api/bid-templates/${id}`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true }),
    });
    await fetchTemplates();
  };

  const startEdit = (t: BidTemplate) => {
    setFormName(t.name);
    setFormDescription(t.description || "");
    setFormTheme(t.theme);
    setFormSections(t.sections);
    setFormIsDefault(t.isDefault);
    setEditingTemplate(t);
    setMode("edit");
    setActiveTab(null);
  };

  const toggleSection = (index: number) => {
    setFormSections(prev => prev.map((s, i) => i === index ? { ...s, enabled: !s.enabled } : s));
  };

  const moveSection = (index: number, direction: "up" | "down") => {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= formSections.length) return;
    setFormSections(prev => {
      const newSections = [...prev];
      [newSections[index], newSections[target]] = [newSections[target], newSections[index]];
      return newSections.map((s, i) => ({ ...s, order: i + 1 }));
    });
  };

  const updateSectionContent = (index: number, content: string) => {
    setFormSections(prev => prev.map((s, i) => i === index ? { ...s, content } : s));
  };

  const updateSectionTitle = (index: number, title: string) => {
    setFormSections(prev => prev.map((s, i) => i === index ? { ...s, title } : s));
  };

  const addCustomSection = () => {
    const id = `custom-${Date.now()}`;
    setFormSections(prev => [
      ...prev,
      {
        id,
        title: "Custom Section",
        enabled: true,
        order: prev.length + 1,
        content: "",
        type: "custom" as const,
      },
    ]);
  };

  const removeSection = (index: number) => {
    setFormSections(prev => prev.filter((_, i) => i !== index).map((s, i) => ({ ...s, order: i + 1 })));
    if (activeTab !== null && parseInt(activeTab) === index) setActiveTab(null);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-cream">
        <Header />
        <div className="container mx-auto px-4 py-16 text-center space-y-6">
          <FileText className="w-16 h-16 mx-auto text-primary/30" />
          <h1 className="text-3xl font-display font-bold text-primary">Sign In Required</h1>
          <p className="text-muted-foreground">Log in to manage your bid templates.</p>
          <Button onClick={login} size="lg" variant="secondary">Log In</Button>
        </div>
      </div>
    );
  }

  const renderThemeSelector = () => (
    <div>
      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 block">
        Template Theme
      </label>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {themes.map(theme => (
          <button
            key={theme.id}
            onClick={() => setFormTheme(theme.id)}
            className={`relative rounded-xl border-2 overflow-hidden transition-all ${
              formTheme === theme.id ? "border-secondary ring-2 ring-secondary/20" : "border-border hover:border-secondary/30"
            }`}
          >
            <div className="h-20 relative" style={{ backgroundColor: theme.colors.bg }}>
              <div className="absolute top-0 left-0 right-0 h-5" style={{ backgroundColor: theme.colors.primary }} />
              <div className="absolute top-6 left-2 right-2 h-1.5 rounded-full opacity-30" style={{ backgroundColor: theme.colors.primary }} />
              <div className="absolute top-9 left-2 right-6 h-1 rounded-full opacity-20" style={{ backgroundColor: theme.colors.primary }} />
              <div className="absolute bottom-3 left-2 w-8 h-3 rounded" style={{ backgroundColor: theme.colors.accent, opacity: 0.6 }} />
            </div>
            <div className="p-2 bg-white">
              <div className="text-[10px] font-bold text-primary">{theme.name}</div>
            </div>
            {formTheme === theme.id && (
              <div className="absolute top-1 right-1 w-5 h-5 rounded-full bg-secondary flex items-center justify-center">
                <Eye className="w-3 h-3 text-white" />
              </div>
            )}
          </button>
        ))}
      </div>
      <p className="text-[10px] text-muted-foreground mt-2">
        {themes.find(t => t.id === formTheme)?.description}
      </p>
    </div>
  );

  const renderSectionEditor = () => (
    <div>
      <div className="flex items-center justify-between mb-3">
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Sections — reorder, toggle, and edit content
        </label>
        <button
          onClick={addCustomSection}
          className="flex items-center gap-1 text-xs text-secondary hover:text-secondary/80 font-medium"
        >
          <Plus className="w-3 h-3" /> Add Section
        </button>
      </div>

      <div className="flex gap-4">
        <div className="w-64 shrink-0 space-y-1.5">
          {formSections.map((section, i) => (
            <div
              key={section.id}
              className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition-all ${
                activeTab === String(i)
                  ? "bg-secondary/10 border-secondary/30 ring-1 ring-secondary/20"
                  : section.enabled
                    ? "bg-white border-border hover:border-secondary/20"
                    : "bg-muted/20 border-border/40 opacity-50"
              }`}
              onClick={() => setActiveTab(String(i))}
            >
              <div className="flex flex-col gap-0.5">
                <button
                  onClick={e => { e.stopPropagation(); moveSection(i, "up"); }}
                  disabled={i === 0}
                  className="p-0.5 text-muted-foreground hover:text-primary disabled:opacity-20"
                >
                  <ChevronUp className="w-2.5 h-2.5" />
                </button>
                <button
                  onClick={e => { e.stopPropagation(); moveSection(i, "down"); }}
                  disabled={i === formSections.length - 1}
                  className="p-0.5 text-muted-foreground hover:text-primary disabled:opacity-20"
                >
                  <ChevronDown className="w-2.5 h-2.5" />
                </button>
              </div>

              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-primary truncate">{section.title}</div>
                <div className="text-[9px] text-muted-foreground uppercase tracking-wider">
                  {sectionTypeLabels[section.type] || section.type}
                </div>
              </div>

              <button
                onClick={e => { e.stopPropagation(); toggleSection(i); }}
                className={`p-0.5 ${section.enabled ? "text-secondary" : "text-muted-foreground"}`}
              >
                {section.enabled ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
              </button>
            </div>
          ))}
        </div>

        <div className="flex-1 min-w-0">
          {activeTab !== null ? (
            <div className="border rounded-xl p-4 bg-white space-y-3 h-full">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {sectionTypeIcons[formSections[parseInt(activeTab)].type]}
                  <span className="text-xs font-bold text-primary uppercase tracking-wider">
                    {formSections[parseInt(activeTab)].type === "custom" ? "Custom Section" : sectionTypeLabels[formSections[parseInt(activeTab)].type]}
                  </span>
                </div>
                {formSections[parseInt(activeTab)].type === "custom" && (
                  <button
                    onClick={() => removeSection(parseInt(activeTab))}
                    className="p-1 text-red-400 hover:text-red-600 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Section Title</label>
                <input
                  value={formSections[parseInt(activeTab)].title}
                  onChange={e => updateSectionTitle(parseInt(activeTab), e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border bg-white text-sm focus:ring-1 focus:ring-secondary/30 outline-none"
                />
              </div>

              <div className="flex-1">
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Content / Instructions
                </label>
                <textarea
                  value={formSections[parseInt(activeTab)].content}
                  onChange={e => updateSectionContent(parseInt(activeTab), e.target.value)}
                  placeholder={getPlaceholder(formSections[parseInt(activeTab)].type)}
                  rows={8}
                  className="mt-1 w-full px-3 py-2 rounded-lg border bg-white text-sm focus:ring-1 focus:ring-secondary/30 outline-none resize-none"
                />
                <p className="text-[10px] text-muted-foreground mt-1">
                  Add default text, instructions, or boilerplate for this section. During bid generation, AI will merge this with project data.
                </p>
              </div>
            </div>
          ) : (
            <div className="border rounded-xl p-8 bg-muted/10 flex items-center justify-center h-full min-h-[300px]">
              <div className="text-center space-y-2">
                <Palette className="w-8 h-8 mx-auto text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">Select a section to edit its content</p>
                <p className="text-[10px] text-muted-foreground">
                  Click any section tab on the left to configure title, content, and visibility
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="text-[10px] text-muted-foreground mt-2">
        {formSections.filter(s => s.enabled).length} of {formSections.length} sections enabled
      </p>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-10 max-w-5xl">
        <div className="flex items-center gap-3 mb-2">
          <Link href="/account">
            <button className="p-1.5 rounded-lg hover:bg-muted transition-colors">
              <ArrowLeft className="w-4 h-4 text-muted-foreground" />
            </button>
          </Link>
          <div className="flex-1">
            <h1 className="text-2xl font-display font-bold text-primary">Bid Templates</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Create bid documents from themes or upload your own template</p>
          </div>
          {mode === "list" && (
            <div className="flex items-center gap-2">
              <Button onClick={() => { resetForm(); setMode("upload"); }} size="sm" variant="outline" className="gap-1.5">
                <FileUp className="w-4 h-4" /> Upload Template
              </Button>
              <Button onClick={() => { resetForm(); setMode("create"); }} size="sm" className="gap-1.5">
                <Plus className="w-4 h-4" /> Create New
              </Button>
            </div>
          )}
        </div>

        {(mode === "create" || mode === "edit") && (
          <Card className="mt-6 border-secondary/30">
            <CardContent className="p-6 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-primary text-lg">
                  {editingTemplate ? "Edit Template" : "Create Bid Template"}
                </h2>
                <button onClick={() => { setMode("list"); resetForm(); }} className="p-1.5 rounded-lg hover:bg-muted">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Template Name</label>
                  <input
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    placeholder="e.g., Standard Millwork Bid, Government RFP, Quick Quote"
                    className="mt-1 w-full px-3 py-2.5 rounded-lg border bg-white text-sm focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Description</label>
                  <input
                    value={formDescription}
                    onChange={e => setFormDescription(e.target.value)}
                    placeholder="When to use this template"
                    className="mt-1 w-full px-3 py-2.5 rounded-lg border bg-white text-sm focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none"
                  />
                </div>
              </div>

              <button
                onClick={() => setFormIsDefault(!formIsDefault)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  formIsDefault ? "bg-secondary/10 border-secondary/30 text-secondary" : "bg-white border-border text-muted-foreground"
                }`}
              >
                {formIsDefault ? <Star className="w-3 h-3" /> : <StarOff className="w-3 h-3" />}
                {formIsDefault ? "Default Template" : "Set as Default"}
              </button>

              {renderThemeSelector()}
              {renderSectionEditor()}

              <div className="flex items-center gap-3 justify-end">
                <Button variant="outline" onClick={() => { setMode("list"); resetForm(); }}>Cancel</Button>
                <Button onClick={handleSave} disabled={!formName.trim() || saving} className="gap-1.5">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {editingTemplate ? "Save Changes" : "Create Template"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {mode === "upload" && (
          <Card className="mt-6 border-secondary/30">
            <CardContent className="p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-primary text-lg">Upload Existing Template</h2>
                <button onClick={() => { setMode("list"); resetForm(); }} className="p-1.5 rounded-lg hover:bg-muted">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Template Name</label>
                  <input
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    placeholder="e.g., My Company Bid Format"
                    className="mt-1 w-full px-3 py-2.5 rounded-lg border bg-white text-sm focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Description</label>
                  <input
                    value={formDescription}
                    onChange={e => setFormDescription(e.target.value)}
                    placeholder="Optional notes"
                    className="mt-1 w-full px-3 py-2.5 rounded-lg border bg-white text-sm focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
                  Template File
                </label>
                <div
                  className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                    uploadFile ? "border-secondary/40 bg-secondary/5" : "border-border hover:border-secondary/30"
                  }`}
                  onDragOver={e => e.preventDefault()}
                  onDrop={e => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (file) setUploadFile(file);
                  }}
                >
                  {uploadFile ? (
                    <div className="space-y-2">
                      <FileText className="w-10 h-10 mx-auto text-secondary" />
                      <p className="text-sm font-semibold text-primary">{uploadFile.name}</p>
                      <p className="text-xs text-muted-foreground">{(uploadFile.size / 1024).toFixed(1)} KB</p>
                      <button onClick={() => setUploadFile(null)} className="text-xs text-red-500 underline">
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Upload className="w-10 h-10 mx-auto text-muted-foreground/40" />
                      <p className="text-sm text-muted-foreground">
                        Drag & drop your template, or{" "}
                        <label className="text-secondary underline cursor-pointer">
                          browse
                          <input
                            type="file"
                            accept=".pdf,.docx,.doc,.xlsx,.xls"
                            className="hidden"
                            onChange={e => setUploadFile(e.target.files?.[0] || null)}
                          />
                        </label>
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        Supported: PDF, Word (.docx), Excel (.xlsx) — your template will be used as the base format for generated bids
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <button
                onClick={() => setFormIsDefault(!formIsDefault)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  formIsDefault ? "bg-secondary/10 border-secondary/30 text-secondary" : "bg-white border-border text-muted-foreground"
                }`}
              >
                {formIsDefault ? <Star className="w-3 h-3" /> : <StarOff className="w-3 h-3" />}
                {formIsDefault ? "Default Template" : "Set as Default"}
              </button>

              <div className="flex items-center gap-3 justify-end">
                <Button variant="outline" onClick={() => { setMode("list"); resetForm(); }}>Cancel</Button>
                <Button onClick={handleUploadTemplate} disabled={!formName.trim() || !uploadFile || saving} className="gap-1.5">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  Upload Template
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {mode === "list" && (
          <>
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : templates.length === 0 ? (
              <div className="text-center py-16 space-y-4">
                <FileText className="w-12 h-12 mx-auto text-muted-foreground/30" />
                <h2 className="text-lg font-display font-bold text-primary">No Bid Templates Yet</h2>
                <p className="text-sm text-muted-foreground max-w-lg mx-auto">
                  Create a bid template from one of our themes, or upload your own existing template.
                  Templates control the structure and look of your generated bid documents.
                </p>
                <div className="flex items-center justify-center gap-3 mt-2">
                  <Button onClick={() => { resetForm(); setMode("upload"); }} variant="outline" className="gap-1.5">
                    <FileUp className="w-4 h-4" /> Upload Template
                  </Button>
                  <Button onClick={() => { resetForm(); setMode("create"); }} className="gap-1.5">
                    <Plus className="w-4 h-4" /> Create from Theme
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 mt-6">
                {templates.map(t => {
                  const theme = themes.find(th => th.id === t.theme);
                  const enabledSections = t.sections.filter(s => s.enabled);

                  return (
                    <Card key={t.id} className={`group hover:shadow-md transition-shadow ${t.isDefault ? "ring-2 ring-secondary/30" : ""}`}>
                      <CardContent className="p-5">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-3 flex-1">
                            {theme && (
                              <div className="w-10 h-14 rounded-lg border overflow-hidden shrink-0 shadow-sm">
                                <div className="h-full relative" style={{ backgroundColor: theme.colors.bg }}>
                                  <div className="absolute top-0 left-0 right-0 h-3" style={{ backgroundColor: theme.colors.primary }} />
                                  <div className="absolute top-4 left-1 right-1 h-0.5 rounded-full opacity-30" style={{ backgroundColor: theme.colors.primary }} />
                                  <div className="absolute top-5.5 left-1 right-2 h-0.5 rounded-full opacity-20" style={{ backgroundColor: theme.colors.primary }} />
                                  <div className="absolute bottom-1.5 left-1 w-3 h-1.5 rounded" style={{ backgroundColor: theme.colors.accent, opacity: 0.6 }} />
                                </div>
                              </div>
                            )}
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="font-display font-bold text-primary">{t.name}</h3>
                                {t.isDefault && (
                                  <span className="px-2 py-0.5 rounded-full bg-secondary/10 text-secondary text-[10px] font-bold uppercase tracking-wider">
                                    Default
                                  </span>
                                )}
                                {t.isUploaded && (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[10px] font-bold uppercase tracking-wider">
                                    Uploaded
                                  </span>
                                )}
                              </div>
                              {t.description && <p className="text-xs text-muted-foreground mt-1">{t.description}</p>}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {!t.isDefault && (
                              <button onClick={() => handleSetDefault(t.id)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-secondary" title="Set as default">
                                <Star className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button onClick={() => startEdit(t)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary" title="Edit">
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => handleDuplicate(t.id)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary" title="Duplicate">
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => handleDelete(t.id)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-red-500" title="Delete">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground flex-wrap">
                          <span className="flex items-center gap-1">
                            <Palette className="w-3 h-3" />
                            {theme?.name || t.theme}
                          </span>
                          <span>&middot;</span>
                          <span>{enabledSections.length} sections</span>
                          {t.uploadedFileName && (
                            <>
                              <span>&middot;</span>
                              <span className="flex items-center gap-1">
                                <FileUp className="w-3 h-3" /> {t.uploadedFileName}
                              </span>
                            </>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-1.5 mt-3">
                          {t.sections.map(section => (
                            <span
                              key={section.id}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                                section.enabled
                                  ? "bg-primary/5 text-primary/80 border-primary/10"
                                  : "bg-muted/20 text-muted-foreground/40 border-border/30 line-through"
                              }`}
                            >
                              {section.title}
                            </span>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

function getPlaceholder(type: string): string {
  switch (type) {
    case "cover":
      return "Add company logo placement instructions, project title format, date format, client info layout...";
    case "executive-summary":
      return "Default executive summary intro text, key highlights to include, recommended length...";
    case "pricing-table":
      return "Pricing table format notes — columns to include, subtotal placement, tax handling...";
    case "scope":
      return "Standard scope language, default inclusions/exclusions, formatting guidelines...";
    case "terms":
      return "Payment terms, warranty language, liability clauses, standard legal text...";
    case "exclusions":
      return "Common exclusions, clarification language, assumption statements...";
    case "timeline":
      return "Milestone format, duration estimates style, Gantt chart preferences...";
    case "qualifications":
      return "Company history, certifications, past project references, team bios...";
    default:
      return "Add content or instructions for this section...";
  }
}
