import { useState, useCallback, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { TrainingUpload } from "@/components/TrainingUpload";
import {
  Upload, FileText, Cpu, Download, ChevronRight,
  ChevronLeft, CheckCircle2, AlertCircle, Loader2,
  BarChart3, X, Building2, User,
  AlertTriangle, FileDown,
  Search, HelpCircle, FileSpreadsheet, Palette,
  CalendarDays, MapPin, Ruler, Hash, Zap, Link2
} from "lucide-react";

interface ScopeItem {
  id: string;
  item_name: string;
  category: string;
  location_room: string;
  location_level: string;
  description: string;
  material: string;
  finish: string;
  awi_grade: string;
  quantity: number;
  unit: string;
  sheet_ref_plan: string;
  sheet_ref_elevation: string;
  inclusion_status: "included" | "excluded" | "by_others" | "needs_clarification";
  notes: string;
  special_conditions: string;
}

interface ScopeConflict {
  type: string;
  description: string;
  severity: "Critical" | "Warning" | "Info";
  sheet_ref: string;
  item_refs: string[];
}

interface ClarificationItem {
  id: string;
  question: string;
  context: string;
  sheet_ref: string;
  item_ref: string;
  priority: "High" | "Medium" | "Low";
}

interface SheetInfo {
  sheet_number: string;
  sheet_title: string;
  has_millwork: boolean;
  drawing_type: string;
}

interface ScopeMeta {
  project_name: string;
  architect: string;
  date: string;
  revision: string;
  total_items: number;
  included_count: number;
  excluded_count: number;
  clarification_count: number;
  sheets: SheetInfo[];
  conflicts: ScopeConflict[];
  clarifications: ClarificationItem[];
}

interface ProjectInfo {
  project_name: string;
  client_name: string;
  awi_grade: string;
  project_type: string;
  building_type: string;
  scope_inclusions: string[];
  scope_exclusions: string;
  architect_name: string;
  general_contractor: string;
  bid_date: string;
  project_address: string;
  square_footage: string;
  num_floors: string;
  drawing_scale: string;
  notes: string;
  linked_project_id: number | null;
  user_prompt: string;
}

interface ExistingProject {
  id: number;
  projectName: string;
  clientCompany: string;
  clientEmail: string;
  status: string;
  refNum: string;
  uploadedFiles?: { name: string; type: string; size?: number }[];
  projectInfoData?: Record<string, any>;
}

interface WizardState {
  step: 1 | 2 | 3 | 4;
  projectInfo: ProjectInfo;
  files: File[];
  linkedFiles: { name: string; type: string; size?: number }[];
  jobId: string;
  items: ScopeItem[];
  meta: ScopeMeta;
  progress: number;
  currentStep: string;
  error: string;
}

const emptyMeta: ScopeMeta = {
  project_name: "", architect: "", date: "", revision: "",
  total_items: 0, included_count: 0, excluded_count: 0, clarification_count: 0,
  sheets: [], conflicts: [], clarifications: [],
};

const INITIAL_PROJECT_INFO: ProjectInfo = {
  project_name: "", client_name: "", awi_grade: "Premium",
  project_type: "", building_type: "", scope_inclusions: [],
  scope_exclusions: "", architect_name: "", general_contractor: "",
  bid_date: "", project_address: "", square_footage: "", num_floors: "",
  drawing_scale: "", notes: "", linked_project_id: null, user_prompt: "",
};

const INITIAL: WizardState = {
  step: 1,
  projectInfo: { ...INITIAL_PROJECT_INFO },
  files: [], linkedFiles: [], jobId: "", items: [], meta: emptyMeta,
  progress: 0, currentStep: "", error: "",
};

const AWI_GRADES = ["None", "Custom", "Premium", "Economy"];
const PROJECT_TYPES = ["New Construction", "Renovation", "Tenant Improvement", "Addition", "Remodel"];
const BUILDING_TYPES = [
  "Commercial Office", "Healthcare", "Hospitality", "Education",
  "Residential", "Retail", "Restaurant", "Mixed-Use", "Government", "Religious", "Other"
];
const SCOPE_OPTIONS = [
  "Casework", "Countertops", "Trim / Moulding", "Doors & Frames",
  "Wall Paneling", "Shelving", "Reception Desk", "Custom Millwork",
  "Hardware", "Specialty Items"
];

const CATEGORY_COLORS: Record<string, { hex: string; label: string }> = {
  "Base Cabinets": { hex: "#2563EB", label: "Blue" },
  "Upper Cabinets": { hex: "#60A5FA", label: "Light Blue" },
  "Tall / Pantry Cabinets": { hex: "#1E3A5F", label: "Navy" },
  "Vanity Cabinets": { hex: "#7C3AED", label: "Purple" },
  "Countertops": { hex: "#EA580C", label: "Orange" },
  "Millwork Trim / Moulding": { hex: "#CA8A04", label: "Yellow" },
  "Paneling / Wainscoting": { hex: "#16A34A", label: "Green" },
  "Reception / Custom Casework": { hex: "#DC2626", label: "Red" },
  "Shelving / Bookcases": { hex: "#0D9488", label: "Teal" },
  "Doors / Frames": { hex: "#78350F", label: "Brown" },
  "Specialty Millwork": { hex: "#EC4899", label: "Pink" },
  "Hardware": { hex: "#6B7280", label: "Gray" },
};

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; border: string; icon: typeof CheckCircle2 }> = {
  included: { label: "In Scope", color: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-200", icon: CheckCircle2 },
  excluded: { label: "Excluded / NIC", color: "text-red-700", bg: "bg-red-50", border: "border-red-200", icon: X },
  by_others: { label: "By Others", color: "text-orange-700", bg: "bg-orange-50", border: "border-orange-200", icon: AlertTriangle },
  needs_clarification: { label: "Needs Clarification", color: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200", icon: HelpCircle },
};

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
const inputCls = "w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9A84C] focus:border-transparent bg-white";

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-xs font-semibold text-[#0a200a] uppercase tracking-widest mb-1.5">
      {children}{required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
  );
}

function SectionDivider({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-3 pt-4">
      <div className="h-px flex-1 bg-gray-200" />
      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">{title}</span>
      <div className="h-px flex-1 bg-gray-200" />
    </div>
  );
}

function StepIndicator({ step, current }: { step: number; current: number }) {
  const done = current > step;
  const active = current === step;
  const labels = ["Project Info", "Upload Drawings", "AI Analysis", "Scope Results"];
  const icons = [User, Upload, Cpu, BarChart3];
  const Icon = icons[step - 1];
  return (
    <div className="flex flex-col items-center gap-1">
      <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all
        ${done ? "bg-[#C9A84C] border-[#C9A84C] text-white" :
          active ? "bg-[#0a200a] border-[#C9A84C] text-white" :
          "bg-white border-gray-300 text-gray-400"}`}>
        {done ? <CheckCircle2 size={18} /> : <Icon size={18} />}
      </div>
      <span className={`text-xs font-medium hidden sm:block ${active ? "text-[#0a200a]" : done ? "text-[#C9A84C]" : "text-gray-400"}`}>
        {labels[step - 1]}
      </span>
    </div>
  );
}

function StepBar({ current }: { current: number }) {
  return (
    <div className="flex items-center justify-center gap-0 mb-8 px-4">
      {[1, 2, 3, 4].map((s, i) => (
        <div key={s} className="flex items-center">
          <StepIndicator step={s} current={current} />
          {i < 3 && <div className={`w-12 sm:w-20 h-0.5 mx-1 transition-all ${current > s ? "bg-[#C9A84C]" : "bg-gray-200"}`} />}
        </div>
      ))}
    </div>
  );
}

function Step1Info({ state, setState }: { state: WizardState; setState: React.Dispatch<React.SetStateAction<WizardState>> }) {
  const { projectInfo } = state;
  const [projects, setProjects] = useState<ExistingProject[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [showOptional, setShowOptional] = useState(false);

  useEffect(() => {
    setLoadingProjects(true);
    fetch(`${BASE_URL}/api/projects`, { credentials: "include" })
      .then(r => r.ok ? r.json() : { data: [] })
      .then(d => setProjects(d.data || []))
      .catch(() => {})
      .finally(() => setLoadingProjects(false));
  }, []);

  const set = (field: keyof ProjectInfo) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setState(s => ({ ...s, projectInfo: { ...s.projectInfo, [field]: e.target.value } }));

  const toggleScope = (scope: string) => {
    setState(s => {
      const current = s.projectInfo.scope_inclusions || [];
      const next = current.includes(scope) ? current.filter(x => x !== scope) : [...current, scope];
      return { ...s, projectInfo: { ...s.projectInfo, scope_inclusions: next } };
    });
  };

  const handleProjectSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = parseInt(e.target.value, 10);
    if (!id) {
      setState(s => ({ ...s, projectInfo: { ...INITIAL_PROJECT_INFO }, linkedFiles: [] }));
      return;
    }
    const proj = projects.find(p => p.id === id);
    if (!proj) return;
    const info = proj.projectInfoData || {};
    const linked = Array.isArray(proj.uploadedFiles) ? proj.uploadedFiles : [];
    setState(s => ({
      ...s,
      linkedFiles: linked,
      projectInfo: {
        ...INITIAL_PROJECT_INFO,
        project_name: proj.projectName || "",
        client_name: proj.clientCompany || "",
        linked_project_id: proj.id,
        project_type: info.project_type || "",
        building_type: info.building_type || "",
        awi_grade: info.awi_grade || "Premium",
        architect_name: info.architect_name || "",
        general_contractor: info.general_contractor || "",
        project_address: info.project_address || "",
        square_footage: info.square_footage || "",
        num_floors: info.num_floors || "",
        drawing_scale: info.drawing_scale || "",
        scope_inclusions: Array.isArray(info.scope_inclusions) ? info.scope_inclusions : [],
        scope_exclusions: info.scope_exclusions || "",
        notes: info.notes || "",
        bid_date: info.bid_date || "",
      },
    }));
  };

  const canContinue = projectInfo.project_name.trim().length > 0;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#0a200a] mb-4">
          <Building2 size={26} className="text-[#C9A84C]" />
        </div>
        <h2 className="text-2xl font-bold text-[#0a200a]">Project Information</h2>
        <p className="text-gray-500 mt-1 text-sm">Provide project details for the most accurate scope of work analysis</p>
      </div>

      {projects.length > 0 && (
        <div className="mb-6 bg-[#0a200a]/5 border border-[#0a200a]/10 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Search size={14} className="text-[#C9A84C]" />
            <span className="text-xs font-semibold text-[#0a200a] uppercase tracking-widest">Load from Existing Project</span>
          </div>
          <select className={inputCls} value={projectInfo.linked_project_id ?? ""} onChange={handleProjectSelect}>
            <option value="">Start fresh — enter details below</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>
                {p.projectName}{p.clientCompany ? ` — ${p.clientCompany}` : ""}{p.refNum ? ` (${p.refNum})` : ""}
              </option>
            ))}
          </select>
          {loadingProjects && <p className="text-xs text-gray-400 mt-1">Loading projects...</p>}
          {projectInfo.linked_project_id && state.linkedFiles.length > 0 && (
            <div className="mt-3 bg-white rounded-lg border border-[#C9A84C]/30 p-3">
              <div className="flex items-center gap-2 mb-2">
                <Link2 size={12} className="text-[#C9A84C]" />
                <span className="text-[10px] font-bold text-[#0a200a] uppercase tracking-wider">
                  {state.linkedFiles.length} file{state.linkedFiles.length > 1 ? "s" : ""} from this project
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {state.linkedFiles.map(f => (
                  <span key={f.name} className="inline-flex items-center gap-1 px-2 py-1 text-[10px] bg-[#0a200a]/5 text-[#0a200a] rounded font-medium">
                    <FileText size={10} className="text-[#C9A84C]" /> {f.name}
                  </span>
                ))}
              </div>
              <p className="text-[10px] text-gray-400 mt-1.5">These files will be available for scope analysis. You can also upload additional drawings in the next step.</p>
            </div>
          )}
        </div>
      )}

      <div className="space-y-4">
        <SectionDivider title="Essential Details" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <FieldLabel required>Project Name</FieldLabel>
            <input className={inputCls} placeholder="e.g. Westbrook Corporate Office — Suite 400"
              value={projectInfo.project_name} onChange={set("project_name")} />
          </div>

          <div>
            <FieldLabel>Client / Company</FieldLabel>
            <input className={inputCls} placeholder="e.g. Hanson Group TX"
              value={projectInfo.client_name} onChange={set("client_name")} />
          </div>

          <div>
            <FieldLabel>AWI Grade</FieldLabel>
            <select className={inputCls} value={projectInfo.awi_grade} onChange={set("awi_grade")}>
              {AWI_GRADES.map(g => <option key={g}>{g}</option>)}
            </select>
          </div>

          <div>
            <FieldLabel>Project Type</FieldLabel>
            <select className={inputCls} value={projectInfo.project_type} onChange={set("project_type")}>
              <option value="">Select type...</option>
              {PROJECT_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>

          <div>
            <FieldLabel>Building Type</FieldLabel>
            <select className={inputCls} value={projectInfo.building_type} onChange={set("building_type")}>
              <option value="">Select type...</option>
              {BUILDING_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
        </div>

        <SectionDivider title="Scope Definition" />

        <div>
          <FieldLabel>Scope of Work — What to Include</FieldLabel>
          <p className="text-xs text-gray-400 mb-2">Select the millwork categories relevant to this project</p>
          <div className="flex flex-wrap gap-2">
            {SCOPE_OPTIONS.map(scope => {
              const selected = (projectInfo.scope_inclusions || []).includes(scope);
              return (
                <button key={scope} type="button" onClick={() => toggleScope(scope)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-all
                    ${selected
                      ? "bg-[#0a200a] text-white border-[#0a200a]"
                      : "bg-white text-gray-600 border-gray-200 hover:border-[#C9A84C]"}`}>
                  {selected && <span className="mr-1">&#10003;</span>}{scope}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <FieldLabel>Scope Exclusions</FieldLabel>
          <input className={inputCls} placeholder="e.g. Bathroom accessories, kitchen appliances, furniture..."
            value={projectInfo.scope_exclusions} onChange={set("scope_exclusions")} />
        </div>

        <button
          type="button"
          onClick={() => setShowOptional(!showOptional)}
          className="flex items-center gap-2 text-xs font-semibold text-[#C9A84C] hover:text-[#0a200a] transition-colors pt-1"
        >
          <ChevronRight size={14} className={`transition-transform ${showOptional ? "rotate-90" : ""}`} />
          {showOptional ? "Hide" : "Show"} Optional Details
        </button>

        {showOptional && (
          <>
            <SectionDivider title="Project Details" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel>Architect</FieldLabel>
                <input className={inputCls} placeholder="e.g. Gensler"
                  value={projectInfo.architect_name} onChange={set("architect_name")} />
              </div>
              <div>
                <FieldLabel>General Contractor</FieldLabel>
                <input className={inputCls} placeholder="e.g. Turner Construction"
                  value={projectInfo.general_contractor} onChange={set("general_contractor")} />
              </div>
              <div>
                <FieldLabel>Bid Date</FieldLabel>
                <input type="date" className={inputCls}
                  value={projectInfo.bid_date} onChange={set("bid_date")} />
              </div>
              <div>
                <FieldLabel>Project Address</FieldLabel>
                <input className={inputCls} placeholder="City, State"
                  value={projectInfo.project_address} onChange={set("project_address")} />
              </div>
              <div>
                <FieldLabel>Square Footage</FieldLabel>
                <input className={inputCls} placeholder="e.g. 25,000" inputMode="numeric"
                  value={projectInfo.square_footage} onChange={set("square_footage")} />
              </div>
              <div>
                <FieldLabel>Number of Floors</FieldLabel>
                <input className={inputCls} placeholder="e.g. 3" inputMode="numeric"
                  value={projectInfo.num_floors} onChange={set("num_floors")} />
              </div>
              <div>
                <FieldLabel>Drawing Scale (if known)</FieldLabel>
                <input className={inputCls} placeholder='e.g. 1/4" = 1 foot'
                  value={projectInfo.drawing_scale} onChange={set("drawing_scale")} />
              </div>
            </div>

            <SectionDivider title="Notes" />
            <div>
              <FieldLabel>Additional Notes / Special Requirements</FieldLabel>
              <textarea className={`${inputCls} resize-none`} rows={3}
                placeholder="Any special scope conditions, site constraints, phasing notes..."
                value={projectInfo.notes} onChange={set("notes")} />
            </div>

            <div>
              <FieldLabel>AI Prompt — Custom Instructions</FieldLabel>
              <textarea className={`${inputCls} resize-none`} rows={3}
                placeholder="Guide the AI: e.g. 'Flag all items without material specs', 'Mark reception desk as by-others', 'Focus on Division 06 woodwork only'..."
                value={projectInfo.user_prompt} onChange={set("user_prompt")} />
              <p className="text-xs text-gray-400 mt-1">Optional — direct the AI on what to include, exclude, or pay attention to</p>
            </div>
          </>
        )}
      </div>

      <div className="mt-8 flex justify-end">
        <button disabled={!canContinue} onClick={() => setState(s => ({ ...s, step: 2 }))}
          className="flex items-center gap-2 px-8 py-3 bg-[#0a200a] text-white rounded-lg font-semibold text-sm hover:bg-[#0a200a]/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all">
          Continue <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

const ESSENTIAL_FILE_TYPES = [
  { label: "Architectural Floor Plans", desc: "Primary floor plan sheets showing room layout, dimensions, and millwork callouts" },
  { label: "Interior Elevations", desc: "Wall elevations showing cabinet heights, panel details, and millwork dimensions" },
];
const RECOMMENDED_FILE_TYPES = [
  { label: "Millwork Detail Sheets", desc: "Section details, edge profiles, joinery, and custom millwork construction" },
  { label: "Finish Schedule", desc: "Material specifications, veneer, laminate, and hardware finish callouts" },
  { label: "Door Schedule", desc: "Door types, sizes, frame specs, and hardware group assignments" },
  { label: "Specifications (Div 6/12)", desc: "Written specs for architectural woodwork and furnishings" },
  { label: "Reflected Ceiling Plans", desc: "Ceiling-mounted millwork, soffits, bulkheads, light troughs" },
  { label: "Hardware Schedule", desc: "Hardware sets, hinge types, pulls, locks, and closing mechanisms" },
  { label: "Keynote Legend / Abbreviations", desc: "Drawing keynotes and abbreviation references used on sheets" },
];

function Step2Upload({ state, setState, onAnalyse }: {
  state: WizardState;
  setState: React.Dispatch<React.SetStateAction<WizardState>>;
  onAnalyse: () => void;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = (newFiles: FileList | File[]) => {
    const pdfs = Array.from(newFiles).filter(f => f.type === "application/pdf");
    setState(s => {
      const existing = new Set(s.files.map(f => f.name));
      const toAdd = pdfs.filter(f => !existing.has(f.name));
      return { ...s, files: [...s.files, ...toAdd] };
    });
  };

  const removeFile = (name: string) => setState(s => ({ ...s, files: s.files.filter(f => f.name !== name) }));

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files);
  }, []);

  const totalSize = state.files.reduce((s, f) => s + f.size, 0);
  const hasLinked = state.linkedFiles.length > 0;
  const canContinue = state.files.length > 0 || hasLinked;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#0a200a] mb-4">
          <Upload size={26} className="text-[#C9A84C]" />
        </div>
        <h2 className="text-2xl font-bold text-[#0a200a]">Upload Architectural Drawings</h2>
        <p className="text-gray-500 mt-1 text-sm">
          Upload PDF drawings for scope analysis.{" "}
          {state.projectInfo.project_name && (
            <span className="text-[#0a200a] font-medium">Project: {state.projectInfo.project_name}</span>
          )}
        </p>
      </div>

      {hasLinked && (
        <div className="mb-6 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Link2 size={14} className="text-emerald-600" />
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
              Files from Linked Project ({state.linkedFiles.length})
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {state.linkedFiles.map(f => (
              <span key={f.name} className="inline-flex items-center gap-1 px-2 py-1 text-[10px] bg-white text-emerald-700 border border-emerald-200 rounded font-medium">
                <FileText size={10} /> {f.name}
              </span>
            ))}
          </div>
          <p className="text-[10px] text-emerald-600">These files from your existing project will be included automatically. Upload additional drawings below if needed.</p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div className="border border-[#0a200a]/20 rounded-xl p-4 bg-[#0a200a]/[0.02]">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-5 h-5 rounded-full bg-[#0a200a] flex items-center justify-center">
              <span className="text-white text-[9px] font-black">!</span>
            </div>
            <span className="text-xs font-bold text-[#0a200a] uppercase tracking-wider">Essential Drawings</span>
          </div>
          <ul className="space-y-2">
            {ESSENTIAL_FILE_TYPES.map(ft => (
              <li key={ft.label} className="flex items-start gap-2">
                <CheckCircle2 size={13} className="text-[#0a200a] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-[#0a200a]">{ft.label}</p>
                  <p className="text-[10px] text-gray-400">{ft.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="border border-gray-200 rounded-xl p-4 bg-gray-50/50">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-5 h-5 rounded-full bg-gray-300 flex items-center justify-center">
              <span className="text-white text-[9px] font-black">+</span>
            </div>
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Recommended (Optional)</span>
          </div>
          <ul className="space-y-2">
            {RECOMMENDED_FILE_TYPES.map(ft => (
              <li key={ft.label} className="flex items-start gap-2">
                <div className="w-3 h-3 rounded-full border border-gray-300 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-gray-600">{ft.label}</p>
                  <p className="text-[10px] text-gray-400">{ft.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all
          ${dragging ? "border-[#C9A84C] bg-[#C9A84C]/5" : "border-gray-200 hover:border-[#0a200a]/40 hover:bg-gray-50"}`}
      >
        <input ref={inputRef} type="file" accept=".pdf" multiple hidden onChange={e => e.target.files && addFiles(e.target.files)} />
        <div className="flex flex-col items-center gap-3">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${dragging ? "bg-[#C9A84C]/20" : "bg-gray-100"}`}>
            <Upload size={22} className={dragging ? "text-[#C9A84C]" : "text-gray-400"} />
          </div>
          <div>
            <p className="font-semibold text-[#0a200a] text-sm">Drag & drop PDFs here</p>
            <p className="text-gray-400 text-xs mt-0.5">or click to browse — multiple files supported</p>
          </div>
          <span className="px-3 py-1 bg-[#0a200a] text-white text-xs rounded-full font-medium">Select Files</span>
        </div>
      </div>

      {state.files.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#0a200a] uppercase tracking-widest">
              {state.files.length} new file{state.files.length > 1 ? "s" : ""} selected
            </p>
            <p className="text-xs text-gray-400">{(totalSize / 1024 / 1024).toFixed(1)} MB total</p>
          </div>
          {state.files.map(f => (
            <div key={f.name} className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3 border border-gray-100">
              <div className="flex items-center gap-3">
                <FileText size={16} className="text-[#C9A84C]" />
                <span className="text-sm text-[#0a200a] font-medium truncate max-w-[280px]">{f.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-400">{(f.size / 1024 / 1024).toFixed(1)} MB</span>
                <button onClick={e => { e.stopPropagation(); removeFile(f.name); }} className="text-gray-300 hover:text-red-400 transition-colors">
                  <X size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!canContinue && (
        <div className="mt-4 bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-center gap-2">
          <AlertTriangle size={14} className="text-amber-500 shrink-0" />
          <p className="text-xs text-amber-700">Upload at least one PDF drawing to proceed with scope analysis.</p>
        </div>
      )}

      <div className="mt-8 flex justify-between">
        <button onClick={() => setState(s => ({ ...s, step: 1 }))}
          className="flex items-center gap-2 px-6 py-3 text-gray-500 hover:text-[#0a200a] text-sm font-medium transition-colors">
          <ChevronLeft size={16} /> Back
        </button>
        <button disabled={!canContinue} onClick={onAnalyse}
          className="flex items-center gap-2 px-8 py-3 bg-[#C9A84C] text-[#0a200a] rounded-lg font-bold text-sm hover:bg-[#C9A84C]/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm">
          <Cpu size={16} /> Analyze Scope
        </button>
      </div>
    </div>
  );
}

function Step3Analysis({ state }: { state: WizardState }) {
  const msgs = [
    "Uploading drawing files...", "Reading architectural sheets...",
    "Identifying millwork elements...", "Categorizing scope items...",
    "Detecting inclusion/exclusion...", "Cross-referencing plan to elevation...",
    "Checking for conflicts...", "Generating clarification list...",
    "Finalizing scope of work...",
  ];
  const idx = Math.floor((state.progress / 100) * msgs.length);
  const msg = state.currentStep || msgs[Math.min(idx, msgs.length - 1)];

  if (state.error) {
    return (
      <div className="max-w-md mx-auto text-center">
        <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
          <AlertCircle size={30} className="text-red-500" />
        </div>
        <h2 className="text-xl font-bold text-[#0a200a] mb-2">Analysis Failed</h2>
        <p className="text-gray-500 text-sm mb-6">{state.error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto text-center">
      <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-[#0a200a] mb-6 relative">
        <Palette size={36} className="text-[#C9A84C]" />
        <div className="absolute inset-0 rounded-full border-2 border-[#C9A84C]/30 animate-ping" />
      </div>
      <h2 className="text-2xl font-bold text-[#0a200a] mb-2">Analyzing Scope of Work</h2>
      <p className="text-gray-500 text-sm mb-8">AI is reading your drawings, categorizing every millwork item, and detecting inclusion/exclusion status.</p>
      <div className="w-full bg-gray-200 rounded-full h-3 mb-4 overflow-hidden">
        <div className="h-full bg-gradient-to-r from-[#0a200a] to-[#C9A84C] rounded-full transition-all duration-500"
          style={{ width: `${Math.max(state.progress, 3)}%` }} />
      </div>
      <p className="text-sm font-medium text-[#0a200a]">{msg}</p>
      <p className="text-xs text-gray-400 mt-1">{state.progress}% complete</p>
    </div>
  );
}

function ColorLegend() {
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-5">
      <h3 className="text-sm font-bold text-[#0a200a] uppercase tracking-widest mb-3 flex items-center gap-2">
        <Palette size={14} className="text-[#C9A84C]" /> Color Legend
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {Object.entries(CATEGORY_COLORS).map(([cat, { hex }]) => (
          <div key={cat} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: hex }} />
            <span className="text-xs text-gray-600 truncate">{cat}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 pt-3 border-t border-gray-100">
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(STATUS_CONFIG).map(([key, cfg]) => {
            const Icon = cfg.icon;
            return (
              <div key={key} className="flex items-center gap-2">
                <Icon size={12} className={cfg.color} />
                <span className="text-xs text-gray-600">{cfg.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ScopeSummaryCards({ meta }: { meta: ScopeMeta }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
      <div className="bg-white rounded-xl border border-gray-100 p-4 text-center">
        <p className="text-2xl font-black text-[#0a200a]">{meta.total_items}</p>
        <p className="text-xs text-gray-500 mt-1">Total Items</p>
      </div>
      <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-4 text-center">
        <p className="text-2xl font-black text-emerald-700">{meta.included_count}</p>
        <p className="text-xs text-emerald-600 mt-1">In Scope</p>
      </div>
      <div className="bg-red-50 rounded-xl border border-red-200 p-4 text-center">
        <p className="text-2xl font-black text-red-700">{meta.excluded_count}</p>
        <p className="text-xs text-red-600 mt-1">Excluded / NIC</p>
      </div>
      <div className="bg-amber-50 rounded-xl border border-amber-200 p-4 text-center">
        <p className="text-2xl font-black text-amber-700">{meta.clarification_count}</p>
        <p className="text-xs text-amber-600 mt-1">Needs Clarification</p>
      </div>
    </div>
  );
}

function ScopeItemRow({ item }: { item: ScopeItem }) {
  const catColor = CATEGORY_COLORS[item.category] || { hex: "#6B7280" };
  const status = STATUS_CONFIG[item.inclusion_status] || STATUS_CONFIG.included;
  const StatusIcon = status.icon;

  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-100 last:border-0">
      <div className="w-1 self-stretch rounded-full shrink-0" style={{ backgroundColor: catColor.hex }} />
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#0a200a] truncate">{item.id} — {item.item_name}</p>
            <p className="text-xs text-gray-500 mt-0.5">{item.location_level} / {item.location_room}</p>
          </div>
          <span className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full border ${status.bg} ${status.border} ${status.color}`}>
            <StatusIcon size={10} /> {status.label}
          </span>
        </div>
        {item.description && <p className="text-xs text-gray-600 mt-1 line-clamp-2">{item.description}</p>}
        <div className="flex flex-wrap items-center gap-2 mt-1.5">
          <span className="text-[10px] px-1.5 py-0.5 rounded text-white font-medium" style={{ backgroundColor: catColor.hex }}>{item.category}</span>
          <span className="text-[10px] text-gray-400">{item.quantity} {item.unit}</span>
          {item.material !== "Not Specified" && <span className="text-[10px] text-gray-400">{item.material}</span>}
          {item.sheet_ref_plan && <span className="text-[10px] text-gray-400">Plan: {item.sheet_ref_plan}</span>}
          {item.sheet_ref_elevation && <span className="text-[10px] text-gray-400">Elev: {item.sheet_ref_elevation}</span>}
        </div>
      </div>
    </div>
  );
}

function Step4Results({ state, setState, onDownload, downloading }: {
  state: WizardState;
  setState: React.Dispatch<React.SetStateAction<WizardState>>;
  onDownload: (type: "reference-pdf" | "excel" | "clarifications") => void;
  downloading: Record<string, boolean>;
}) {
  const [activeTab, setActiveTab] = useState<"items" | "conflicts" | "clarifications" | "sheets">("items");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");

  const filteredItems = state.items.filter(item => {
    if (filterStatus !== "all" && item.inclusion_status !== filterStatus) return false;
    if (filterCategory !== "all" && item.category !== filterCategory) return false;
    return true;
  });

  const categories = [...new Set(state.items.map(i => i.category))].sort();

  const tabs: { key: typeof activeTab; label: string; count?: number }[] = [
    { key: "items", label: "Scope Items", count: state.items.length },
    { key: "conflicts", label: "Conflicts", count: state.meta.conflicts?.length || 0 },
    { key: "clarifications", label: "Clarifications", count: state.meta.clarifications?.length || 0 },
    { key: "sheets", label: "Sheet Index", count: state.meta.sheets?.length || 0 },
  ];

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-[#0a200a]">Scope of Work Results</h2>
          <p className="text-gray-500 text-sm mt-1">{state.meta.project_name || state.projectInfo.project_name}</p>
        </div>
        <button onClick={() => setState(s => ({ ...s, step: 1, items: [], meta: emptyMeta, files: [], linkedFiles: [], jobId: "", progress: 0 }))}
          className="text-xs text-gray-400 hover:text-[#0a200a] transition-colors">New Analysis</button>
      </div>

      <ScopeSummaryCards meta={state.meta} />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <ColorLegend />

          <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#0a200a] uppercase tracking-widest flex items-center gap-2">
              <Download size={14} className="text-[#C9A84C]" /> Downloads
            </h3>
            <button onClick={() => onDownload("reference-pdf")} disabled={downloading["reference-pdf"]}
              className="w-full flex items-center gap-2 px-4 py-2.5 bg-[#0a200a] text-white rounded-lg text-xs font-semibold hover:bg-[#0a200a]/90 disabled:opacity-50 transition-all">
              {downloading["reference-pdf"] ? <Loader2 size={14} className="animate-spin" /> : <FileDown size={14} />}
              Scope Reference PDF
            </button>
            <button onClick={() => onDownload("excel")} disabled={downloading.excel}
              className="w-full flex items-center gap-2 px-4 py-2.5 bg-[#C9A84C] text-[#0a200a] rounded-lg text-xs font-semibold hover:bg-[#C9A84C]/90 disabled:opacity-50 transition-all">
              {downloading.excel ? <Loader2 size={14} className="animate-spin" /> : <FileSpreadsheet size={14} />}
              Scope Summary Excel
            </button>
            {(state.meta.clarifications?.length > 0 || state.meta.clarification_count > 0) && (
              <button onClick={() => onDownload("clarifications")} disabled={downloading.clarifications}
                className="w-full flex items-center gap-2 px-4 py-2.5 bg-amber-500 text-white rounded-lg text-xs font-semibold hover:bg-amber-600 disabled:opacity-50 transition-all">
                {downloading.clarifications ? <Loader2 size={14} className="animate-spin" /> : <HelpCircle size={14} />}
                Clarification / RFI List
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-3">
          <div className="flex items-center gap-1 mb-4 border-b border-gray-200">
            {tabs.map(tab => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-2.5 text-xs font-semibold uppercase tracking-wider border-b-2 transition-all
                  ${activeTab === tab.key ? "border-[#C9A84C] text-[#0a200a]" : "border-transparent text-gray-400 hover:text-gray-600"}`}>
                {tab.label}{tab.count ? ` (${tab.count})` : ""}
              </button>
            ))}
          </div>

          {activeTab === "items" && (
            <div>
              <div className="flex items-center gap-3 mb-4">
                <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white focus:ring-2 focus:ring-[#C9A84C]">
                  <option value="all">All Statuses</option>
                  <option value="included">In Scope</option>
                  <option value="excluded">Excluded</option>
                  <option value="by_others">By Others</option>
                  <option value="needs_clarification">Needs Clarification</option>
                </select>
                <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white focus:ring-2 focus:ring-[#C9A84C]">
                  <option value="all">All Categories</option>
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <span className="text-xs text-gray-400 ml-auto">{filteredItems.length} items</span>
              </div>
              <div className="bg-white border border-gray-100 rounded-xl px-4">
                {filteredItems.length === 0 ? (
                  <p className="py-8 text-center text-sm text-gray-400">No items match filters</p>
                ) : (
                  filteredItems.map(item => <ScopeItemRow key={item.id} item={item} />)
                )}
              </div>
            </div>
          )}

          {activeTab === "conflicts" && (
            <div className="space-y-3">
              {(state.meta.conflicts || []).length === 0 ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 text-center">
                  <CheckCircle2 size={24} className="text-emerald-500 mx-auto mb-2" />
                  <p className="text-sm font-medium text-emerald-700">No conflicts detected</p>
                </div>
              ) : state.meta.conflicts.map((c, i) => {
                const sevStyle = c.severity === "Critical" ? "border-red-200 bg-red-50" : c.severity === "Warning" ? "border-orange-200 bg-orange-50" : "border-emerald-200 bg-emerald-50";
                const sevColor = c.severity === "Critical" ? "text-red-600" : c.severity === "Warning" ? "text-orange-600" : "text-emerald-600";
                return (
                  <div key={i} className={`border rounded-xl p-4 ${sevStyle}`}>
                    <div className="flex items-start justify-between">
                      <p className={`text-sm font-semibold ${sevColor}`}>{c.type}</p>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${sevColor} bg-white`}>{c.severity}</span>
                    </div>
                    <p className="text-xs text-gray-600 mt-1">{c.description}</p>
                    {c.sheet_ref && <p className="text-[10px] text-gray-400 mt-1">Sheet: {c.sheet_ref}</p>}
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === "clarifications" && (
            <div className="space-y-3">
              {(state.meta.clarifications || []).length === 0 ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 text-center">
                  <CheckCircle2 size={24} className="text-emerald-500 mx-auto mb-2" />
                  <p className="text-sm font-medium text-emerald-700">No clarifications needed</p>
                </div>
              ) : state.meta.clarifications.map((c, i) => {
                const priColor = c.priority === "High" ? "text-red-600 bg-red-50 border-red-200" : c.priority === "Medium" ? "text-orange-600 bg-orange-50 border-orange-200" : "text-emerald-600 bg-emerald-50 border-emerald-200";
                return (
                  <div key={i} className="border border-gray-200 rounded-xl p-4 bg-white">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-[#0a200a]">{c.id}. {c.question}</p>
                      <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${priColor}`}>{c.priority}</span>
                    </div>
                    {c.context && <p className="text-xs text-gray-500 mt-1">{c.context}</p>}
                    <div className="flex gap-3 mt-2">
                      {c.sheet_ref && <span className="text-[10px] text-gray-400">Sheet: {c.sheet_ref}</span>}
                      {c.item_ref && <span className="text-[10px] text-gray-400">Item: {c.item_ref}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === "sheets" && (
            <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-gray-50 text-left">
                    <th className="px-4 py-3 font-semibold text-[#0a200a] uppercase tracking-wider">Sheet #</th>
                    <th className="px-4 py-3 font-semibold text-[#0a200a] uppercase tracking-wider">Title</th>
                    <th className="px-4 py-3 font-semibold text-[#0a200a] uppercase tracking-wider">Type</th>
                    <th className="px-4 py-3 font-semibold text-[#0a200a] uppercase tracking-wider text-center">Millwork</th>
                  </tr>
                </thead>
                <tbody>
                  {(state.meta.sheets || []).map((s, i) => (
                    <tr key={i} className="border-t border-gray-100 hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-[#0a200a]">{s.sheet_number}</td>
                      <td className="px-4 py-3 text-gray-600">{s.sheet_title}</td>
                      <td className="px-4 py-3 text-gray-600">{s.drawing_type}</td>
                      <td className="px-4 py-3 text-center">
                        {s.has_millwork ? <CheckCircle2 size={14} className="text-emerald-500 mx-auto" /> : <span className="text-gray-300">-</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <TrainingUpload
          serviceType="scope"
          projectName={state.projectInfo?.project_name}
          originalResult={{ items: state.items, meta: state.meta }}
        />
      </div>
    </div>
  );
}

export default function ScopeOfWork() {
  const [, navigate] = useLocation();
  const [state, setState] = useState<WizardState>(INITIAL);
  const [downloading, setDownloading] = useState<Record<string, boolean>>({});
  const pollRef = useRef<ReturnType<typeof setInterval>>();

  const stopPolling = () => { if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = undefined; } };

  useEffect(() => () => stopPolling(), []);

  const handleAnalyse = async () => {
    setState(s => ({ ...s, step: 3, progress: 2, currentStep: "Uploading drawings...", error: "" }));
    try {
      const fd = new FormData();
      fd.append("project_name", state.projectInfo.project_name);
      fd.append("client_name", state.projectInfo.client_name);
      fd.append("awi_grade", state.projectInfo.awi_grade);
      fd.append("project_type", state.projectInfo.project_type);
      fd.append("building_type", state.projectInfo.building_type);
      fd.append("notes", state.projectInfo.notes);
      fd.append("architect_name", state.projectInfo.architect_name);
      fd.append("general_contractor", state.projectInfo.general_contractor);
      fd.append("bid_date", state.projectInfo.bid_date);
      fd.append("project_address", state.projectInfo.project_address);
      fd.append("square_footage", state.projectInfo.square_footage);
      fd.append("num_floors", state.projectInfo.num_floors);
      fd.append("drawing_scale", state.projectInfo.drawing_scale);
      if (state.projectInfo.scope_inclusions.length > 0) {
        fd.append("scope_inclusions", JSON.stringify(state.projectInfo.scope_inclusions));
      }
      if (state.projectInfo.scope_exclusions) {
        fd.append("scope_exclusions", state.projectInfo.scope_exclusions);
      }
      if (state.projectInfo.linked_project_id) {
        fd.append("linked_project_id", String(state.projectInfo.linked_project_id));
      }
      if (state.projectInfo.user_prompt) {
        fd.append("user_prompt", state.projectInfo.user_prompt);
      }
      state.files.forEach(f => fd.append("files", f));

      const res = await fetch(`${BASE_URL}/api/scope/analyse`, { method: "POST", body: fd, credentials: "include" });
      const { jobId, error } = await res.json();
      if (!res.ok || error) throw new Error(error || "Failed to start");

      setState(s => ({ ...s, jobId, progress: 5, currentStep: "Job queued..." }));

      pollRef.current = setInterval(async () => {
        try {
          const r = await fetch(`${BASE_URL}/api/scope/status/${jobId}`, { credentials: "include" });
          const data = await r.json();
          setState(s => ({ ...s, progress: data.progress || s.progress, currentStep: data.currentStep || s.currentStep }));

          if (data.status === "complete") {
            stopPolling();
            setState(s => ({ ...s, step: 4, items: data.items || [], meta: data.meta || emptyMeta, progress: 100 }));
          } else if (data.status === "error") {
            stopPolling();
            setState(s => ({ ...s, error: data.error || "Analysis failed" }));
          }
        } catch {}
      }, 2500);
    } catch (err: any) {
      setState(s => ({ ...s, error: err.message || "Upload failed" }));
    }
  };

  const handleDownload = async (type: "reference-pdf" | "excel" | "clarifications") => {
    setDownloading(d => ({ ...d, [type]: true }));
    try {
      const endpointMap = { "reference-pdf": "download-reference-pdf", excel: "download-excel", clarifications: "download-clarifications" };
      const res = await fetch(`${BASE_URL}/api/scope/${endpointMap[type]}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ items: state.items, meta: state.meta, projectInfo: state.projectInfo }),
      });
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const name = (state.projectInfo.project_name || "Scope").replace(/[^a-zA-Z0-9]/g, "_");
      const extMap: Record<string, string> = { "reference-pdf": "pdf", excel: "xlsx", clarifications: "pdf" };
      const prefixMap: Record<string, string> = { "reference-pdf": "Scope_Reference", excel: "Scope_Summary", clarifications: "Clarification_List" };
      a.download = `${prefixMap[type]}_${name}.${extMap[type]}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(`Download failed: ${err.message}`);
    } finally {
      setDownloading(d => ({ ...d, [type]: false }));
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF8]">
      <nav className="bg-[#0a200a] border-b border-[#C9A84C]/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <button onClick={() => navigate("/")} className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-[#C9A84C] rounded flex items-center justify-center">
              <span className="text-[#0a200a] font-black text-[10px]">B</span>
            </div>
            <span className="text-white font-bold text-sm tracking-wide">BID<span className="text-[#C9A84C]">ALLY</span> AI</span>
          </button>
          <div className="hidden sm:flex items-center gap-6">
            {[["Estimator", "/"], ["Takeoff", "/takeoff"], ["Scope", "/scope-of-work"], ["Learn", "/learn"]].map(([label, path]) => (
              <button key={label} onClick={() => navigate(path)}
                className={`text-xs font-semibold uppercase tracking-widest transition-colors
                  ${path === "/scope-of-work" ? "text-[#C9A84C]" : "text-gray-400 hover:text-white"}`}>
                {label}
              </button>
            ))}
          </div>
          <button onClick={() => navigate("/account")} className="text-xs text-gray-400 hover:text-white transition-colors font-medium">Account</button>
        </div>
      </nav>

      {state.step === 1 && (
        <div className="bg-[#0a200a] py-14 px-4">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-[#C9A84C]/15 border border-[#C9A84C]/30 rounded-full px-4 py-1.5 mb-5">
              <Palette size={13} className="text-[#C9A84C]" />
              <span className="text-[#C9A84C] text-xs font-semibold uppercase tracking-wider">AI-Powered Scope Tool</span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-black text-white mb-4 leading-tight">
              Scope of Work<br />
              <span className="text-[#C9A84C]">Visualizer</span>
            </h1>
            <p className="text-gray-300 text-lg mb-8 max-w-xl mx-auto leading-relaxed">
              Upload architectural drawings and get a manufacturer's Floor → Room → Cabinet scope of work — dimensions (L/W/H), base shop hours, inclusion/exclusion marking, conflict detection, and RFI-ready clarification lists for your manufacturing bid.
            </p>
            <div className="flex flex-wrap justify-center gap-3 mb-2">
              {["Color-Coded Scope", "Inclusion / Exclusion", "Conflict Detection", "RFI Clarifications", "Excel Summary"].map(b => (
                <span key={b} className="flex items-center gap-1.5 bg-white/10 text-white text-xs px-3 py-1.5 rounded-full font-medium">
                  <CheckCircle2 size={12} className="text-[#C9A84C]" /> {b}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="max-w-5xl mx-auto px-4 py-10">
        {state.step !== 3 && <StepBar current={state.step} />}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          {state.step === 1 && <Step1Info state={state} setState={setState} />}
          {state.step === 2 && <Step2Upload state={state} setState={setState} onAnalyse={handleAnalyse} />}
          {state.step === 3 && <Step3Analysis state={state} />}
          {state.step === 4 && <Step4Results state={state} setState={setState} onDownload={handleDownload} downloading={downloading} />}
        </div>
      </div>
    </div>
  );
}
