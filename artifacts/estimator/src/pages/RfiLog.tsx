import { useState, useCallback, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { TrainingUpload } from "@/components/TrainingUpload";
import {
  Upload, FileText, Cpu, Download, ChevronRight,
  ChevronLeft, CheckCircle2, AlertCircle, Loader2,
  BarChart3, X, Building2, User,
  AlertTriangle, FileDown,
  Search, HelpCircle, FileSpreadsheet, MessageSquareWarning,
  CalendarDays, MapPin, Ruler, Hash, Zap, Link2,
  ArrowUpRight, ChevronDown
} from "lucide-react";

interface RfiItem {
  id: string;
  scope_category: string;
  issue_type: string;
  subject: string;
  description: string;
  suggested_question: string;
  directed_to: string;
  why_directed_to: string;
  priority: string;
  impact_if_unresolved: string;
  sheet_ref: string;
  detail_ref: string;
  location: string;
  related_spec_section: string;
}

interface RfiMeta {
  project_name: string;
  architect: string;
  date: string;
  total_rfis: number;
  critical_count: number;
  high_count: number;
  medium_count: number;
  low_count: number;
  by_scope: Record<string, number>;
  by_directed_to: Record<string, number>;
  sheets_reviewed: string[];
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
  items: RfiItem[];
  meta: RfiMeta;
  progress: number;
  currentStep: string;
  error: string;
}

const emptyMeta: RfiMeta = {
  project_name: "", architect: "", date: "",
  total_rfis: 0, critical_count: 0, high_count: 0, medium_count: 0, low_count: 0,
  by_scope: {}, by_directed_to: {}, sheets_reviewed: [],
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

const SCOPE_CATEGORY_COLORS: Record<string, string> = {
  "Base Cabinets": "#2563EB",
  "Upper Cabinets": "#60A5FA",
  "Tall / Pantry Cabinets": "#1E3A5F",
  "Vanity Cabinets": "#7C3AED",
  "Countertops": "#EA580C",
  "Millwork Trim / Moulding": "#CA8A04",
  "Paneling / Wainscoting": "#16A34A",
  "Reception / Custom Casework": "#DC2626",
  "Shelving / Bookcases": "#0D9488",
  "Doors / Frames": "#78350F",
  "Specialty Millwork": "#EC4899",
  "Hardware": "#6B7280",
  "General / Cross-Discipline": "#374151",
};

const PRIORITY_CONFIG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  Critical: { label: "Critical", color: "text-red-700", bg: "bg-red-50", border: "border-red-200" },
  High: { label: "High", color: "text-orange-700", bg: "bg-orange-50", border: "border-orange-200" },
  Medium: { label: "Medium", color: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200" },
  Low: { label: "Low", color: "text-blue-700", bg: "bg-blue-50", border: "border-blue-200" },
};

const DIRECTED_CONFIG: Record<string, { color: string; bg: string; border: string }> = {
  Architect: { color: "text-violet-700", bg: "bg-violet-50", border: "border-violet-200" },
  "General Contractor": { color: "text-orange-700", bg: "bg-orange-50", border: "border-orange-200" },
  Engineer: { color: "text-blue-700", bg: "bg-blue-50", border: "border-blue-200" },
  Owner: { color: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-200" },
  "Design Team": { color: "text-pink-700", bg: "bg-pink-50", border: "border-pink-200" },
};

const ESSENTIAL_FILE_TYPES = [
  { label: "Floor Plans", desc: "Show overall millwork layout & placement" },
  { label: "Interior Elevations", desc: "Millwork elevations with dimensions & details" },
];
const RECOMMENDED_FILE_TYPES = [
  { label: "Detail Sheets", desc: "Custom millwork sections and profiles" },
  { label: "Finish Schedule", desc: "Material & finish specifications" },
  { label: "Door Schedule", desc: "Door types, sizes, hardware" },
  { label: "Specifications", desc: "Division 06 and related sections" },
  { label: "RCPs", desc: "Ceiling heights & soffit conditions" },
  { label: "Hardware Schedule", desc: "Hardware sets and specifications" },
  { label: "Keynote Legend", desc: "Material keynote definitions" },
];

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
  const labels = ["Project Info", "Upload Drawings", "AI Analysis", "RFI Results"];
  const icons = [User, Upload, Cpu, MessageSquareWarning];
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
        <p className="text-gray-500 mt-1 text-sm">Provide project details for the most accurate RFI analysis</p>
      </div>

      {projects.length > 0 && (
        <div className="mb-6 bg-[#0a200a]/5 border border-[#0a200a]/10 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Search size={14} className="text-[#C9A84C]" />
            <span className="text-xs font-semibold text-[#0a200a] uppercase tracking-widest">Load from Existing Project</span>
          </div>
          <select className={inputCls} onChange={handleProjectSelect} defaultValue="">
            <option value="">Select a project...</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.projectName}{p.clientCompany ? ` — ${p.clientCompany}` : ""}{p.refNum ? ` (${p.refNum})` : ""}</option>
            ))}
          </select>
        </div>
      )}

      <SectionDivider title="Essential Details" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
        <div className="sm:col-span-2">
          <FieldLabel required>Project Name</FieldLabel>
          <input className={inputCls} value={projectInfo.project_name} onChange={set("project_name")} placeholder="Enter project name" />
        </div>
        <div>
          <FieldLabel>Client / Company</FieldLabel>
          <input className={inputCls} value={projectInfo.client_name} onChange={set("client_name")} placeholder="Client company name" />
        </div>
        <div>
          <FieldLabel>AWI Grade</FieldLabel>
          <select className={inputCls} value={projectInfo.awi_grade} onChange={set("awi_grade")}>
            {AWI_GRADES.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        <div>
          <FieldLabel>Project Type</FieldLabel>
          <select className={inputCls} value={projectInfo.project_type} onChange={set("project_type")}>
            <option value="">Select type...</option>
            {PROJECT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <FieldLabel>Building Type</FieldLabel>
          <select className={inputCls} value={projectInfo.building_type} onChange={set("building_type")}>
            <option value="">Select building type...</option>
            {BUILDING_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>

      <SectionDivider title="Scope Definition" />
      <div className="mt-4">
        <FieldLabel>Scope Inclusions</FieldLabel>
        <div className="flex flex-wrap gap-2 mt-1">
          {SCOPE_OPTIONS.map(s => {
            const active = projectInfo.scope_inclusions.includes(s);
            return (
              <button key={s} onClick={() => toggleScope(s)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all
                  ${active ? "bg-[#0a200a] text-white border-[#0a200a]" : "bg-white text-gray-500 border-gray-200 hover:border-[#0a200a]/40"}`}>
                {active && <CheckCircle2 size={10} className="inline mr-1 -mt-0.5" />}{s}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-4">
        <FieldLabel>Scope Exclusions</FieldLabel>
        <input className={inputCls} value={projectInfo.scope_exclusions} onChange={set("scope_exclusions")} placeholder="e.g. FF&E, appliances, stone countertops" />
      </div>

      <div className="mt-6">
        <button onClick={() => setShowOptional(!showOptional)}
          className="flex items-center gap-2 text-xs font-semibold text-gray-400 uppercase tracking-widest hover:text-[#0a200a] transition-colors">
          <ChevronDown size={14} className={`transition-transform ${showOptional ? "rotate-180" : ""}`} />
          Optional Details
        </button>
        {showOptional && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-100">
            <div>
              <FieldLabel>Architect</FieldLabel>
              <input className={inputCls} value={projectInfo.architect_name} onChange={set("architect_name")} placeholder="Architect firm name" />
            </div>
            <div>
              <FieldLabel>General Contractor</FieldLabel>
              <input className={inputCls} value={projectInfo.general_contractor} onChange={set("general_contractor")} placeholder="GC name" />
            </div>
            <div>
              <FieldLabel>Bid Date</FieldLabel>
              <input type="date" className={inputCls} value={projectInfo.bid_date} onChange={set("bid_date")} />
            </div>
            <div>
              <FieldLabel>Project Address</FieldLabel>
              <input className={inputCls} value={projectInfo.project_address} onChange={set("project_address")} placeholder="City, State" />
            </div>
            <div>
              <FieldLabel>Square Footage</FieldLabel>
              <input className={inputCls} value={projectInfo.square_footage} onChange={set("square_footage")} placeholder="e.g. 45,000" />
            </div>
            <div>
              <FieldLabel>Number of Floors</FieldLabel>
              <input className={inputCls} value={projectInfo.num_floors} onChange={set("num_floors")} placeholder="e.g. 3" />
            </div>
            <div>
              <FieldLabel>Drawing Scale</FieldLabel>
              <input className={inputCls} value={projectInfo.drawing_scale} onChange={set("drawing_scale")} placeholder="e.g. 1/4&quot; = 1'-0&quot;" />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel>Notes</FieldLabel>
              <textarea className={inputCls} rows={2} value={projectInfo.notes} onChange={set("notes")} placeholder="Any notes for the AI reviewer..." />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel>AI Prompt — Custom Instructions</FieldLabel>
              <textarea className={inputCls} rows={2} value={projectInfo.user_prompt} onChange={set("user_prompt")}
                placeholder="Guide the AI: e.g. 'Focus on coordination gaps between mechanical and millwork', 'Prioritize RFIs related to countertop materials'..." />
              <p className="text-xs text-gray-400 mt-1">Optional — tell the AI what to focus on or what's most important</p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-8 flex justify-end">
        <button disabled={!canContinue} onClick={() => setState(s => ({ ...s, step: 2 }))}
          className="flex items-center gap-2 px-8 py-3 bg-[#C9A84C] text-[#0a200a] rounded-lg font-bold text-sm hover:bg-[#C9A84C]/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm">
          Upload Drawings <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

function Step2Upload({ state, setState, onAnalyse }: {
  state: WizardState; setState: React.Dispatch<React.SetStateAction<WizardState>>; onAnalyse: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const addFiles = (fileList: FileList) => {
    const pdfs = Array.from(fileList).filter(f => f.type === "application/pdf" || f.name.endsWith(".pdf"));
    if (!pdfs.length) return;
    setState(s => {
      const existing = new Set(s.files.map(f => f.name));
      const fresh = pdfs.filter(f => !existing.has(f.name));
      return { ...s, files: [...s.files, ...fresh] };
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
          Upload PDF drawings for RFI analysis.{" "}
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
          <p className="text-[10px] text-emerald-600">These files from your existing project will be included automatically.</p>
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
          <p className="text-xs text-amber-700">Upload at least one PDF drawing to proceed with RFI analysis.</p>
        </div>
      )}

      <div className="mt-8 flex justify-between">
        <button onClick={() => setState(s => ({ ...s, step: 1 }))}
          className="flex items-center gap-2 px-6 py-3 text-gray-500 hover:text-[#0a200a] text-sm font-medium transition-colors">
          <ChevronLeft size={16} /> Back
        </button>
        <button disabled={!canContinue} onClick={onAnalyse}
          className="flex items-center gap-2 px-8 py-3 bg-[#C9A84C] text-[#0a200a] rounded-lg font-bold text-sm hover:bg-[#C9A84C]/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm">
          <Cpu size={16} /> Generate RFIs
        </button>
      </div>
    </div>
  );
}

function Step3Analysis({ state }: { state: WizardState }) {
  const msgs = [
    "Uploading drawing files...", "Reading architectural sheets...",
    "Analyzing millwork details...", "Checking for missing views...",
    "Identifying dimension conflicts...", "Reviewing material specs...",
    "Detecting coordination gaps...", "Determining directed-to assignments...",
    "Generating RFI questions...", "Finalizing RFI log...",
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
        <MessageSquareWarning size={36} className="text-[#C9A84C]" />
        <div className="absolute inset-0 rounded-full border-2 border-[#C9A84C]/30 animate-ping" />
      </div>
      <h2 className="text-2xl font-bold text-[#0a200a] mb-2">Generating RFI Log</h2>
      <p className="text-gray-500 text-sm mb-8">AI is deeply reviewing your drawings, identifying missing details, dimension conflicts, and coordination gaps.</p>
      <div className="w-full bg-gray-200 rounded-full h-3 mb-4 overflow-hidden">
        <div className="h-full bg-gradient-to-r from-[#0a200a] to-[#C9A84C] rounded-full transition-all duration-500"
          style={{ width: `${Math.max(state.progress, 3)}%` }} />
      </div>
      <p className="text-sm font-medium text-[#0a200a]">{msg}</p>
      <p className="text-xs text-gray-400 mt-1">{state.progress}% complete</p>
    </div>
  );
}

function RfiSummaryCards({ meta }: { meta: RfiMeta }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
      <div className="bg-white rounded-xl border border-gray-100 p-4 text-center">
        <p className="text-2xl font-black text-[#0a200a]">{meta.total_rfis}</p>
        <p className="text-xs text-gray-500 mt-1">Total RFIs</p>
      </div>
      <div className="bg-red-50 rounded-xl border border-red-200 p-4 text-center">
        <p className="text-2xl font-black text-red-700">{meta.critical_count}</p>
        <p className="text-xs text-red-600 mt-1">Critical</p>
      </div>
      <div className="bg-orange-50 rounded-xl border border-orange-200 p-4 text-center">
        <p className="text-2xl font-black text-orange-700">{meta.high_count}</p>
        <p className="text-xs text-orange-600 mt-1">High</p>
      </div>
      <div className="bg-amber-50 rounded-xl border border-amber-200 p-4 text-center">
        <p className="text-2xl font-black text-amber-700">{meta.medium_count}</p>
        <p className="text-xs text-amber-600 mt-1">Medium</p>
      </div>
      <div className="bg-blue-50 rounded-xl border border-blue-200 p-4 text-center">
        <p className="text-2xl font-black text-blue-700">{meta.low_count}</p>
        <p className="text-xs text-blue-600 mt-1">Low</p>
      </div>
    </div>
  );
}

function RfiItemCard({ item }: { item: RfiItem }) {
  const [expanded, setExpanded] = useState(false);
  const scopeColor = SCOPE_CATEGORY_COLORS[item.scope_category] || "#374151";
  const priCfg = PRIORITY_CONFIG[item.priority] || PRIORITY_CONFIG.Medium;
  const dirCfg = DIRECTED_CONFIG[item.directed_to] || DIRECTED_CONFIG.Architect;

  return (
    <div className="border border-gray-200 rounded-xl bg-white overflow-hidden hover:shadow-sm transition-shadow">
      <div className="flex items-start gap-3 p-4 cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <div className="w-1.5 self-stretch rounded-full shrink-0" style={{ backgroundColor: scopeColor }} />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <p className="text-sm font-semibold text-[#0a200a]">{item.id} — {item.subject}</p>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${priCfg.bg} ${priCfg.border} ${priCfg.color}`}>
                {item.priority}
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${dirCfg.bg} ${dirCfg.border} ${dirCfg.color}`}>
                {item.directed_to}
              </span>
            </div>
          </div>
          <p className="text-xs text-gray-500 line-clamp-2">{item.description}</p>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <span className="text-[10px] px-1.5 py-0.5 rounded text-white font-medium" style={{ backgroundColor: scopeColor }}>
              {item.scope_category}
            </span>
            <span className="text-[10px] text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded">{item.issue_type}</span>
            {item.sheet_ref && <span className="text-[10px] text-gray-400">Sheet: {item.sheet_ref}</span>}
            {item.location && <span className="text-[10px] text-gray-400">Location: {item.location}</span>}
          </div>
        </div>
        <ChevronDown size={14} className={`text-gray-300 transition-transform mt-1 ${expanded ? "rotate-180" : ""}`} />
      </div>

      {expanded && (
        <div className="px-4 pb-4 border-t border-gray-100 pt-3 space-y-3">
          <div className="bg-violet-50 border border-violet-200 rounded-lg p-3">
            <p className="text-[10px] font-bold text-violet-700 uppercase tracking-widest mb-1">Suggested Question</p>
            <p className="text-xs text-violet-900 italic">"{item.suggested_question}"</p>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">
              Why directed to {item.directed_to}
            </p>
            <p className="text-xs text-gray-700">{item.why_directed_to}</p>
          </div>

          {item.impact_if_unresolved && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-[10px] font-bold text-red-700 uppercase tracking-widest mb-1">Impact if Unresolved</p>
              <p className="text-xs text-red-800">{item.impact_if_unresolved}</p>
            </div>
          )}

          <div className="flex flex-wrap gap-3 text-[10px] text-gray-400">
            {item.detail_ref && <span>Detail: {item.detail_ref}</span>}
            {item.related_spec_section && <span>Spec: {item.related_spec_section}</span>}
          </div>
        </div>
      )}
    </div>
  );
}

function DirectedToSummary({ meta }: { meta: RfiMeta }) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-5">
      <h3 className="text-sm font-bold text-[#0a200a] uppercase tracking-widest mb-3 flex items-center gap-2">
        <ArrowUpRight size={14} className="text-[#C9A84C]" /> Directed To Summary
      </h3>
      <div className="space-y-2">
        {Object.entries(meta.by_directed_to).map(([party, count]) => {
          const cfg = DIRECTED_CONFIG[party] || DIRECTED_CONFIG.Architect;
          const pct = meta.total_rfis > 0 ? Math.round((count / meta.total_rfis) * 100) : 0;
          return (
            <div key={party}>
              <div className="flex items-center justify-between mb-1">
                <span className={`text-xs font-medium ${cfg.color}`}>{party}</span>
                <span className="text-xs text-gray-400">{count} ({pct}%)</span>
              </div>
              <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div className={`h-full ${cfg.bg} rounded-full transition-all`} style={{ width: `${pct}%`, backgroundColor: cfg.color.includes("violet") ? "#7C3AED" : cfg.color.includes("orange") ? "#EA580C" : cfg.color.includes("blue") ? "#2563EB" : cfg.color.includes("emerald") ? "#16A34A" : "#EC4899" }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ScopeCategoryLegend({ meta }: { meta: RfiMeta }) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-5">
      <h3 className="text-sm font-bold text-[#0a200a] uppercase tracking-widest mb-3 flex items-center gap-2">
        <BarChart3 size={14} className="text-[#C9A84C]" /> By Scope Category
      </h3>
      <div className="space-y-1.5">
        {Object.entries(meta.by_scope).map(([scope, count]) => (
          <div key={scope} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: SCOPE_CATEGORY_COLORS[scope] || "#374151" }} />
            <span className="text-xs text-gray-600 flex-1 truncate">{scope}</span>
            <span className="text-xs font-semibold text-[#0a200a]">{count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Step4Results({ state, onDownload, downloading }: {
  state: WizardState;
  onDownload: (type: "pdf" | "excel") => void;
  downloading: Record<string, boolean>;
}) {
  const [activeTab, setActiveTab] = useState<"all" | "by-scope" | "by-directed">("all");
  const [filterPriority, setFilterPriority] = useState<string>("all");
  const [filterDirected, setFilterDirected] = useState<string>("all");
  const [filterScope, setFilterScope] = useState<string>("all");

  const filteredItems = state.items.filter(item => {
    if (filterPriority !== "all" && item.priority !== filterPriority) return false;
    if (filterDirected !== "all" && item.directed_to !== filterDirected) return false;
    if (filterScope !== "all" && item.scope_category !== filterScope) return false;
    return true;
  });

  const scopeCategories = [...new Set(state.items.map(i => i.scope_category))].sort();
  const directedParties = [...new Set(state.items.map(i => i.directed_to))].sort();

  const groupedByScope = scopeCategories.reduce((acc, scope) => {
    acc[scope] = filteredItems.filter(i => i.scope_category === scope);
    return acc;
  }, {} as Record<string, RfiItem[]>);

  const groupedByDirected = directedParties.reduce((acc, party) => {
    acc[party] = filteredItems.filter(i => i.directed_to === party);
    return acc;
  }, {} as Record<string, RfiItem[]>);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-[#0a200a]">RFI Log Results</h2>
          <p className="text-sm text-gray-500">
            {state.meta.total_rfis} RFIs generated from {state.meta.sheets_reviewed.length || "all"} sheet{state.meta.sheets_reviewed.length !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => onDownload("pdf")} disabled={downloading.pdf}
            className="flex items-center gap-2 px-4 py-2 bg-[#0a200a] text-white rounded-lg text-xs font-semibold hover:bg-[#0a200a]/90 disabled:opacity-50 transition-all">
            {downloading.pdf ? <Loader2 size={14} className="animate-spin" /> : <FileDown size={14} />}
            PDF Report
          </button>
          <button onClick={() => onDownload("excel")} disabled={downloading.excel}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-all">
            {downloading.excel ? <Loader2 size={14} className="animate-spin" /> : <FileSpreadsheet size={14} />}
            Excel Export
          </button>
        </div>
      </div>

      <RfiSummaryCards meta={state.meta} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <DirectedToSummary meta={state.meta} />
        <ScopeCategoryLegend meta={state.meta} />
      </div>

      <div className="flex gap-2 mb-4 border-b border-gray-200 pb-2">
        {(["all", "by-scope", "by-directed"] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-t-lg transition-colors
              ${activeTab === tab ? "bg-[#0a200a] text-white" : "text-gray-400 hover:text-[#0a200a]"}`}>
            {tab === "all" ? "All RFIs" : tab === "by-scope" ? "By Scope" : "By Directed To"}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <select className="text-xs border border-gray-200 rounded-lg px-3 py-2 bg-white" value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
          <option value="all">All Priorities</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <select className="text-xs border border-gray-200 rounded-lg px-3 py-2 bg-white" value={filterDirected} onChange={e => setFilterDirected(e.target.value)}>
          <option value="all">All Parties</option>
          {directedParties.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="text-xs border border-gray-200 rounded-lg px-3 py-2 bg-white" value={filterScope} onChange={e => setFilterScope(e.target.value)}>
          <option value="all">All Scope Categories</option>
          {scopeCategories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        {(filterPriority !== "all" || filterDirected !== "all" || filterScope !== "all") && (
          <button onClick={() => { setFilterPriority("all"); setFilterDirected("all"); setFilterScope("all"); }}
            className="text-xs text-red-500 hover:text-red-700 font-medium px-2">
            Clear Filters
          </button>
        )}
        <span className="text-xs text-gray-400 self-center ml-auto">
          Showing {filteredItems.length} of {state.items.length}
        </span>
      </div>

      <div className="space-y-3">
        {activeTab === "all" && filteredItems.map(item => <RfiItemCard key={item.id} item={item} />)}

        {activeTab === "by-scope" && Object.entries(groupedByScope).filter(([, items]) => items.length > 0).map(([scope, items]) => (
          <div key={scope}>
            <div className="flex items-center gap-2 mb-2 mt-4 first:mt-0">
              <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: SCOPE_CATEGORY_COLORS[scope] || "#374151" }} />
              <h3 className="text-sm font-bold text-[#0a200a]">{scope}</h3>
              <span className="text-[10px] text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{items.length}</span>
            </div>
            {items.map(item => <RfiItemCard key={item.id} item={item} />)}
          </div>
        ))}

        {activeTab === "by-directed" && Object.entries(groupedByDirected).filter(([, items]) => items.length > 0).map(([party, items]) => {
          const cfg = DIRECTED_CONFIG[party] || DIRECTED_CONFIG.Architect;
          return (
            <div key={party}>
              <div className="flex items-center gap-2 mb-2 mt-4 first:mt-0">
                <ArrowUpRight size={14} className={cfg.color} />
                <h3 className="text-sm font-bold text-[#0a200a]">{party}</h3>
                <span className="text-[10px] text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{items.length}</span>
              </div>
              {items.map(item => <RfiItemCard key={item.id} item={item} />)}
            </div>
          );
        })}

        {filteredItems.length === 0 && (
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-8 text-center">
            <Search size={24} className="text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-gray-500">No RFIs match your filters</p>
            <p className="text-xs text-gray-400 mt-1">Try adjusting your filter criteria</p>
          </div>
        )}
      </div>

      <TrainingUpload
        serviceType="rfi"
        projectName={state.projectInfo?.project_name}
        originalResult={{ items: state.items, meta: state.meta }}
      />
    </div>
  );
}

export default function RfiLog() {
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
      if (state.projectInfo.user_prompt) {
        fd.append("user_prompt", state.projectInfo.user_prompt);
      }
      if (state.projectInfo.scope_inclusions.length > 0) {
        fd.append("scope_inclusions", JSON.stringify(state.projectInfo.scope_inclusions));
      }
      if (state.projectInfo.scope_exclusions) {
        fd.append("scope_exclusions", state.projectInfo.scope_exclusions);
      }
      if (state.projectInfo.linked_project_id) {
        fd.append("linked_project_id", String(state.projectInfo.linked_project_id));
      }
      state.files.forEach(f => fd.append("files", f));

      const res = await fetch(`${BASE_URL}/api/rfi/analyse`, { method: "POST", body: fd, credentials: "include" });
      const { jobId, error } = await res.json();
      if (!res.ok || error) throw new Error(error || "Failed to start");

      setState(s => ({ ...s, jobId, progress: 5, currentStep: "Job queued..." }));

      pollRef.current = setInterval(async () => {
        try {
          const r = await fetch(`${BASE_URL}/api/rfi/status/${jobId}`, { credentials: "include" });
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

  const handleDownload = async (type: "pdf" | "excel") => {
    setDownloading(d => ({ ...d, [type]: true }));
    try {
      const endpoint = type === "pdf" ? "download-pdf" : "download-excel";
      const res = await fetch(`${BASE_URL}/api/rfi/${endpoint}`, {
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
      const name = (state.projectInfo.project_name || "RFI_Log").replace(/[^a-zA-Z0-9]/g, "_");
      a.download = `RFI_Log_${name}.${type === "pdf" ? "pdf" : "xlsx"}`;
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
            {[["Estimator", "/"], ["Takeoff", "/takeoff"], ["Scope", "/scope-of-work"], ["RFI Log", "/rfi-log"], ["Learn", "/learn"]].map(([label, path]) => (
              <button key={label} onClick={() => navigate(path)}
                className={`text-xs font-semibold uppercase tracking-widest transition-colors
                  ${path === "/rfi-log" ? "text-[#C9A84C]" : "text-gray-400 hover:text-white"}`}>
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
              <MessageSquareWarning size={13} className="text-[#C9A84C]" />
              <span className="text-[#C9A84C] text-xs font-semibold uppercase tracking-wider">AI-Powered RFI Engine</span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-black text-white mb-4 leading-tight">
              RFI Log<br />
              <span className="text-[#C9A84C]">Generator</span>
            </h1>
            <p className="text-gray-300 text-lg mb-8 max-w-xl mx-auto leading-relaxed">
              Upload architectural drawings and get a comprehensive RFI log with missing details, dimension conflicts, and scope ambiguities — segregated by scope category and directed to the right party.
            </p>
            <div className="flex flex-wrap justify-center gap-3 mb-2">
              {["Missing Views Detection", "Dimension Conflicts", "Scope-Segregated RFIs", "Directed-To Recommendations", "PDF & Excel Export"].map(b => (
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
          {state.step === 4 && <Step4Results state={state} onDownload={handleDownload} downloading={downloading} />}
        </div>
      </div>
    </div>
  );
}
