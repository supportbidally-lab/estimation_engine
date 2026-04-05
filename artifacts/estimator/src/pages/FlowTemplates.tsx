import { useState, useEffect } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button, Card, CardContent } from "@/components/ui";
import {
  Plus, Loader2, Trash2, Copy, Star, StarOff, Pencil, X,
  ArrowLeft, Save, ChevronDown, ChevronUp, ArrowDown,
  Workflow, Ruler, ClipboardList, MessageSquareWarning,
  BarChart3, DollarSign, ShieldAlert, ToggleLeft, ToggleRight,
  Search, Database, GitCompareArrows, FileText, Settings2,
  Info, CheckCircle2,
} from "lucide-react";
import { Link } from "wouter";

interface StepConfig {
  pricingSource?: "builtin" | "custom" | "both";
  scenarioIds?: number[];
  compareScenarios?: boolean;
  includeScopeInBid?: boolean;
  includeRFIInBid?: boolean;
  [key: string]: any;
}

interface FlowStep {
  order: number;
  serviceType: string;
  label: string;
  enabled: boolean;
  config: StepConfig;
}

interface FlowTemplate {
  id: number;
  name: string;
  description: string | null;
  steps: FlowStep[];
  scenarioIds: number[] | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Scenario {
  id: number;
  name: string;
  isDefault: boolean;
}

interface PipelineStepDef {
  type: string;
  label: string;
  description: string;
  category: string;
  configurable: boolean;
  configSchema?: Record<string, any>;
}

const serviceIcons: Record<string, React.ReactNode> = {
  analyze: <Search className="w-4 h-4" />,
  "pricing-lookup": <Database className="w-4 h-4" />,
  "scenario-compare": <GitCompareArrows className="w-4 h-4" />,
  scope: <ClipboardList className="w-4 h-4" />,
  rfi: <MessageSquareWarning className="w-4 h-4" />,
  risk: <ShieldAlert className="w-4 h-4" />,
  "project-report": <BarChart3 className="w-4 h-4" />,
  bid: <DollarSign className="w-4 h-4" />,
  takeoff: <Ruler className="w-4 h-4" />,
};

const categoryColors: Record<string, { bg: string; border: string; text: string; accent: string }> = {
  input: { bg: "bg-emerald-50", border: "border-emerald-200", text: "text-emerald-700", accent: "bg-emerald-500" },
  pricing: { bg: "bg-amber-50", border: "border-amber-200", text: "text-amber-700", accent: "bg-amber-500" },
  analysis: { bg: "bg-emerald-50", border: "border-emerald-200", text: "text-emerald-700", accent: "bg-emerald-500" },
  output: { bg: "bg-violet-50", border: "border-violet-200", text: "text-violet-700", accent: "bg-violet-500" },
};

const categoryLabels: Record<string, string> = {
  input: "INPUT",
  pricing: "PRICING",
  analysis: "ANALYSIS",
  output: "OUTPUT",
};

const defaultSteps: FlowStep[] = [
  { order: 1, serviceType: "analyze", label: "Document Analysis", enabled: true, config: {} },
  { order: 2, serviceType: "pricing-lookup", label: "Pricing Lookup", enabled: true, config: { pricingSource: "builtin" } },
  { order: 3, serviceType: "scenario-compare", label: "Scenario Comparison", enabled: false, config: { compareScenarios: false, scenarioIds: [] } },
  { order: 4, serviceType: "scope", label: "Scope of Work", enabled: true, config: {} },
  { order: 5, serviceType: "rfi", label: "RFI Log", enabled: true, config: {} },
  { order: 6, serviceType: "risk", label: "Risk Analysis", enabled: true, config: {} },
  { order: 7, serviceType: "project-report", label: "Project Intelligence Report", enabled: true, config: {} },
  { order: 8, serviceType: "bid", label: "Bid Assembly", enabled: true, config: { includeScopeInBid: true, includeRFIInBid: false } },
];

export default function FlowTemplates() {
  const { isAuthenticated, login } = useAuth();
  const [flows, setFlows] = useState<FlowTemplate[]>([]);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [pipelineDefs, setPipelineDefs] = useState<PipelineStepDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<FlowTemplate | null>(null);
  const [saving, setSaving] = useState(false);
  const [expandedStep, setExpandedStep] = useState<number | null>(null);

  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formSteps, setFormSteps] = useState<FlowStep[]>(defaultSteps);
  const [formScenarioIds, setFormScenarioIds] = useState<number[]>([]);
  const [formIsDefault, setFormIsDefault] = useState(false);

