import { useState } from "react";
import { Button, Card, CardContent } from "@/components/ui";
import { FolderOpen, ArrowLeft, ArrowRight, Plus, Trash2, CheckCircle, AlertCircle, Trophy } from "lucide-react";

interface PastProject {
  name: string;
  value: number;
  year: number;
  type: string;
  description?: string;
}

interface StepHistoryProps {
  data: Record<string, any>;
  onChange: (data: Record<string, any>) => void;
  onFinish: () => void;
  onBack: () => void;
  saving: boolean;
}

const projectTypeOptions = [
  "K-12 Education", "Higher Education", "Healthcare", "Hospitality",
  "Corporate Office", "Retail", "Restaurant", "Residential",
  "Government", "Mixed-Use", "Religious", "Other",
];

const currentYear = new Date().getFullYear();

export function StepHistory({ data, onChange, onFinish, onBack, saving }: StepHistoryProps) {
  const projects: PastProject[] = data.pastProjects || [];
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [draft, setDraft] = useState<PastProject>({ name: "", value: 0, year: currentYear, type: "" });

  const addProject = () => {
    if (!draft.name || !draft.type) return;
    const next = [...projects, draft];
    onChange({ ...data, pastProjects: next });
    setDraft({ name: "", value: 0, year: currentYear, type: "" });
    setEditingIdx(null);
  };

  const removeProject = (idx: number) => {
    const next = projects.filter((_, i) => i !== idx);
    onChange({ ...data, pastProjects: next });
  };

  const hasEnough = projects.length >= 5;
  const isNewbie = (data.yearsInBusiness || 0) < 5 || projects.length === 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-display font-bold text-primary flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
            <FolderOpen className="w-5 h-5 text-amber-600" />
          </div>
          Past Project History
        </h2>
        <p className="text-muted-foreground mt-2">
          Add at least 5 past projects to help our AI understand your typical scope, pricing patterns, and complexity.
          This is what makes your estimates uniquely accurate.
        </p>
      </div>

      {!hasEnough && (
        <Card className="border-l-4 border-l-amber-500 bg-amber-50/50">
          <CardContent className="p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
            <div>
              <div className="font-semibold text-sm text-primary">
                {projects.length === 0
                  ? "No projects added yet"
                  : `${projects.length} of 5 minimum projects added`}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                {isNewbie
                  ? "New to estimating? No worries — add what you can and we'll supplement with industry benchmarks."
                  : "Add your completed projects so we can calibrate to your actual pricing history."}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {hasEnough && (
        <Card className="border-l-4 border-l-emerald-500 bg-emerald-50/50">
          <CardContent className="p-4 flex items-start gap-3">
            <Trophy className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
            <div>
              <div className="font-semibold text-sm text-primary">
                {projects.length} projects added — looking great!
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                More data means better calibration. Feel free to add more or finish setup.
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {projects.length > 0 && (
        <div className="space-y-2">
          {projects.map((p, i) => (
            <div key={i} className="flex items-center gap-3 p-3 bg-white border border-border rounded-lg group">
              <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-primary truncate">{p.name}</div>
                <div className="text-[11px] text-muted-foreground">
                  {p.type} · {p.year} · ${p.value.toLocaleString()}
                </div>
              </div>
              <button
                onClick={() => removeProject(i)}
                className="opacity-0 group-hover:opacity-100 transition-opacity text-red-400 hover:text-red-600"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <Card className="border-dashed border-2 border-border/60">
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium text-primary">
            <Plus className="w-4 h-4 text-secondary" />
            Add a Past Project
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">Project Name</label>
              <input
                type="text"
                value={draft.name}
                onChange={e => setDraft({ ...draft, name: e.target.value })}
                placeholder="e.g. Marriott Downtown Lobby Renovation"
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">Project Type</label>
              <select
                value={draft.type}
                onChange={e => setDraft({ ...draft, type: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
              >
                <option value="">Select type...</option>
                {projectTypeOptions.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">Contract Value ($)</label>
              <input
                type="number"
                min="0"
                value={draft.value || ""}
                onChange={e => setDraft({ ...draft, value: parseInt(e.target.value) || 0 })}
                placeholder="e.g. 250000"
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">Year Completed</label>
              <input
                type="number"
                min="2000"
                max={currentYear}
                value={draft.year}
                onChange={e => setDraft({ ...draft, year: parseInt(e.target.value) || currentYear })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-xs font-medium text-muted-foreground block mb-1">Brief Description (Optional)</label>
              <input
                type="text"
                value={draft.description || ""}
                onChange={e => setDraft({ ...draft, description: e.target.value })}
                placeholder="e.g. Full millwork package including reception desk, wall panels, and custom doors"
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
              />
            </div>
          </div>

          <Button
            onClick={addProject}
            disabled={!draft.name || !draft.type}
            variant="outline"
            size="sm"
            className="gap-1.5"
          >
            <Plus className="w-3 h-3" /> Add Project
          </Button>
        </CardContent>
      </Card>

      <div className="flex justify-between pt-4">
        <Button onClick={onBack} variant="outline" className="gap-2">
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>
        <Button
          onClick={onFinish}
          disabled={saving}
          variant="secondary"
          className="gap-2 font-semibold"
        >
          {saving ? (
            <>Saving...</>
          ) : hasEnough ? (
            <>Complete Setup <CheckCircle className="w-4 h-4" /></>
          ) : (
            <>Skip for Now & Finish <ArrowRight className="w-4 h-4" /></>
          )}
        </Button>
      </div>
    </div>
  );
}
