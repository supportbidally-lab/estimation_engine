import { useState, useEffect } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button, Card, CardContent } from "@/components/ui";
import {
  Plus, Loader2, Trash2, Copy, Star, StarOff, Pencil, X,
  ArrowLeft, Save, GripVertical, ChevronDown, ChevronUp,
  Workflow, Ruler, ClipboardList, MessageSquareWarning,
  BarChart3, DollarSign, ShieldAlert, ToggleLeft, ToggleRight,
} from "lucide-react";
import { Link } from "wouter";

interface FlowStep {
  order: number;
  serviceType: string;
  label: string;
  enabled: boolean;
  config: Record<string, any>;
}

interface FlowTemplate {
  id: number;
  name: string;
  description: string | null;
  steps: FlowStep[];
  defaultScenarioId: number | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

interface ServiceDef {
  type: string;
  label: string;
  description: string;
}

const serviceIcons: Record<string, React.ReactNode> = {
  takeoff: <Ruler className="w-4 h-4" />,
  scope: <ClipboardList className="w-4 h-4" />,
  rfi: <MessageSquareWarning className="w-4 h-4" />,
  "project-report": <BarChart3 className="w-4 h-4" />,
  bid: <DollarSign className="w-4 h-4" />,
  risk: <ShieldAlert className="w-4 h-4" />,
};

const serviceColors: Record<string, string> = {
  takeoff: "bg-blue-50 text-blue-600 border-blue-200",
  scope: "bg-emerald-50 text-emerald-600 border-emerald-200",
  rfi: "bg-amber-50 text-amber-600 border-amber-200",
  "project-report": "bg-violet-50 text-violet-600 border-violet-200",
  bid: "bg-secondary/10 text-secondary border-secondary/30",
  risk: "bg-red-50 text-red-600 border-red-200",
};

const defaultSteps: FlowStep[] = [
  { order: 1, serviceType: "takeoff", label: "Online Takeoff", enabled: true, config: {} },
  { order: 2, serviceType: "scope", label: "Scope of Work", enabled: true, config: {} },
  { order: 3, serviceType: "rfi", label: "RFI Log", enabled: true, config: {} },
  { order: 4, serviceType: "project-report", label: "Project Intelligence Report", enabled: true, config: {} },
  { order: 5, serviceType: "bid", label: "Bid Creator", enabled: true, config: {} },
  { order: 6, serviceType: "risk", label: "Risk Analysis", enabled: true, config: {} },
];

interface Scenario {
  id: number;
  name: string;
  isDefault: boolean;
}

export default function FlowTemplates() {
  const { isAuthenticated, login } = useAuth();
  const [flows, setFlows] = useState<FlowTemplate[]>([]);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<FlowTemplate | null>(null);
  const [saving, setSaving] = useState(false);

  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formSteps, setFormSteps] = useState<FlowStep[]>(defaultSteps);
  const [formScenarioId, setFormScenarioId] = useState<number | null>(null);
  const [formIsDefault, setFormIsDefault] = useState(false);

  const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");