  const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");

  const fetchFlows = async () => {
    setLoading(true);
    try {
      const [flowRes, scenarioRes, serviceRes] = await Promise.all([
        fetch(`${baseUrl}/api/flows`, { credentials: "include" }),
        fetch(`${baseUrl}/api/scenarios`, { credentials: "include" }),
        fetch(`${baseUrl}/api/flows/services`, { credentials: "include" }),
      ]);
      const flowData = await flowRes.json();
      const scenarioData = await scenarioRes.json();
      const serviceData = await serviceRes.json();
      setFlows(flowData.data || []);
      setScenarios(scenarioData.data || []);
      setPipelineDefs(serviceData.data || []);
    } catch { /* empty */ }
    setLoading(false);
  };

  useEffect(() => {
    if (isAuthenticated) fetchFlows();
  }, [isAuthenticated]);

  const resetForm = () => {
    setFormName("");
    setFormDescription("");
    setFormSteps(defaultSteps);
    setFormScenarioIds([]);
    setFormIsDefault(false);
    setExpandedStep(null);
  };

  const startCreate = () => {
    resetForm();
    setEditing(null);
    setCreating(true);
  };

  const startEdit = (f: FlowTemplate) => {
    setFormName(f.name);
    setFormDescription(f.description || "");
    setFormSteps(f.steps);
    setFormScenarioIds(f.scenarioIds || []);
    setFormIsDefault(f.isDefault);
    setEditing(f);
    setCreating(true);
    setExpandedStep(null);
  };

  const handleSave = async () => {
    if (!formName.trim()) return;
    setSaving(true);

    const body = {
      name: formName.trim(),
      description: formDescription.trim() || null,
      steps: formSteps,
      scenarioIds: formScenarioIds,
      isDefault: formIsDefault,
    };

    try {
      if (editing) {
        await fetch(`${baseUrl}/api/flows/${editing.id}`, {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } else {
        await fetch(`${baseUrl}/api/flows`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      }
      setCreating(false);
      setEditing(null);
      resetForm();
      await fetchFlows();
    } catch { /* empty */ }
    setSaving(false);
  };

  const handleDelete = async (id: number) => {
    await fetch(`${baseUrl}/api/flows/${id}`, { method: "DELETE", credentials: "include" });
    await fetchFlows();
  };

  const handleDuplicate = async (id: number) => {
    await fetch(`${baseUrl}/api/flows/${id}/duplicate`, { method: "POST", credentials: "include" });
    await fetchFlows();
  };

  const handleSetDefault = async (id: number) => {
    await fetch(`${baseUrl}/api/flows/${id}`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true }),
    });
    await fetchFlows();
  };

  const toggleStep = (index: number) => {
    setFormSteps(prev => prev.map((s, i) => i === index ? { ...s, enabled: !s.enabled } : s));
  };

