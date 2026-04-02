import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button, Card, CardContent } from "@/components/ui";
import {
  Plus, Loader2, Trash2, Star, StarOff, Pencil, X,
  ArrowLeft, Save, Upload, Database, FileSpreadsheet,
  Search, ChevronDown, ChevronUp, AlertCircle,
} from "lucide-react";
import { Link } from "wouter";

interface PricingItem {
  id: string;
  category: string;
  item: string;
  unit: string;
  unitCost: number;
  laborHours: number | null;
  materialCost: number | null;
  notes: string | null;
}

interface PricingDB {
  id: number;
  name: string;
  description: string | null;
  items?: PricingItem[];
  itemCount: number;
  sourceFileName: string | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function PricingDatabases() {
  const { isAuthenticated, login } = useAuth();
  const [databases, setDatabases] = useState<PricingDB[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"list" | "upload" | "create" | "edit" | "view">("list");
  const [saving, setSaving] = useState(false);
  const [editingDb, setEditingDb] = useState<PricingDB | null>(null);
  const [viewingDb, setViewingDb] = useState<PricingDB | null>(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formIsDefault, setFormIsDefault] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState("");

  const [manualItems, setManualItems] = useState<PricingItem[]>([]);
  const [newItem, setNewItem] = useState<Partial<PricingItem>>({
    category: "", item: "", unit: "EA", unitCost: 0,
  });

  const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");

  const fetchDatabases = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${baseUrl}/api/pricing-db`, { credentials: "include" });
      const data = await res.json();
      setDatabases(data.data || []);
    } catch { /* empty */ }
    setLoading(false);
  };

  const fetchFullDb = async (id: number) => {
    setViewLoading(true);
    try {
      const res = await fetch(`${baseUrl}/api/pricing-db/${id}`, { credentials: "include" });
      const data = await res.json();
      setViewingDb(data.data);
      setExpandedCategories(new Set());
    } catch { /* empty */ }
    setViewLoading(false);
  };

  useEffect(() => {
    if (isAuthenticated) fetchDatabases();
  }, [isAuthenticated]);

  const resetForm = () => {
    setFormName("");
    setFormDescription("");
    setFormIsDefault(false);
    setUploadFile(null);
    setUploadError("");
    setManualItems([]);
    setNewItem({ category: "", item: "", unit: "EA", unitCost: 0 });
  };

  const toBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleUpload = async () => {
    if (!formName.trim() || !uploadFile) return;
    setSaving(true);
    setUploadError("");

    try {
      const fileContent = await toBase64(uploadFile);

      const res = await fetch(`${baseUrl}/api/pricing-db/upload`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formName.trim(),
          description: formDescription.trim() || null,
          fileName: uploadFile.name,
          fileContent,
          isDefault: formIsDefault,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || "Upload failed");
        setSaving(false);
        return;
      }

      setMode("list");
      resetForm();
      await fetchDatabases();
    } catch {
      setUploadError("Upload failed. Please try again.");
    }
    setSaving(false);
  };

  const handleCreateManual = async () => {
    if (!formName.trim() || manualItems.length === 0) return;
    setSaving(true);

    try {
      const res = await fetch(`${baseUrl}/api/pricing-db`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formName.trim(),
          description: formDescription.trim() || null,
          items: manualItems,
          isDefault: formIsDefault,
        }),
      });

      if (res.ok) {
        setMode("list");
        resetForm();
        await fetchDatabases();
      }
    } catch { /* empty */ }
    setSaving(false);
  };

  const handleDelete = async (id: number) => {
    await fetch(`${baseUrl}/api/pricing-db/${id}`, { method: "DELETE", credentials: "include" });
    if (viewingDb?.id === id) {
      setViewingDb(null);
      setMode("list");
    }
    await fetchDatabases();
  };

  const handleSetDefault = async (id: number) => {
    await fetch(`${baseUrl}/api/pricing-db/${id}`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true }),
    });
    await fetchDatabases();
  };

  const addManualItem = () => {
    if (!newItem.item || !newItem.unitCost) return;
    setManualItems(prev => [
      ...prev,
      {
        id: crypto.randomUUID(),
        category: newItem.category || "General",
        item: newItem.item!,
        unit: newItem.unit || "EA",
        unitCost: newItem.unitCost!,
        laborHours: null,
        materialCost: null,
        notes: null,
      },
    ]);
    setNewItem({ category: newItem.category, item: "", unit: "EA", unitCost: 0 });
  };

  const removeManualItem = (id: string) => {
    setManualItems(prev => prev.filter(i => i.id !== id));
  };

  const toggleCategory = (cat: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-cream">
        <Header />
        <div className="container mx-auto px-4 py-16 text-center space-y-6">
          <Database className="w-16 h-16 mx-auto text-primary/30" />
          <h1 className="text-3xl font-display font-bold text-primary">Sign In Required</h1>
          <p className="text-muted-foreground">Log in to manage your pricing databases.</p>
          <Button onClick={login} size="lg" variant="secondary">Log In</Button>
        </div>
      </div>
    );
  }

  const renderViewDb = () => {
    if (!viewingDb || !viewingDb.items) return null;

    const items = viewingDb.items.filter(i =>
      !searchTerm || i.item.toLowerCase().includes(searchTerm.toLowerCase()) ||
      i.category.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const categories = [...new Set(items.map(i => i.category))].sort();

    return (
      <Card className="mt-6">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display font-bold text-primary text-lg">{viewingDb.name}</h2>
              <p className="text-xs text-muted-foreground">
                {viewingDb.itemCount} items
                {viewingDb.sourceFileName && ` · Uploaded from ${viewingDb.sourceFileName}`}
              </p>
            </div>
            <button onClick={() => { setViewingDb(null); setMode("list"); }} className="p-1.5 rounded-lg hover:bg-muted">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search items..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border bg-white text-sm focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none"
            />
          </div>

          <div className="space-y-2">
            {categories.map(cat => {
              const catItems = items.filter(i => i.category === cat);
              const isExpanded = expandedCategories.has(cat);

              return (
                <div key={cat} className="border rounded-xl overflow-hidden">
                  <button
                    onClick={() => toggleCategory(cat)}
                    className="w-full flex items-center justify-between p-3 bg-muted/30 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-primary">{cat}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                        {catItems.length} items
                      </span>
                    </div>
                    {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                  </button>

                  {isExpanded && (
                    <div className="divide-y">
                      <div className="grid grid-cols-12 gap-2 px-3 py-2 bg-muted/20 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                        <div className="col-span-5">Item</div>
                        <div className="col-span-2">Unit</div>
                        <div className="col-span-2 text-right">Unit Cost</div>
                        <div className="col-span-1 text-right">Labor Hrs</div>
                        <div className="col-span-2 text-right">Material</div>
                      </div>
                      {catItems.map(item => (
                        <div key={item.id} className="grid grid-cols-12 gap-2 px-3 py-2.5 hover:bg-muted/10 text-sm">
                          <div className="col-span-5 font-medium text-primary truncate">{item.item}</div>
                          <div className="col-span-2 text-muted-foreground">{item.unit}</div>
                          <div className="col-span-2 text-right font-mono font-semibold text-primary">${item.unitCost.toFixed(2)}</div>
                          <div className="col-span-1 text-right text-muted-foreground">{item.laborHours ?? "—"}</div>
                          <div className="col-span-2 text-right text-muted-foreground">{item.materialCost != null ? `$${item.materialCost.toFixed(2)}` : "—"}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    );
  };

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
            <h1 className="text-2xl font-display font-bold text-primary">Pricing Databases</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Upload your pricing data or enter it manually — used during bid creation when "My Pricing DB" is selected</p>
          </div>
          {mode === "list" && (
            <div className="flex items-center gap-2">
              <Button onClick={() => { resetForm(); setMode("upload"); }} size="sm" variant="outline" className="gap-1.5">
                <Upload className="w-4 h-4" /> Upload CSV
              </Button>
              <Button onClick={() => { resetForm(); setMode("create"); }} size="sm" className="gap-1.5">
                <Plus className="w-4 h-4" /> Add Manually
              </Button>
            </div>
          )}
        </div>

        {mode === "upload" && (
          <Card className="mt-6 border-secondary/30">
            <CardContent className="p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-primary text-lg">Upload Pricing File</h2>
                <button onClick={() => { setMode("list"); resetForm(); }} className="p-1.5 rounded-lg hover:bg-muted">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Database Name</label>
                  <input
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    placeholder="e.g., Q1 2026 Material Rates"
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
                  CSV File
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
                      <FileSpreadsheet className="w-10 h-10 mx-auto text-secondary" />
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
                        Drag & drop a CSV file here, or{" "}
                        <label className="text-secondary underline cursor-pointer">
                          browse
                          <input
                            type="file"
                            accept=".csv,.txt"
                            className="hidden"
                            onChange={e => setUploadFile(e.target.files?.[0] || null)}
                          />
                        </label>
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        CSV columns: category, item/name, unit, cost/price (required), labor hours, material cost, notes
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {uploadError && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200">
                  <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                  <p className="text-xs text-red-700">{uploadError}</p>
                </div>
              )}

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setFormIsDefault(!formIsDefault)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    formIsDefault ? "bg-secondary/10 border-secondary/30 text-secondary" : "bg-white border-border text-muted-foreground"
                  }`}
                >
                  {formIsDefault ? <Star className="w-3 h-3" /> : <StarOff className="w-3 h-3" />}
                  {formIsDefault ? "Default Database" : "Set as Default"}
                </button>
              </div>

              <div className="flex items-center gap-3 justify-end">
                <Button variant="outline" onClick={() => { setMode("list"); resetForm(); }}>Cancel</Button>
                <Button onClick={handleUpload} disabled={!formName.trim() || !uploadFile || saving} className="gap-1.5">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  Upload & Parse
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {mode === "create" && (
          <Card className="mt-6 border-secondary/30">
            <CardContent className="p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-primary text-lg">Create Pricing Database</h2>
                <button onClick={() => { setMode("list"); resetForm(); }} className="p-1.5 rounded-lg hover:bg-muted">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Database Name</label>
                  <input
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    placeholder="e.g., Custom Millwork Rates"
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
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 block">
                  Add Items ({manualItems.length} added)
                </label>

                <div className="grid grid-cols-12 gap-2 mb-2">
                  <input
                    value={newItem.category || ""}
                    onChange={e => setNewItem(p => ({ ...p, category: e.target.value }))}
                    placeholder="Category"
                    className="col-span-3 px-2 py-2 rounded-lg border bg-white text-xs focus:ring-1 focus:ring-secondary/30 outline-none"
                  />
                  <input
                    value={newItem.item || ""}
                    onChange={e => setNewItem(p => ({ ...p, item: e.target.value }))}
                    placeholder="Item name"
                    className="col-span-4 px-2 py-2 rounded-lg border bg-white text-xs focus:ring-1 focus:ring-secondary/30 outline-none"
                  />
                  <input
                    value={newItem.unit || "EA"}
                    onChange={e => setNewItem(p => ({ ...p, unit: e.target.value }))}
                    placeholder="Unit"
                    className="col-span-1 px-2 py-2 rounded-lg border bg-white text-xs focus:ring-1 focus:ring-secondary/30 outline-none"
                  />
                  <input
                    type="number"
                    value={newItem.unitCost || ""}
                    onChange={e => setNewItem(p => ({ ...p, unitCost: parseFloat(e.target.value) || 0 }))}
                    placeholder="Cost"
                    className="col-span-2 px-2 py-2 rounded-lg border bg-white text-xs focus:ring-1 focus:ring-secondary/30 outline-none"
                  />
                  <Button size="sm" onClick={addManualItem} disabled={!newItem.item || !newItem.unitCost} className="col-span-2 text-xs">
                    <Plus className="w-3 h-3 mr-1" /> Add
                  </Button>
                </div>

                {manualItems.length > 0 && (
                  <div className="border rounded-xl overflow-hidden max-h-64 overflow-y-auto">
                    <div className="grid grid-cols-12 gap-2 px-3 py-2 bg-muted/30 text-[10px] font-bold text-muted-foreground uppercase tracking-wider sticky top-0">
                      <div className="col-span-3">Category</div>
                      <div className="col-span-4">Item</div>
                      <div className="col-span-2">Unit</div>
                      <div className="col-span-2 text-right">Cost</div>
                      <div className="col-span-1"></div>
                    </div>
                    {manualItems.map(item => (
                      <div key={item.id} className="grid grid-cols-12 gap-2 px-3 py-2 border-t text-xs items-center">
                        <div className="col-span-3 text-muted-foreground truncate">{item.category}</div>
                        <div className="col-span-4 font-medium text-primary truncate">{item.item}</div>
                        <div className="col-span-2 text-muted-foreground">{item.unit}</div>
                        <div className="col-span-2 text-right font-mono">${item.unitCost.toFixed(2)}</div>
                        <div className="col-span-1 text-right">
                          <button onClick={() => removeManualItem(item.id)} className="p-1 text-red-400 hover:text-red-600">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setFormIsDefault(!formIsDefault)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    formIsDefault ? "bg-secondary/10 border-secondary/30 text-secondary" : "bg-white border-border text-muted-foreground"
                  }`}
                >
                  {formIsDefault ? <Star className="w-3 h-3" /> : <StarOff className="w-3 h-3" />}
                  {formIsDefault ? "Default Database" : "Set as Default"}
                </button>
              </div>

              <div className="flex items-center gap-3 justify-end">
                <Button variant="outline" onClick={() => { setMode("list"); resetForm(); }}>Cancel</Button>
                <Button onClick={handleCreateManual} disabled={!formName.trim() || manualItems.length === 0 || saving} className="gap-1.5">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Create Database
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {mode === "view" && viewLoading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        )}

        {mode === "view" && viewingDb && renderViewDb()}

        {(mode === "list" || mode === "view") && (
          <>
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : databases.length === 0 && mode === "list" ? (
              <div className="text-center py-16 space-y-4">
                <Database className="w-12 h-12 mx-auto text-muted-foreground/30" />
                <h2 className="text-lg font-display font-bold text-primary">No Pricing Databases Yet</h2>
                <p className="text-sm text-muted-foreground max-w-lg mx-auto">
                  Upload your own pricing data (CSV) or add items manually. When you select "My Pricing DB" in your estimation flow, these rates will be used instead of the built-in database.
                </p>
                <p className="text-xs text-muted-foreground italic">
                  If no custom database is uploaded, the built-in pricing database will be used automatically.
                </p>
                <div className="flex items-center justify-center gap-3 mt-2">
                  <Button onClick={() => { resetForm(); setMode("upload"); }} variant="outline" className="gap-1.5">
                    <Upload className="w-4 h-4" /> Upload CSV
                  </Button>
                  <Button onClick={() => { resetForm(); setMode("create"); }} className="gap-1.5">
                    <Plus className="w-4 h-4" /> Add Manually
                  </Button>
                </div>
              </div>
            ) : mode === "list" && (
              <div className="grid gap-4 mt-6">
                {databases.map(pdb => (
                  <Card key={pdb.id} className={`group hover:shadow-md transition-shadow ${pdb.isDefault ? "ring-2 ring-secondary/30" : ""}`}>
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <Database className="w-4 h-4 text-secondary" />
                            <h3 className="font-display font-bold text-primary">{pdb.name}</h3>
                            {pdb.isDefault && (
                              <span className="px-2 py-0.5 rounded-full bg-secondary/10 text-secondary text-[10px] font-bold uppercase tracking-wider">
                                Default
                              </span>
                            )}
                          </div>
                          {pdb.description && <p className="text-xs text-muted-foreground mt-1 ml-6">{pdb.description}</p>}
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {!pdb.isDefault && (
                            <button onClick={() => handleSetDefault(pdb.id)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-secondary" title="Set as default">
                              <Star className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => { fetchFullDb(pdb.id); setMode("view"); }}
                            className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary" title="View items"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => handleDelete(pdb.id)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-red-500" title="Delete">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground ml-6">
                        <span className="font-semibold text-primary">{pdb.itemCount} items</span>
                        {pdb.sourceFileName && (
                          <>
                            <span>&middot;</span>
                            <span className="flex items-center gap-1">
                              <FileSpreadsheet className="w-3 h-3" /> {pdb.sourceFileName}
                            </span>
                          </>
                        )}
                        <span>&middot;</span>
                        <span>Updated {new Date(pdb.updatedAt).toLocaleDateString()}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
