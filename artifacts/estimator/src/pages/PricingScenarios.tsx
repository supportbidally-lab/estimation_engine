import { useState, useEffect } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button, Card, CardContent } from "@/components/ui";
import {
  Plus, Loader2, Trash2, Copy, Star, StarOff, Pencil, X, Check,
  DollarSign, Percent, Calculator, AlertTriangle, Moon, Clock,
  HardHat, ArrowLeft, Save, ChevronDown, ChevronUp,
} from "lucide-react";
import { Link } from "wouter";

interface CustomFormula {
  name: string;
  field: string;
  operator: string;
  value: number;
  description?: string;
}

interface CustomCondition {
  name: string;
  enabled: boolean;
  multiplier: number;
}

interface Formulas {
  laborRate: number | null;
  laborBurden: number | null;
  materialMarkup: number | null;
  overheadPercent: number | null;
  profitPercent: number | null;
  contingency: number | null;
  rushMultiplier: number | null;
  complexityFactor: number | null;
  customFormulas: CustomFormula[];
}

interface Conditions {
  rushJob: boolean;
  unionRates: boolean;
  prevailingWage: boolean;
  weekendWork: boolean;
  nightShift: boolean;
  customConditions: CustomCondition[];
}

interface Scenario {
  id: number;
  name: string;
  description: string | null;
  isDefault: boolean;
  formulas: Formulas;
  conditions: Conditions | null;
  createdAt: string;
  updatedAt: string;
}

const defaultFormulas: Formulas = {
  laborRate: 65,
  laborBurden: 35,
  materialMarkup: 15,
  overheadPercent: 18,
  profitPercent: 12,
  contingency: 5,
  rushMultiplier: 1.0,
  complexityFactor: 1.0,
  customFormulas: [],
};

const defaultConditions: Conditions = {
  rushJob: false,
  unionRates: false,
  prevailingWage: false,
  weekendWork: false,
  nightShift: false,
  customConditions: [],
};

const formulaFields = [
  { key: "laborRate", label: "Labor Rate", icon: <DollarSign className="w-4 h-4" />, unit: "$/hr", description: "Base hourly labor rate for shop and field work" },
  { key: "laborBurden", label: "Labor Burden", icon: <Percent className="w-4 h-4" />, unit: "%", description: "Benefits, taxes, insurance as % of labor" },
  { key: "materialMarkup", label: "Material Markup", icon: <Percent className="w-4 h-4" />, unit: "%", description: "Markup on raw material costs" },
  { key: "overheadPercent", label: "Overhead", icon: <Percent className="w-4 h-4" />, unit: "%", description: "General & administrative overhead" },
  { key: "profitPercent", label: "Profit Margin", icon: <Percent className="w-4 h-4" />, unit: "%", description: "Target profit percentage" },
  { key: "contingency", label: "Contingency", icon: <AlertTriangle className="w-4 h-4" />, unit: "%", description: "Buffer for unknowns and changes" },
  { key: "rushMultiplier", label: "Rush Multiplier", icon: <Clock className="w-4 h-4" />, unit: "x", description: "Multiplier for expedited schedules" },
  { key: "complexityFactor", label: "Complexity Factor", icon: <Calculator className="w-4 h-4" />, unit: "x", description: "Adjustment for project complexity" },
];

const conditionOptions = [
  { key: "rushJob", label: "Rush Job", icon: <Clock className="w-4 h-4" />, description: "Apply rush multiplier to total" },
  { key: "unionRates", label: "Union Rates", icon: <HardHat className="w-4 h-4" />, description: "Use union scale labor rates" },
  { key: "prevailingWage", label: "Prevailing Wage", icon: <DollarSign className="w-4 h-4" />, description: "Government / Davis-Bacon rates" },
  { key: "weekendWork", label: "Weekend Work", icon: <Clock className="w-4 h-4" />, description: "OT rates for weekend scheduling" },
  { key: "nightShift", label: "Night Shift", icon: <Moon className="w-4 h-4" />, description: "Differential for night work" },
];

