import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button, Card, CardContent } from "@/components/ui";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2, User, Plus, Trash2, Edit3, Send, CheckCircle, Clock,
  XCircle, SlidersHorizontal, ArrowLeft, Info, Lightbulb, ChevronDown,
  ChevronUp, Save, X,
} from "lucide-react";
import { Link } from "wouter";

interface CustomParam {
  id: number;
  parameterName: string;
  description: string | null;
  category: string;
  dataType: string;
  options: string[] | null;
  defaultValue: string | null;
  currentValue: string | null;
  unit: string | null;
  status: string;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

const CATEGORIES = [
  { value: "company-profile", label: "Company Profile" },
  { value: "estimation", label: "Estimation" },
  { value: "takeoff", label: "Takeoff" },
  { value: "pricing", label: "Pricing & Rates" },
  { value: "reporting", label: "Reporting" },
  { value: "other", label: "Other" },
];

const DATA_TYPES = [
  { value: "text", label: "Text" },
  { value: "number", label: "Number" },
  { value: "boolean", label: "Yes / No" },
  { value: "select", label: "Dropdown (Multiple Options)" },
  { value: "percentage", label: "Percentage" },
  { value: "currency", label: "Currency ($)" },
];

const STATUS_CONFIG: Record<string, { icon: typeof Clock; color: string; bg: string; label: string }> = {
  requested: { icon: Clock, color: "text-amber-600", bg: "bg-amber-50", label: "Pending Review" },
  approved: { icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-50", label: "Approved" },
  active: { icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-50", label: "Active" },
  rejected: { icon: XCircle, color: "text-red-500", bg: "bg-red-50", label: "Declined" },
};

const SUGGESTION_EXAMPLES = [
  { name: "Travel Time Rate", category: "pricing", desc: "Per-hour rate for crew travel to job sites beyond a certain radius", dataType: "currency" },
  { name: "Union Fringe Rate", category: "pricing", desc: "Additional percentage for union fringe benefits on top of labor rates", dataType: "percentage" },
  { name: "Custom Finish Factor", category: "estimation", desc: "Multiplier for specialty finishes like high-gloss lacquer or custom stains", dataType: "number" },
  { name: "Preferred Lead Time", category: "company-profile", desc: "Standard lead time in weeks your shop needs for project scheduling", dataType: "number" },
  { name: "Waste Factor Override", category: "estimation", desc: "Custom material waste percentage specific to your shop's processes", dataType: "percentage" },
  { name: "Bonding Capacity", category: "company-profile", desc: "Maximum bonding capacity for bidding on public/government projects", dataType: "currency" },
];

export default function CustomParameters() {
  const { isLoading: authLoading, isAuthenticated, login } = useAuth();
  const { toast } = useToast();

  const [params, setParams] = useState<CustomParam[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingValue, setEditingValue] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [formData, setFormData] = useState({
    parameterName: "",
    description: "",
    category: "estimation",
    dataType: "text",
    options: "",
    defaultValue: "",
    unit: "",
  });

  const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");

  const loadParams = useCallback(async () => {
    try {
      const res = await fetch(`${baseUrl}/api/custom-parameters`, { credentials: "include" });
      const data = await res.json();
      setParams(data.data || []);
    } catch {
      toast({ title: "Error", description: "Could not load custom parameters.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [baseUrl, toast]);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) { setLoading(false); return; }
    loadParams();
  }, [authLoading, isAuthenticated, loadParams]);

  const handleSubmit = async () => {
    if (!formData.parameterName.trim() || formData.parameterName.trim().length < 2) {
      toast({ title: "Name required", description: "Parameter name must be at least 2 characters.", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const body: Record<string, any> = {
        parameterName: formData.parameterName,
        description: formData.description || undefined,
        category: formData.category,
        dataType: formData.dataType,
        defaultValue: formData.defaultValue || undefined,
        unit: formData.unit || undefined,
      };
      if (formData.dataType === "select" && formData.options) {
        body.options = formData.options.split(",").map(o => o.trim()).filter(Boolean);
      }

      const res = await fetch(`${baseUrl}/api/custom-parameters`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await res.json();
      if (res.ok && result.data) {
        setParams(prev => [result.data, ...prev]);
        setFormData({ parameterName: "", description: "", category: "estimation", dataType: "text", options: "", defaultValue: "", unit: "" });
        setShowForm(false);
        toast({ title: "Request Submitted!", description: "Your custom parameter request has been sent for review.", className: "bg-emerald-50 text-emerald-900 border-emerald-200" });
      } else {
        toast({ title: "Error", description: result.error || "Could not submit request.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Network error. Please try again.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`${baseUrl}/api/custom-parameters/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        setParams(prev => prev.filter(p => p.id !== id));
        toast({ title: "Deleted", description: "Custom parameter removed." });
      } else {
        const err = await res.json().catch(() => ({}));
        toast({ title: "Error", description: err.error || "Could not delete parameter.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Could not delete parameter.", variant: "destructive" });
    }
  };

  const handleSaveValue = async (id: number) => {
    try {
      const res = await fetch(`${baseUrl}/api/custom-parameters/${id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentValue: editValue }),
      });
      const result = await res.json();
      if (res.ok && result.data) {
        setParams(prev => prev.map(p => p.id === id ? result.data : p));
        setEditingValue(null);
        toast({ title: "Saved", description: "Parameter value updated." });
      } else {
        toast({ title: "Error", description: result.error || "Could not save value.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Could not save value.", variant: "destructive" });
    }
  };

  const useSuggestion = (suggestion: typeof SUGGESTION_EXAMPLES[0]) => {
    setFormData({
      parameterName: suggestion.name,
      description: suggestion.desc,
      category: suggestion.category,
      dataType: suggestion.dataType,
      options: "",
      defaultValue: "",
      unit: suggestion.dataType === "currency" ? "$" : suggestion.dataType === "percentage" ? "%" : "",
    });
    setShowForm(true);
    setShowSuggestions(false);
  };

  if (authLoading || (isAuthenticated && loading)) {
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
        <div className="container mx-auto px-4 py-16 text-center space-y-6">
          <SlidersHorizontal className="w-16 h-16 mx-auto text-primary/30" />
          <h1 className="text-3xl font-display font-bold text-primary">Custom Parameters</h1>
          <p className="text-muted-foreground max-w-md mx-auto">
            Sign in to request custom parameters tailored to your specific estimating needs.
          </p>
          <Button onClick={login} size="lg" variant="secondary" className="font-semibold">
            Log In to Get Started
          </Button>
        </div>
      </div>
    );
  }

  const requested = params.filter(p => p.status === "requested");
  const active = params.filter(p => p.status === "active" || p.status === "approved");
  const declined = params.filter(p => p.status === "rejected");

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-10 max-w-3xl space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Link href="/account">
                <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground hover:text-primary -ml-2">
                  <ArrowLeft className="w-3.5 h-3.5" /> Account
                </Button>
              </Link>
            </div>
            <h1 className="text-3xl font-display font-bold text-primary">Custom Parameters</h1>
            <p className="text-muted-foreground mt-1">
              Request parameters specific to your business that aren't in the standard setup.
            </p>
          </div>
        </div>

        <Card className="border-l-4 border-l-emerald-400 bg-emerald-50/50">
          <CardContent className="p-4 flex gap-3">
            <Info className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
            <div className="text-sm text-emerald-800">
              <p className="font-medium">How it works</p>
              <p className="mt-1 text-emerald-700">
                Request any parameter you need for your estimates. Once reviewed and approved by our team,
                it becomes part of your account and will be used in your future estimates. These are
                exclusive to your account — no other user will see them.
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button
            onClick={() => { setShowForm(true); setShowSuggestions(false); }}
            variant="secondary"
            className="gap-2 font-semibold"
          >
            <Plus className="w-4 h-4" /> Request New Parameter
          </Button>
          <Button
            onClick={() => { setShowSuggestions(!showSuggestions); setShowForm(false); }}
            variant="outline"
            className="gap-2"
          >
            <Lightbulb className="w-4 h-4" /> {showSuggestions ? "Hide" : "Show"} Suggestions
          </Button>
        </div>

        {showSuggestions && (
          <Card>
            <CardContent className="p-5">
              <h3 className="font-display font-bold text-primary text-sm mb-3 flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-secondary" /> Common Custom Parameters
              </h3>
              <p className="text-xs text-muted-foreground mb-4">
                Click any suggestion to pre-fill the request form. You can modify it before submitting.
              </p>
              <div className="grid sm:grid-cols-2 gap-3">
                {SUGGESTION_EXAMPLES.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => useSuggestion(s)}
                    className="text-left border rounded-lg p-3 hover:border-secondary/50 hover:bg-secondary/5 transition-all group"
                  >
                    <div className="font-medium text-primary text-sm group-hover:text-secondary transition-colors">
                      {s.name}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1 line-clamp-2">{s.desc}</div>
                    <div className="flex gap-2 mt-2">
                      <span className="text-[10px] bg-primary/5 text-primary px-1.5 py-0.5 rounded font-mono">
                        {CATEGORIES.find(c => c.value === s.category)?.label}
                      </span>
                      <span className="text-[10px] bg-secondary/10 text-secondary px-1.5 py-0.5 rounded font-mono">
                        {DATA_TYPES.find(d => d.value === s.dataType)?.label}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {showForm && (
          <Card className="shadow-lg border-secondary/20">
            <div className="h-1 bg-gradient-to-r from-secondary to-secondary/50" />
            <CardContent className="p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-primary">New Parameter Request</h3>
                <Button variant="ghost" size="sm" onClick={() => setShowForm(false)} className="text-muted-foreground">
                  <X className="w-4 h-4" />
                </Button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-primary block mb-1.5">Parameter Name *</label>
                  <input
                    type="text"
                    value={formData.parameterName}
                    onChange={e => setFormData(prev => ({ ...prev, parameterName: e.target.value }))}
                    placeholder="e.g., Travel Time Rate, Custom Finish Factor"
                    className="w-full border rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-secondary/30 focus:border-secondary"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-primary block mb-1.5">
                    Why do you need this? <span className="text-muted-foreground font-normal">(optional)</span>
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe how this parameter would improve your estimates..."
                    rows={3}
                    className="w-full border rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-secondary/30 focus:border-secondary resize-none"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-primary block mb-1.5">Category</label>
                    <select
                      value={formData.category}
                      onChange={e => setFormData(prev => ({ ...prev, category: e.target.value }))}
                      className="w-full border rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-secondary/30 focus:border-secondary"
                    >
                      {CATEGORIES.map(c => (
                        <option key={c.value} value={c.value}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-primary block mb-1.5">Data Type</label>
                    <select
                      value={formData.dataType}
                      onChange={e => setFormData(prev => ({ ...prev, dataType: e.target.value }))}
                      className="w-full border rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-secondary/30 focus:border-secondary"
                    >
                      {DATA_TYPES.map(d => (
                        <option key={d.value} value={d.value}>{d.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {formData.dataType === "select" && (
                  <div>
                    <label className="text-sm font-medium text-primary block mb-1.5">
                      Options <span className="text-muted-foreground font-normal">(comma-separated)</span>
                    </label>
                    <input
                      type="text"
                      value={formData.options}
                      onChange={e => setFormData(prev => ({ ...prev, options: e.target.value }))}
                      placeholder="Option A, Option B, Option C"
                      className="w-full border rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-secondary/30 focus:border-secondary"
                    />
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-primary block mb-1.5">
                      Default Value <span className="text-muted-foreground font-normal">(optional)</span>
                    </label>
                    <input
                      type="text"
                      value={formData.defaultValue}
                      onChange={e => setFormData(prev => ({ ...prev, defaultValue: e.target.value }))}
                      placeholder="Suggested default"
                      className="w-full border rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-secondary/30 focus:border-secondary"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-primary block mb-1.5">
                      Unit <span className="text-muted-foreground font-normal">(optional)</span>
                    </label>
                    <input
                      type="text"
                      value={formData.unit}
                      onChange={e => setFormData(prev => ({ ...prev, unit: e.target.value }))}
                      placeholder="e.g., %, $, hrs, weeks"
                      className="w-full border rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-secondary/30 focus:border-secondary"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  onClick={handleSubmit}
                  disabled={submitting || formData.parameterName.trim().length < 2}
                  variant="secondary"
                  className="gap-2 font-semibold"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Submit Request
                </Button>
                <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {active.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-display font-bold text-primary flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-500" /> Active Parameters
              <span className="text-xs font-mono text-muted-foreground font-normal">({active.length})</span>
            </h2>
            {active.map(p => (
              <ParamCard
                key={p.id}
                param={p}
                expanded={expandedId === p.id}
                onToggle={() => setExpandedId(expandedId === p.id ? null : p.id)}
                editingValue={editingValue === p.id}
                editValue={editValue}
                onStartEdit={() => { setEditingValue(p.id); setEditValue(p.currentValue || p.defaultValue || ""); }}
                onCancelEdit={() => setEditingValue(null)}
                onEditValueChange={setEditValue}
                onSaveValue={() => handleSaveValue(p.id)}
                onDelete={() => handleDelete(p.id)}
              />
            ))}
          </div>
        )}

        {requested.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-display font-bold text-primary flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" /> Pending Requests
              <span className="text-xs font-mono text-muted-foreground font-normal">({requested.length})</span>
            </h2>
            {requested.map(p => (
              <ParamCard
                key={p.id}
                param={p}
                expanded={expandedId === p.id}
                onToggle={() => setExpandedId(expandedId === p.id ? null : p.id)}
                editingValue={false}
                editValue=""
                onStartEdit={() => {}}
                onCancelEdit={() => {}}
                onEditValueChange={() => {}}
                onSaveValue={() => {}}
                onDelete={() => handleDelete(p.id)}
              />
            ))}
          </div>
        )}

        {declined.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-display font-bold text-primary flex items-center gap-2">
              <XCircle className="w-4 h-4 text-red-400" /> Declined
              <span className="text-xs font-mono text-muted-foreground font-normal">({declined.length})</span>
            </h2>
            {declined.map(p => (
              <ParamCard
                key={p.id}
                param={p}
                expanded={expandedId === p.id}
                onToggle={() => setExpandedId(expandedId === p.id ? null : p.id)}
                editingValue={false}
                editValue=""
                onStartEdit={() => {}}
                onCancelEdit={() => {}}
                onEditValueChange={() => {}}
                onSaveValue={() => {}}
                onDelete={() => handleDelete(p.id)}
              />
            ))}
          </div>
        )}

        {params.length === 0 && !showForm && !loading && (
          <Card className="border-dashed">
            <CardContent className="p-10 text-center space-y-4">
              <SlidersHorizontal className="w-12 h-12 mx-auto text-muted-foreground/30" />
              <div>
                <h3 className="font-display font-bold text-primary">No Custom Parameters Yet</h3>
                <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
                  If you feel something is missing from the standard profile setup or estimation process,
                  request a custom parameter here. It will be added exclusively to your account.
                </p>
              </div>
              <Button onClick={() => setShowForm(true)} variant="secondary" className="gap-2 font-semibold">
                <Plus className="w-4 h-4" /> Request Your First Parameter
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="text-center">
          <p className="text-[11px] text-muted-foreground font-mono">
            Custom parameters are private to your account and never shared with other users.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}

function ParamCard({
  param, expanded, onToggle, editingValue, editValue, onStartEdit,
  onCancelEdit, onEditValueChange, onSaveValue, onDelete,
}: {
  param: CustomParam;
  expanded: boolean;
  onToggle: () => void;
  editingValue: boolean;
  editValue: string;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onEditValueChange: (v: string) => void;
  onSaveValue: () => void;
  onDelete: () => void;
}) {
  const statusCfg = STATUS_CONFIG[param.status] || STATUS_CONFIG.requested;
  const StatusIcon = statusCfg.icon;
  const canEditValue = param.status === "active" || param.status === "approved";
  const canDelete = param.status === "requested" || param.status === "rejected";

  return (
    <Card className="overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full text-left p-4 hover:bg-muted/30 transition-colors flex items-center gap-3"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-primary">{param.parameterName}</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono inline-flex items-center gap-1 ${statusCfg.bg} ${statusCfg.color}`}>
              <StatusIcon className="w-3 h-3" /> {statusCfg.label}
            </span>
          </div>
          <div className="flex gap-2 mt-1 flex-wrap">
            <span className="text-[10px] bg-primary/5 text-primary/70 px-1.5 py-0.5 rounded font-mono">
              {CATEGORIES.find(c => c.value === param.category)?.label || param.category}
            </span>
            <span className="text-[10px] bg-secondary/10 text-secondary/80 px-1.5 py-0.5 rounded font-mono">
              {DATA_TYPES.find(d => d.value === param.dataType)?.label || param.dataType}
            </span>
            {param.unit && (
              <span className="text-[10px] text-muted-foreground font-mono">Unit: {param.unit}</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {canEditValue && param.currentValue && (
            <span className="text-sm font-mono font-semibold text-primary">
              {param.currentValue}{param.unit ? ` ${param.unit}` : ""}
            </span>
          )}
          {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t">
          {param.description && (
            <p className="text-sm text-muted-foreground pt-3">{param.description}</p>
          )}

          {param.adminNotes && (
            <div className="text-sm bg-emerald-50 rounded-lg p-3 text-emerald-800">
              <span className="font-medium">Admin Note:</span> {param.adminNotes}
            </div>
          )}

          <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
            {param.defaultValue && <span>Default: <span className="font-mono">{param.defaultValue}</span></span>}
            {param.options && param.options.length > 0 && (
              <span>Options: <span className="font-mono">{param.options.join(", ")}</span></span>
            )}
            <span>Requested: {new Date(param.createdAt).toLocaleDateString()}</span>
          </div>

          {canEditValue && (
            <div className="pt-2">
              {editingValue ? (
                <div className="flex gap-2 items-center">
                  {param.dataType === "boolean" ? (
                    <select
                      value={editValue}
                      onChange={e => onEditValueChange(e.target.value)}
                      className="flex-1 border rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-secondary/30"
                    >
                      <option value="">Select...</option>
                      <option value="yes">Yes</option>
                      <option value="no">No</option>
                    </select>
                  ) : param.dataType === "select" && param.options ? (
                    <select
                      value={editValue}
                      onChange={e => onEditValueChange(e.target.value)}
                      className="flex-1 border rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-secondary/30"
                    >
                      <option value="">Select...</option>
                      {param.options.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : (
                    <input
                      type={param.dataType === "number" || param.dataType === "percentage" || param.dataType === "currency" ? "number" : "text"}
                      value={editValue}
                      onChange={e => onEditValueChange(e.target.value)}
                      placeholder={`Enter value${param.unit ? ` (${param.unit})` : ""}`}
                      className="flex-1 border rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-secondary/30"
                    />
                  )}
                  <Button onClick={onSaveValue} size="sm" variant="secondary" className="gap-1">
                    <Save className="w-3.5 h-3.5" /> Save
                  </Button>
                  <Button onClick={onCancelEdit} size="sm" variant="ghost">
                    <X className="w-3.5 h-3.5" />
                  </Button>
                </div>
              ) : (
                <Button onClick={onStartEdit} size="sm" variant="outline" className="gap-1.5 text-xs">
                  <Edit3 className="w-3 h-3" /> {param.currentValue ? "Edit Value" : "Set Value"}
                </Button>
              )}
            </div>
          )}

          {canDelete && (
            <div className="pt-1">
              <Button onClick={onDelete} size="sm" variant="ghost" className="gap-1.5 text-xs text-red-500 hover:text-red-700 hover:bg-red-50">
                <Trash2 className="w-3 h-3" /> Remove Request
              </Button>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