  const moveStep = (index: number, direction: "up" | "down") => {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= formSteps.length) return;
    setFormSteps(prev => {
      const newSteps = [...prev];
      [newSteps[index], newSteps[target]] = [newSteps[target], newSteps[index]];
      return newSteps.map((s, i) => ({ ...s, order: i + 1 }));
    });
  };

  const updateStepConfig = (index: number, key: string, value: any) => {
    setFormSteps(prev => prev.map((s, i) =>
      i === index ? { ...s, config: { ...s.config, [key]: value } } : s
    ));
  };

  const toggleScenarioInStep = (stepIndex: number, scenarioId: number) => {
    setFormSteps(prev => prev.map((s, i) => {
      if (i !== stepIndex) return s;
      const current = s.config.scenarioIds || [];
      const updated = current.includes(scenarioId)
        ? current.filter((id: number) => id !== scenarioId)
        : [...current, scenarioId];
      return { ...s, config: { ...s.config, scenarioIds: updated } };
    }));
  };

  const getStepDef = (type: string) => pipelineDefs.find(d => d.type === type);

  const renderStepConfig = (step: FlowStep, index: number) => {
    if (step.serviceType === "pricing-lookup") {
      return (
        <div className="mt-3 pt-3 border-t border-dashed space-y-3">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pricing Source</label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { value: "builtin", label: "Built-in DB", desc: "Standard pricing" },
              { value: "custom", label: "My Pricing DB", desc: "Your uploaded rates" },
              { value: "both", label: "Compare Both", desc: "Side-by-side" },
            ].map(opt => (
              <button
                key={opt.value}
                onClick={() => updateStepConfig(index, "pricingSource", opt.value)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  (step.config.pricingSource || "builtin") === opt.value
                    ? "bg-amber-50 border-amber-300 ring-1 ring-amber-300"
                    : "bg-white border-border hover:border-amber-200"
                }`}
              >
                <div className="text-xs font-bold text-primary">{opt.label}</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">{opt.desc}</div>
              </button>
            ))}
          </div>
          {step.config.pricingSource === "both" && (
            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-50/50 border border-amber-100">
              <Info className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" />
              <p className="text-[10px] text-amber-700">
                Comparison mode will show your custom pricing alongside built-in rates so you can see where they differ.
              </p>
            </div>
          )}
        </div>
      );
    }

    if (step.serviceType === "scenario-compare") {
      return (
        <div className="mt-3 pt-3 border-t border-dashed space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Scenarios to Compare</label>
            <button
              onClick={() => updateStepConfig(index, "compareScenarios", !step.config.compareScenarios)}
              className={`flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium border transition-colors ${
                step.config.compareScenarios
                  ? "bg-amber-50 border-amber-200 text-amber-700"
                  : "bg-white border-border text-muted-foreground"
              }`}
            >
              <GitCompareArrows className="w-3 h-3" />
              {step.config.compareScenarios ? "Side-by-Side On" : "Single Result"}
            </button>
          </div>
          {scenarios.length === 0 ? (
            <div className="p-3 rounded-lg bg-muted/30 border border-dashed text-center">
              <p className="text-xs text-muted-foreground">
                No pricing scenarios created yet.{" "}
                <Link href="/scenarios" className="text-secondary underline">Create one</Link>
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {scenarios.map(s => {
                const selected = (step.config.scenarioIds || []).includes(s.id);
                return (
                  <button
                    key={s.id}
                    onClick={() => toggleScenarioInStep(index, s.id)}
                    className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                      selected
                        ? "bg-amber-50 border-amber-300"
                        : "bg-white border-border hover:border-amber-200"
                    }`}
                  >
                    <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      selected ? "bg-amber-500 border-amber-500" : "border-border"
                    }`}>
                      {selected && <CheckCircle2 className="w-3 h-3 text-white" />}
                    </div>
                    <div className="flex-1">
                      <div className="text-xs font-semibold text-primary">{s.name}</div>
                    </div>
                    {s.isDefault && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-secondary/10 text-secondary font-medium">DEFAULT</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    if (step.serviceType === "bid") {
      return (
        <div className="mt-3 pt-3 border-t border-dashed space-y-2.5">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Bid Document Options</label>
          {[
            { key: "includeScopeInBid", label: "Include Scope of Work in bid document" },
            { key: "includeRFIInBid", label: "Include RFI Log in bid document" },
          ].map(opt => (
            <button
              key={opt.key}
              onClick={() => updateStepConfig(index, opt.key, !step.config[opt.key])}
              className="w-full flex items-center gap-2.5 p-2.5 rounded-lg border bg-white hover:border-violet-200 transition-colors text-left"
            >
              <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                step.config[opt.key] ? "bg-violet-500 border-violet-500" : "border-border"
              }`}>
                {step.config[opt.key] && <CheckCircle2 className="w-3 h-3 text-white" />}
              </div>
              <span className="text-xs text-primary">{opt.label}</span>
            </button>
          ))}
        </div>
      );
    }

    return null;
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-cream">
        <Header />
        <div className="container mx-auto px-4 py-16 text-center space-y-6">
          <Workflow className="w-16 h-16 mx-auto text-primary/30" />
          <h1 className="text-3xl font-display font-bold text-primary">Sign In Required</h1>
          <p className="text-muted-foreground">Log in to manage your estimation flows.</p>
          <Button onClick={login} size="lg" variant="secondary">Log In</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-10 max-w-4xl">
        <div className="flex items-center gap-3 mb-2">
          <Link href="/account">
            <button className="p-1.5 rounded-lg hover:bg-muted transition-colors">
              <ArrowLeft className="w-4 h-4 text-muted-foreground" />
            </button>
          </Link>
          <div className="flex-1">
            <h1 className="text-2xl font-display font-bold text-primary">Estimation Flows</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Build your estimation pipeline — control what runs, in what order, and with which pricing data</p>
          </div>
          {!creating && (
            <Button onClick={startCreate} size="sm" className="gap-1.5">
              <Plus className="w-4 h-4" /> New Flow
            </Button>
          )}
        </div>

        {creating && (
          <Card className="mt-6 border-secondary/30">
            <CardContent className="p-6 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-primary text-lg">
                  {editing ? "Edit Flow" : "Build Your Pipeline"}
                </h2>
                <button onClick={() => { setCreating(false); setEditing(null); resetForm(); }} className="p-1.5 rounded-lg hover:bg-muted">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Flow Name</label>
                  <input
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    placeholder="e.g., Full Analysis, Quick Bid, Budget Comparison"
                    className="mt-1 w-full px-3 py-2.5 rounded-lg border bg-white text-sm focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Description</label>
                  <input
                    value={formDescription}
                    onChange={e => setFormDescription(e.target.value)}
                    placeholder="When to use this flow"
                    className="mt-1 w-full px-3 py-2.5 rounded-lg border bg-white text-sm focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none"
                  />
                </div>
              </div>

              <button
                onClick={() => setFormIsDefault(!formIsDefault)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  formIsDefault ? "bg-secondary/10 border-secondary/30 text-secondary" : "bg-white border-border text-muted-foreground hover:border-secondary/30"
                }`}
              >
                {formIsDefault ? <Star className="w-3 h-3" /> : <StarOff className="w-3 h-3" />}
                {formIsDefault ? "Default Flow" : "Set as Default"}
              </button>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Pipeline Steps
                  </label>
                  <span className="text-[10px] text-muted-foreground">
                    {formSteps.filter(s => s.enabled).length} of {formSteps.length} active
                  </span>
                </div>

                <div className="relative">
                  {formSteps.map((step, i) => {
                    const def = getStepDef(step.serviceType);
                    const cat = def?.category || "analysis";
                    const colors = categoryColors[cat] || categoryColors.analysis;
                    const isExpanded = expandedStep === i;
                    const hasConfig = def?.configurable;

                    return (
                      <div key={step.serviceType}>
                        {i > 0 && (
                          <div className="flex justify-center py-1">
                            <ArrowDown className={`w-4 h-4 ${step.enabled ? "text-primary/30" : "text-border/50"}`} />
                          </div>
                        )}
                        <div
                          className={`relative rounded-xl border-2 transition-all ${
                            step.enabled
                              ? `${colors.bg} ${colors.border}`
                              : "bg-muted/20 border-border/40 opacity-50"
                          }`}
                        >
                          <div className="absolute -left-0.5 top-3 bottom-3 w-1 rounded-full" style={{
                            backgroundColor: step.enabled ? undefined : "transparent",
                          }}>
                            {step.enabled && <div className={`w-full h-full rounded-full ${colors.accent}`} />}
                          </div>

                          <div className="flex items-center gap-3 p-4 pl-5">
                            <div className="flex flex-col gap-0.5">
                              <button
                                onClick={() => moveStep(i, "up")}
                                disabled={i === 0}
                                className="p-0.5 text-muted-foreground hover:text-primary disabled:opacity-20"
                              >
                                <ChevronUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => moveStep(i, "down")}
                                disabled={i === formSteps.length - 1}
                                className="p-0.5 text-muted-foreground hover:text-primary disabled:opacity-20"
                              >
                                <ChevronDown className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                              step.enabled ? `bg-white ${colors.border} ${colors.text}` : "bg-muted border-border text-muted-foreground"
                            }`}>
                              {serviceIcons[step.serviceType] || <FileText className="w-4 h-4" />}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-primary">{step.label}</span>
                                <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                                  step.enabled ? `${colors.bg} ${colors.text} border ${colors.border}` : "bg-muted text-muted-foreground border border-border"
                                }`}>
                                  {categoryLabels[cat] || cat}
                                </span>
                              </div>
                              <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                                {def?.description || "Configure this step"}
                              </p>
                              {step.enabled && step.serviceType === "pricing-lookup" && step.config.pricingSource && (
                                <div className="text-[10px] text-amber-600 mt-1 font-medium">
                                  Source: {step.config.pricingSource === "both" ? "Compare Both" : step.config.pricingSource === "custom" ? "My Pricing DB" : "Built-in DB"}
                                </div>
                              )}
                              {step.enabled && step.serviceType === "scenario-compare" && (step.config.scenarioIds?.length || 0) > 0 && (
                                <div className="text-[10px] text-amber-600 mt-1 font-medium">
                                  {step.config.scenarioIds!.length} scenario{step.config.scenarioIds!.length !== 1 ? "s" : ""} selected
                                  {step.config.compareScenarios ? " (side-by-side)" : ""}
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              {hasConfig && step.enabled && (
                                <button
                                  onClick={() => setExpandedStep(isExpanded ? null : i)}
                                  className={`p-1.5 rounded-lg transition-colors ${
                                    isExpanded ? "bg-white shadow-sm text-primary" : "text-muted-foreground hover:bg-white/60"
                                  }`}
                                >
                                  <Settings2 className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                onClick={() => { toggleStep(i); if (isExpanded) setExpandedStep(null); }}
                                className={`p-1 rounded transition-colors ${step.enabled ? "text-secondary" : "text-muted-foreground"}`}
                              >
                                {step.enabled ? <ToggleRight className="w-6 h-6" /> : <ToggleLeft className="w-6 h-6" />}
                              </button>
                            </div>
                          </div>

                          {isExpanded && step.enabled && (
                            <div className="px-5 pb-4">
                              {renderStepConfig(step, i)}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-3 justify-end">
                <Button variant="outline" onClick={() => { setCreating(false); setEditing(null); resetForm(); }}>
                  Cancel
                </Button>
                <Button onClick={handleSave} disabled={!formName.trim() || saving} className="gap-1.5">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {editing ? "Save Changes" : "Create Flow"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : flows.length === 0 && !creating ? (
          <div className="text-center py-16 space-y-4">
            <Workflow className="w-12 h-12 mx-auto text-muted-foreground/30" />
            <h2 className="text-lg font-display font-bold text-primary">No Estimation Flows Yet</h2>
            <p className="text-sm text-muted-foreground max-w-lg mx-auto">
              Build your estimation pipeline — decide what gets analyzed first, which pricing data to use,
              which scenarios to compare, and how the final bid gets assembled.
            </p>
            <div className="flex flex-wrap justify-center gap-2 text-[10px] font-medium text-muted-foreground mt-2">
              <span className="px-2 py-1 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">Document Analysis</span>
              <span className="px-1">→</span>
              <span className="px-2 py-1 rounded-full bg-amber-50 text-amber-600 border border-amber-200">Pricing Lookup</span>
              <span className="px-1">→</span>
              <span className="px-2 py-1 rounded-full bg-amber-50 text-amber-600 border border-amber-200">Scenarios</span>
              <span className="px-1">→</span>
              <span className="px-2 py-1 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">Scope & RFI</span>
              <span className="px-1">→</span>
              <span className="px-2 py-1 rounded-full bg-violet-50 text-violet-600 border border-violet-200">Bid Assembly</span>
            </div>
            <Button onClick={startCreate} className="gap-1.5 mt-2">
              <Plus className="w-4 h-4" /> Build Your First Pipeline
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 mt-6">
            {flows.map(f => {
              const enabledSteps = f.steps.filter(s => s.enabled);
              const pricingStep = f.steps.find(s => s.serviceType === "pricing-lookup" && s.enabled);
              const scenarioStep = f.steps.find(s => s.serviceType === "scenario-compare" && s.enabled);

              return (
                <Card key={f.id} className={`group hover:shadow-md transition-shadow ${f.isDefault ? "ring-2 ring-secondary/30" : ""}`}>
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-display font-bold text-primary">{f.name}</h3>
                          {f.isDefault && (
                            <span className="px-2 py-0.5 rounded-full bg-secondary/10 text-secondary text-[10px] font-bold uppercase tracking-wider">
                              Default
                            </span>
                          )}
                        </div>
                        {f.description && <p className="text-xs text-muted-foreground mt-1">{f.description}</p>}
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {!f.isDefault && (
                          <button onClick={() => handleSetDefault(f.id)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-secondary" title="Set as default">
                            <Star className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button onClick={() => startEdit(f)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary" title="Edit">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleDuplicate(f.id)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary" title="Duplicate">
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleDelete(f.id)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-red-500" title="Delete">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 mt-4 flex-wrap">
                      {f.steps.map((step, i) => {
                        const def = getStepDef(step.serviceType);
                        const cat = def?.category || "analysis";
                        const colors = categoryColors[cat] || categoryColors.analysis;

                        return (
                          <div key={i} className="flex items-center gap-1.5">
                            {i > 0 && (
                              <ArrowDown className={`w-3 h-3 rotate-[-90deg] ${step.enabled ? "text-primary/25" : "text-border/30"}`} />
                            )}
                            <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                              step.enabled
                                ? `${colors.bg} ${colors.text} ${colors.border}`
                                : "bg-muted/20 text-muted-foreground/40 border-border/30 line-through"
                            }`}>
                              {serviceIcons[step.serviceType]}
                              <span className="hidden sm:inline">{step.label}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground flex-wrap">
                      <span>{enabledSteps.length} steps active</span>
                      {pricingStep && (
                        <>
                          <span>&middot;</span>
                          <span className="flex items-center gap-1">
                            <Database className="w-3 h-3" />
                            {pricingStep.config.pricingSource === "both" ? "Compare Both DBs" : pricingStep.config.pricingSource === "custom" ? "My Pricing" : "Built-in Pricing"}
                          </span>
                        </>
                      )}
                      {scenarioStep && (scenarioStep.config.scenarioIds?.length || 0) > 0 && (
                        <>
                          <span>&middot;</span>
                          <span className="flex items-center gap-1">
                            <GitCompareArrows className="w-3 h-3" />
                            {scenarioStep.config.scenarioIds!.length} scenario{scenarioStep.config.scenarioIds!.length !== 1 ? "s" : ""}
                          </span>
                        </>
                      )}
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