  const fetchFlows = async () => {
    setLoading(true);
    try {
      const [flowRes, scenarioRes] = await Promise.all([
        fetch(`${baseUrl}/api/flows`, { credentials: "include" }),
        fetch(`${baseUrl}/api/scenarios`, { credentials: "include" }),
      ]);
      const flowData = await flowRes.json();
      const scenarioData = await scenarioRes.json();
      setFlows(flowData.data || []);
      setScenarios(scenarioData.data || []);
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
    setFormScenarioId(null);
    setFormIsDefault(false);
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
    setFormScenarioId(f.defaultScenarioId);
    setFormIsDefault(f.isDefault);
    setEditing(f);
    setCreating(true);
  };

  const handleSave = async () => {
    if (!formName.trim()) return;
    setSaving(true);

    const body = {
      name: formName.trim(),
      description: formDescription.trim() || null,
      steps: formSteps,
      defaultScenarioId: formScenarioId,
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
            <p className="text-sm text-muted-foreground mt-0.5">Create reusable workflows for your estimation process</p>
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
                  {editing ? "Edit Flow" : "Create Estimation Flow"}
                </h2>
                <button onClick={() => { setCreating(false); setEditing(null); resetForm(); }} className="p-1.5 rounded-lg hover:bg-muted">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Name</label>
                  <input
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    placeholder="e.g., Full Analysis, Quick Takeoff, Bid Only"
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

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setFormIsDefault(!formIsDefault)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    formIsDefault ? "bg-secondary/10 border-secondary/30 text-secondary" : "bg-white border-border text-muted-foreground hover:border-secondary/30"
                  }`}
                >
                  {formIsDefault ? <Star className="w-3 h-3" /> : <StarOff className="w-3 h-3" />}
                  {formIsDefault ? "Default Flow" : "Set as Default"}
                </button>

                {scenarios.length > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Pricing:</span>
                    <select
                      value={formScenarioId ?? ""}
                      onChange={e => setFormScenarioId(e.target.value ? Number(e.target.value) : null)}
                      className="px-2 py-1.5 rounded border text-xs bg-white"
                    >
                      <option value="">No default scenario</option>
                      {scenarios.map(s => (
                        <option key={s.id} value={s.id}>{s.name}{s.isDefault ? " (default)" : ""}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 block">
                  Steps — drag to reorder, toggle to include/exclude
                </label>
                <div className="space-y-2">
                  {formSteps.map((step, i) => (
                    <div
                      key={step.serviceType}
                      className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all ${
                        step.enabled
                          ? "bg-white border-border hover:border-secondary/30"
                          : "bg-muted/30 border-border/50 opacity-60"
                      }`}
                    >
                      <div className="flex flex-col gap-0.5">
                        <button
                          onClick={() => moveStep(i, "up")}
                          disabled={i === 0}
                          className="p-0.5 text-muted-foreground hover:text-primary disabled:opacity-20"
                        >
                          <ChevronUp className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => moveStep(i, "down")}
                          disabled={i === formSteps.length - 1}
                          className="p-0.5 text-muted-foreground hover:text-primary disabled:opacity-20"
                        >
                          <ChevronDown className="w-3 h-3" />
                        </button>
                      </div>

                      <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${serviceColors[step.serviceType] || "bg-muted text-muted-foreground border-border"}`}>
                        {serviceIcons[step.serviceType]}
                      </div>

                      <div className="flex-1">
                        <div className="text-sm font-semibold text-primary">{step.label}</div>
                        <div className="text-[10px] text-muted-foreground font-mono uppercase tracking-wider">
                          Step {i + 1} &middot; {step.serviceType}
                        </div>
                      </div>

                      <button
                        onClick={() => toggleStep(i)}
                        className={`p-1 rounded transition-colors ${step.enabled ? "text-secondary" : "text-muted-foreground"}`}
                      >
                        {step.enabled ? <ToggleRight className="w-6 h-6" /> : <ToggleLeft className="w-6 h-6" />}
                      </button>
                    </div>
                  ))}
                </div>
                <p className="text-[10px] text-muted-foreground mt-2">
                  {formSteps.filter(s => s.enabled).length} of {formSteps.length} steps enabled
                </p>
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
            <h2 className="text-lg font-display font-bold text-primary">No Flows Yet</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Create estimation flows to define which AI analysis steps run and in what order. Link a pricing scenario for automatic formula application.
            </p>
            <Button onClick={startCreate} className="gap-1.5">
              <Plus className="w-4 h-4" /> Create Your First Flow
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 mt-6">
            {flows.map(f => {
              const enabledSteps = f.steps.filter(s => s.enabled);
              const linkedScenario = scenarios.find(s => s.id === f.defaultScenarioId);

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

                    <div className="flex items-center gap-2 mt-4 flex-wrap">
                      {f.steps.map((step, i) => (
                        <div key={i} className="flex items-center gap-1.5">
                          {i > 0 && <div className={`w-4 h-px ${step.enabled ? "bg-secondary/40" : "bg-border"}`} />}
                          <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                            step.enabled
                              ? serviceColors[step.serviceType] || "bg-muted text-muted-foreground border-border"
                              : "bg-muted/30 text-muted-foreground/50 border-border/30 line-through"
                          }`}>
                            {serviceIcons[step.serviceType]}
                            <span className="hidden sm:inline">{step.label}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
                      <span>{enabledSteps.length} steps active</span>
                      {linkedScenario && (
                        <>
                          <span>&middot;</span>
                          <span className="flex items-center gap-1">
                            <DollarSign className="w-3 h-3" />
                            {linkedScenario.name}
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