export default function PricingScenarios() {
  const { isAuthenticated, login } = useAuth();
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Scenario | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expandedFormula, setExpandedFormula] = useState(true);
  const [expandedConditions, setExpandedConditions] = useState(false);
  const [expandedCustom, setExpandedCustom] = useState(false);

  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formFormulas, setFormFormulas] = useState<Formulas>(defaultFormulas);
  const [formConditions, setFormConditions] = useState<Conditions>(defaultConditions);
  const [formIsDefault, setFormIsDefault] = useState(false);

  const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");

  const fetchScenarios = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${baseUrl}/api/scenarios`, { credentials: "include" });
      const data = await res.json();
      setScenarios(data.data || []);
    } catch { /* empty */ }
    setLoading(false);
  };

  useEffect(() => {
    if (isAuthenticated) fetchScenarios();
  }, [isAuthenticated]);

  const resetForm = () => {
    setFormName("");
    setFormDescription("");
    setFormFormulas(defaultFormulas);
    setFormConditions(defaultConditions);
    setFormIsDefault(false);
  };

  const startCreate = () => {
    resetForm();
    setEditing(null);
    setCreating(true);
  };

  const startEdit = (s: Scenario) => {
    setFormName(s.name);
    setFormDescription(s.description || "");
    setFormFormulas(s.formulas);
    setFormConditions(s.conditions || defaultConditions);
    setFormIsDefault(s.isDefault);
    setEditing(s);
    setCreating(true);
  };

  const handleSave = async () => {
    if (!formName.trim()) return;
    setSaving(true);

    const body = {
      name: formName.trim(),
      description: formDescription.trim() || null,
      formulas: formFormulas,
      conditions: formConditions,
      isDefault: formIsDefault,
    };

    try {
      if (editing) {
        await fetch(`${baseUrl}/api/scenarios/${editing.id}`, {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } else {
        await fetch(`${baseUrl}/api/scenarios`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      }
      setCreating(false);
      setEditing(null);
      resetForm();
      await fetchScenarios();
    } catch { /* empty */ }
    setSaving(false);
  };

  const handleDelete = async (id: number) => {
    await fetch(`${baseUrl}/api/scenarios/${id}`, { method: "DELETE", credentials: "include" });
    await fetchScenarios();
  };

  const handleDuplicate = async (id: number) => {
    await fetch(`${baseUrl}/api/scenarios/${id}/duplicate`, { method: "POST", credentials: "include" });
    await fetchScenarios();
  };

  const handleSetDefault = async (id: number) => {
    await fetch(`${baseUrl}/api/scenarios/${id}`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true }),
    });
    await fetchScenarios();
  };

  const updateFormulaField = (key: string, value: number | null) => {
    setFormFormulas(prev => ({ ...prev, [key]: value }));
  };

  const updateCondition = (key: string, value: boolean) => {
    setFormConditions(prev => ({ ...prev, [key]: value }));
  };

  const addCustomFormula = () => {
    setFormFormulas(prev => ({
      ...prev,
      customFormulas: [...prev.customFormulas, { name: "", field: "total", operator: "multiply", value: 1, description: "" }],
    }));
  };

  const removeCustomFormula = (index: number) => {
    setFormFormulas(prev => ({
      ...prev,
      customFormulas: prev.customFormulas.filter((_, i) => i !== index),
    }));
  };

  const updateCustomFormula = (index: number, updates: Partial<CustomFormula>) => {
    setFormFormulas(prev => ({
      ...prev,
      customFormulas: prev.customFormulas.map((f, i) => i === index ? { ...f, ...updates } : f),
    }));
  };

  const addCustomCondition = () => {
    setFormConditions(prev => ({
      ...prev,
      customConditions: [...prev.customConditions, { name: "", enabled: false, multiplier: 1.0 }],
    }));
  };

  const removeCustomCondition = (index: number) => {
    setFormConditions(prev => ({
      ...prev,
      customConditions: prev.customConditions.filter((_, i) => i !== index),
    }));
  };

  const computePreview = () => {
    const base = 10000;
    const labor = base * (1 + (formFormulas.laborBurden || 0) / 100);
    const materialCost = base * (1 + (formFormulas.materialMarkup || 0) / 100);
    const subtotal = labor + materialCost;
    const withOverhead = subtotal * (1 + (formFormulas.overheadPercent || 0) / 100);
    const withProfit = withOverhead * (1 + (formFormulas.profitPercent || 0) / 100);
    const withContingency = withProfit * (1 + (formFormulas.contingency || 0) / 100);
    const final = withContingency * (formFormulas.rushMultiplier || 1) * (formFormulas.complexityFactor || 1);
    return Math.round(final);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-cream">
        <Header />
        <div className="container mx-auto px-4 py-16 text-center space-y-6">
          <Calculator className="w-16 h-16 mx-auto text-primary/30" />
          <h1 className="text-3xl font-display font-bold text-primary">Sign In Required</h1>
          <p className="text-muted-foreground">Log in to manage your pricing scenarios.</p>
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
            <h1 className="text-2xl font-display font-bold text-primary">Pricing Scenarios</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Formula-based pricing structures for bid creation</p>
          </div>
          {!creating && (
            <Button onClick={startCreate} size="sm" className="gap-1.5">
              <Plus className="w-4 h-4" /> New Scenario
            </Button>
          )}
        </div>

        {creating && (
          <Card className="mt-6 border-secondary/30">
            <CardContent className="p-6 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-primary text-lg">
                  {editing ? "Edit Scenario" : "Create Pricing Scenario"}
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
                    placeholder="e.g., Standard, Rush Job, Budget"
                    className="mt-1 w-full px-3 py-2.5 rounded-lg border bg-white text-sm focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Description</label>
                  <input
                    value={formDescription}
                    onChange={e => setFormDescription(e.target.value)}
                    placeholder="Brief description of when to use this scenario"
                    className="mt-1 w-full px-3 py-2.5 rounded-lg border bg-white text-sm focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setFormIsDefault(!formIsDefault)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    formIsDefault ? "bg-secondary/10 border-secondary/30 text-secondary" : "bg-white border-border text-muted-foreground hover:border-secondary/30"
                  }`}
                >
                  {formIsDefault ? <Star className="w-3 h-3" /> : <StarOff className="w-3 h-3" />}
                  {formIsDefault ? "Default Scenario" : "Set as Default"}
                </button>
              </div>

              <div className="border rounded-xl overflow-hidden">
                <button
                  onClick={() => setExpandedFormula(!expandedFormula)}
                  className="w-full flex items-center justify-between px-4 py-3 bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <span className="font-semibold text-sm text-primary flex items-center gap-2">
                    <Calculator className="w-4 h-4 text-secondary" /> Formula Parameters
                  </span>
                  {expandedFormula ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {expandedFormula && (
                  <div className="p-4 grid sm:grid-cols-2 gap-4">
                    {formulaFields.map(f => (
                      <div key={f.key} className="space-y-1">
                        <label className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                          {f.icon} {f.label}
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            step="any"
                            value={formFormulas[f.key as keyof Formulas] as number ?? ""}
                            onChange={e => updateFormulaField(f.key, e.target.value ? Number(e.target.value) : null)}
                            className="w-full px-3 py-2 pr-10 rounded-lg border bg-white text-sm focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none"
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{f.unit}</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground">{f.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border rounded-xl overflow-hidden">
                <button
                  onClick={() => setExpandedConditions(!expandedConditions)}
                  className="w-full flex items-center justify-between px-4 py-3 bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <span className="font-semibold text-sm text-primary flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-secondary" /> Conditions
                  </span>
                  {expandedConditions ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {expandedConditions && (
                  <div className="p-4 space-y-3">
                    {conditionOptions.map(c => (
                      <label key={c.key} className="flex items-center gap-3 p-3 rounded-lg border hover:border-secondary/30 transition-colors cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formConditions[c.key as keyof Conditions] as boolean}
                          onChange={e => updateCondition(c.key, e.target.checked)}
                          className="w-4 h-4 rounded border-gray-300 text-secondary focus:ring-secondary"
                        />
                        <div className="flex items-center gap-2 flex-1">
                          <span className="text-muted-foreground">{c.icon}</span>
                          <div>
                            <div className="text-sm font-medium text-primary">{c.label}</div>
                            <div className="text-[10px] text-muted-foreground">{c.description}</div>
                          </div>
                        </div>
                      </label>
                    ))}

                    <div className="pt-2 border-t">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-muted-foreground uppercase">Custom Conditions</span>
                        <button onClick={addCustomCondition} className="text-xs text-secondary hover:underline flex items-center gap-1">
                          <Plus className="w-3 h-3" /> Add
                        </button>
                      </div>
                      {formConditions.customConditions.map((cc, i) => (
                        <div key={i} className="flex items-center gap-2 mb-2">
                          <input
                            value={cc.name}
                            onChange={e => {
                              const updated = [...formConditions.customConditions];
                              updated[i] = { ...cc, name: e.target.value };
                              setFormConditions(prev => ({ ...prev, customConditions: updated }));
                            }}
                            placeholder="Condition name"
                            className="flex-1 px-2 py-1.5 rounded border text-sm bg-white"
                          />
                          <input
                            type="number"
                            step="0.01"
                            value={cc.multiplier}
                            onChange={e => {
                              const updated = [...formConditions.customConditions];
                              updated[i] = { ...cc, multiplier: Number(e.target.value) };
                              setFormConditions(prev => ({ ...prev, customConditions: updated }));
                            }}
                            className="w-20 px-2 py-1.5 rounded border text-sm bg-white"
                          />
                          <span className="text-xs text-muted-foreground">x</span>
                          <button onClick={() => removeCustomCondition(i)} className="p-1 text-red-400 hover:text-red-600">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="border rounded-xl overflow-hidden">
                <button
                  onClick={() => setExpandedCustom(!expandedCustom)}
                  className="w-full flex items-center justify-between px-4 py-3 bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <span className="font-semibold text-sm text-primary flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-secondary" /> Custom Formulas
                  </span>
                  {expandedCustom ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {expandedCustom && (
                  <div className="p-4 space-y-3">
                    {formFormulas.customFormulas.map((cf, i) => (
                      <div key={i} className="p-3 border rounded-lg space-y-2">
                        <div className="flex items-center gap-2">
                          <input
                            value={cf.name}
                            onChange={e => updateCustomFormula(i, { name: e.target.value })}
                            placeholder="Formula name"
                            className="flex-1 px-2 py-1.5 rounded border text-sm bg-white"
                          />
                          <button onClick={() => removeCustomFormula(i)} className="p-1 text-red-400 hover:text-red-600">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={cf.field}
                            onChange={e => updateCustomFormula(i, { field: e.target.value })}
                            className="px-2 py-1.5 rounded border text-sm bg-white"
                          >
                            <option value="total">Total</option>
                            <option value="labor">Labor</option>
                            <option value="material">Material</option>
                            <option value="overhead">Overhead</option>
                          </select>
                          <select
                            value={cf.operator}
                            onChange={e => updateCustomFormula(i, { operator: e.target.value })}
                            className="px-2 py-1.5 rounded border text-sm bg-white"
                          >
                            <option value="multiply">Multiply by</option>
                            <option value="add_percent">Add %</option>
                            <option value="add_flat">Add flat $</option>
                            <option value="subtract_percent">Subtract %</option>
                          </select>
                          <input
                            type="number"
                            step="any"
                            value={cf.value}
                            onChange={e => updateCustomFormula(i, { value: Number(e.target.value) })}
                            className="w-24 px-2 py-1.5 rounded border text-sm bg-white"
                          />
                        </div>
                        <input
                          value={cf.description || ""}
                          onChange={e => updateCustomFormula(i, { description: e.target.value })}
                          placeholder="Description (optional)"
                          className="w-full px-2 py-1.5 rounded border text-xs bg-white text-muted-foreground"
                        />
                      </div>
                    ))}
                    <button onClick={addCustomFormula} className="w-full py-2 border border-dashed rounded-lg text-xs text-muted-foreground hover:border-secondary/40 hover:text-secondary transition-colors flex items-center justify-center gap-1">
                      <Plus className="w-3 h-3" /> Add Custom Formula
                    </button>
                  </div>
                )}
              </div>

              <Card className="bg-muted/30">
                <CardContent className="p-4">
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Preview (on $10,000 base)</div>
                  <div className="text-2xl font-display font-bold text-primary">
                    ${computePreview().toLocaleString()}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {((computePreview() / 10000 - 1) * 100).toFixed(1)}% markup from base cost
                  </div>
                </CardContent>
              </Card>

              <div className="flex items-center gap-3 justify-end">
                <Button variant="outline" onClick={() => { setCreating(false); setEditing(null); resetForm(); }}>
                  Cancel
                </Button>
                <Button onClick={handleSave} disabled={!formName.trim() || saving} className="gap-1.5">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {editing ? "Save Changes" : "Create Scenario"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : scenarios.length === 0 && !creating ? (
          <div className="text-center py-16 space-y-4">
            <Calculator className="w-12 h-12 mx-auto text-muted-foreground/30" />
            <h2 className="text-lg font-display font-bold text-primary">No Pricing Scenarios Yet</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Create pricing scenarios with different formulas for labor rates, markups, overhead, and profit margins. Apply them to bids for different project types.
            </p>
            <Button onClick={startCreate} className="gap-1.5">
              <Plus className="w-4 h-4" /> Create Your First Scenario
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 mt-6">
            {scenarios.map(s => (
              <Card key={s.id} className={`group hover:shadow-md transition-shadow ${s.isDefault ? "ring-2 ring-secondary/30" : ""}`}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display font-bold text-primary">{s.name}</h3>
                        {s.isDefault && (
                          <span className="px-2 py-0.5 rounded-full bg-secondary/10 text-secondary text-[10px] font-bold uppercase tracking-wider">
                            Default
                          </span>
                        )}
                      </div>
                      {s.description && <p className="text-xs text-muted-foreground mt-1">{s.description}</p>}
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {!s.isDefault && (
                        <button onClick={() => handleSetDefault(s.id)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-secondary" title="Set as default">
                          <Star className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button onClick={() => startEdit(s)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary" title="Edit">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleDuplicate(s.id)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary" title="Duplicate">
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleDelete(s.id)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-red-500" title="Delete">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-3 mt-4">
                    <div className="p-2.5 rounded-lg bg-muted/40 text-center">
                      <div className="text-xs text-muted-foreground">Labor</div>
                      <div className="text-sm font-bold text-primary">${s.formulas.laborRate || 0}/hr</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-muted/40 text-center">
                      <div className="text-xs text-muted-foreground">Overhead</div>
                      <div className="text-sm font-bold text-primary">{s.formulas.overheadPercent || 0}%</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-muted/40 text-center">
                      <div className="text-xs text-muted-foreground">Profit</div>
                      <div className="text-sm font-bold text-primary">{s.formulas.profitPercent || 0}%</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-muted/40 text-center">
                      <div className="text-xs text-muted-foreground">Rush</div>
                      <div className="text-sm font-bold text-primary">{s.formulas.rushMultiplier || 1}x</div>
                    </div>
                  </div>

                  {s.conditions && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {s.conditions.rushJob && <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-medium border border-amber-200">Rush</span>}
                      {s.conditions.unionRates && <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-medium border border-emerald-200">Union</span>}
                      {s.conditions.prevailingWage && <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[10px] font-medium border border-purple-200">Prevailing Wage</span>}
                      {s.conditions.weekendWork && <span className="px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 text-[10px] font-medium border border-orange-200">Weekend</span>}
                      {s.conditions.nightShift && <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-medium border border-emerald-200">Night</span>}
                      {s.conditions.customConditions?.filter(c => c.enabled).map((c, i) => (
                        <span key={i} className="px-2 py-0.5 rounded-full bg-gray-50 text-gray-700 text-[10px] font-medium border border-gray-200">{c.name}</span>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
