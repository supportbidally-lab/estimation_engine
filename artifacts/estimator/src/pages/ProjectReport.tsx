import { useState, useCallback, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { TrainingUpload } from "@/components/TrainingUpload";
import {
  Upload, FileText, Cpu, Download, ChevronRight,
  ChevronLeft, CheckCircle2, AlertCircle, Loader2,
  BarChart3, X, Building2, User,
  AlertTriangle, FileDown,
  Search, HelpCircle, FileSpreadsheet,
  CalendarDays, MapPin, Ruler, Hash, Zap, Link2,
  ChevronDown, Shield, Wrench, Clock, ClipboardList,
  Layers, Eye, AlertOctagon, Settings, Hammer, TrendingUp
} from "lucide-react";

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

interface RiskFlag {
  category: string;
  description: string;
  severity: string;
  sheet_ref: string;
  location: string;
  recommendation: string;
}

interface RoomReport {
  room_name: string;
  room_number: string;
  function: string;
  scope_summary: string;
  sheets_covering: string[];
  elevation_status: string;
  detail_status: string;
  finish_specified: string;
  hardware_specified: string;
  complexity: string;
  risk_flags: string[];
  clarifications: string[];
}

interface ClarificationItem {
  id: string;
  question: string;
  directed_to: string;
  sheet_ref: string;
  item_ref: string;
  priority: string;
}

interface ReportMeta {
  project_name: string;
  architect: string;
  gc_name: string;
  date_prepared: string;
  total_sheets: number;
  total_rooms: number;
  total_risks: number;
  total_clarifications: number;
  drawing_completeness_pct: number;
  scope_clarity_pct: number;
  risk_level: string;
  complexity: string;
}

interface WizardState {
  step: 1 | 2 | 3 | 4;
  projectInfo: ProjectInfo;
  files: File[];
  linkedFiles: { name: string; type: string; size?: number }[];
  jobId: string;
  report: any;
  meta: ReportMeta;
  progress: number;
  currentStep: string;
  error: string;
}

const emptyMeta: ReportMeta = {
  project_name: "", architect: "", gc_name: "", date_prepared: "",
  total_sheets: 0, total_rooms: 0, total_risks: 0, total_clarifications: 0,
  drawing_completeness_pct: 0, scope_clarity_pct: 0, risk_level: "", complexity: "",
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
  files: [], linkedFiles: [], jobId: "", report: null, meta: emptyMeta,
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

const RISK_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  Critical: { bg: "bg-red-50", border: "border-red-200", text: "text-red-700" },
  High: { bg: "bg-orange-50", border: "border-orange-200", text: "text-orange-700" },
  Medium: { bg: "bg-amber-50", border: "border-amber-200", text: "text-amber-700" },
  Low: { bg: "bg-emerald-50", border: "border-emerald-200", text: "text-emerald-700" },
};

const COMPLEXITY_COLORS: Record<string, string> = {
  "Simple": "text-emerald-700 bg-emerald-50 border-emerald-200",
  "Medium": "text-amber-700 bg-amber-50 border-amber-200",
  "Complex": "text-orange-700 bg-orange-50 border-orange-200",
  "High Custom": "text-red-700 bg-red-50 border-red-200",
};

const STATUS_COLORS: Record<string, string> = {
  Available: "text-emerald-700 bg-emerald-50",
  Partial: "text-amber-700 bg-amber-50",
  Missing: "text-red-700 bg-red-50",
  Yes: "text-emerald-700 bg-emerald-50",
  No: "text-red-700 bg-red-50",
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
  const labels = ["Project Info", "Upload Drawings", "AI Analysis", "Report"];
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
    if (!id) { setState(s => ({ ...s, projectInfo: { ...INITIAL_PROJECT_INFO }, linkedFiles: [] })); return; }
    const proj = projects.find(p => p.id === id);
    if (!proj) return;
    const info = proj.projectInfoData || {};
    const linked = Array.isArray(proj.uploadedFiles) ? proj.uploadedFiles : [];
    setState(s => ({
      ...s, linkedFiles: linked,
      projectInfo: {
        ...INITIAL_PROJECT_INFO, project_name: proj.projectName || "", client_name: proj.clientCompany || "",
        linked_project_id: proj.id, project_type: info.project_type || "", building_type: info.building_type || "",
        awi_grade: info.awi_grade || "Premium", architect_name: info.architect_name || "",
        general_contractor: info.general_contractor || "", project_address: info.project_address || "",
        square_footage: info.square_footage || "", num_floors: info.num_floors || "",
        drawing_scale: info.drawing_scale || "", scope_inclusions: Array.isArray(info.scope_inclusions) ? info.scope_inclusions : [],
        scope_exclusions: info.scope_exclusions || "", notes: info.notes || "", bid_date: info.bid_date || "",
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
        <p className="text-gray-500 mt-1 text-sm">Provide project details for the most comprehensive intelligence report</p>
      </div>

      {projects.length > 0 && (
        <div className="mb-6 bg-[#0a200a]/5 border border-[#0a200a]/10 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Search size={14} className="text-[#C9A84C]" />
            <span className="text-xs font-semibold text-[#0a200a] uppercase tracking-widest">Load from Existing Project</span>
          </div>
          <select className={inputCls} onChange={handleProjectSelect} defaultValue="">
            <option value="">Select a project...</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.projectName}{p.clientCompany ? ` — ${p.clientCompany}` : ""}{p.refNum ? ` (${p.refNum})` : ""}</option>)}
          </select>
        </div>
      )}

      <SectionDivider title="Essential Details" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
        <div className="sm:col-span-2">
          <FieldLabel required>Project Name</FieldLabel>
          <input className={inputCls} value={projectInfo.project_name} onChange={set("project_name")} placeholder="Enter project name" />
        </div>
        <div><FieldLabel>Client / Company</FieldLabel><input className={inputCls} value={projectInfo.client_name} onChange={set("client_name")} placeholder="Client company name" /></div>
        <div><FieldLabel>AWI Grade</FieldLabel><select className={inputCls} value={projectInfo.awi_grade} onChange={set("awi_grade")}>{AWI_GRADES.map(g => <option key={g} value={g}>{g}</option>)}</select></div>
        <div><FieldLabel>Project Type</FieldLabel><select className={inputCls} value={projectInfo.project_type} onChange={set("project_type")}><option value="">Select type...</option>{PROJECT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
        <div><FieldLabel>Building Type</FieldLabel><select className={inputCls} value={projectInfo.building_type} onChange={set("building_type")}><option value="">Select building type...</option>{BUILDING_TYPES.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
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
          <ChevronDown size={14} className={`transition-transform ${showOptional ? "rotate-180" : ""}`} /> Optional Details
        </button>
        {showOptional && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-100">
            <div><FieldLabel>Architect</FieldLabel><input className={inputCls} value={projectInfo.architect_name} onChange={set("architect_name")} placeholder="Architect firm name" /></div>
            <div><FieldLabel>General Contractor</FieldLabel><input className={inputCls} value={projectInfo.general_contractor} onChange={set("general_contractor")} placeholder="GC name" /></div>
            <div><FieldLabel>Bid Date</FieldLabel><input type="date" className={inputCls} value={projectInfo.bid_date} onChange={set("bid_date")} /></div>
            <div><FieldLabel>Project Address</FieldLabel><input className={inputCls} value={projectInfo.project_address} onChange={set("project_address")} placeholder="City, State" /></div>
            <div><FieldLabel>Square Footage</FieldLabel><input className={inputCls} value={projectInfo.square_footage} onChange={set("square_footage")} placeholder="e.g. 45,000" /></div>
            <div><FieldLabel>Number of Floors</FieldLabel><input className={inputCls} value={projectInfo.num_floors} onChange={set("num_floors")} placeholder="e.g. 3" /></div>
            <div><FieldLabel>Drawing Scale</FieldLabel><input className={inputCls} value={projectInfo.drawing_scale} onChange={set("drawing_scale")} placeholder="e.g. 1/4&quot; = 1'-0&quot;" /></div>
            <div className="sm:col-span-2"><FieldLabel>Notes</FieldLabel><textarea className={inputCls} rows={2} value={projectInfo.notes} onChange={set("notes")} placeholder="Any special notes..." /></div>
            <div className="sm:col-span-2">
              <FieldLabel>AI Prompt — Custom Instructions</FieldLabel>
              <textarea className={inputCls} rows={2} value={projectInfo.user_prompt} onChange={set("user_prompt")}
                placeholder="Guide the AI: e.g. 'Evaluate constructability of curved millwork elements', 'Focus risk analysis on the lobby and reception area'..." />
              <p className="text-xs text-gray-400 mt-1">Optional — steer the AI's analysis toward specific concerns or areas</p>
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
  const onDrop = useCallback((e: React.DragEvent) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }, []);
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
        <p className="text-gray-500 mt-1 text-sm">Upload the complete drawing set for comprehensive analysis. More sheets = more intelligence.</p>
      </div>

      {hasLinked && (
        <div className="mb-6 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Link2 size={14} className="text-emerald-600" />
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Files from Linked Project ({state.linkedFiles.length})</span>
          </div>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {state.linkedFiles.map(f => (
              <span key={f.name} className="inline-flex items-center gap-1 px-2 py-1 text-[10px] bg-white text-emerald-700 border border-emerald-200 rounded font-medium">
                <FileText size={10} /> {f.name}
              </span>
            ))}
          </div>
          <p className="text-[10px] text-emerald-600">These files will be included automatically.</p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div className="border border-[#0a200a]/20 rounded-xl p-4 bg-[#0a200a]/[0.02]">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-5 h-5 rounded-full bg-[#0a200a] flex items-center justify-center"><span className="text-white text-[9px] font-black">!</span></div>
            <span className="text-xs font-bold text-[#0a200a] uppercase tracking-wider">Essential Drawings</span>
          </div>
          <ul className="space-y-2">
            {ESSENTIAL_FILE_TYPES.map(ft => (
              <li key={ft.label} className="flex items-start gap-2">
                <CheckCircle2 size={13} className="text-[#0a200a] mt-0.5 shrink-0" />
                <div><p className="text-xs font-semibold text-[#0a200a]">{ft.label}</p><p className="text-[10px] text-gray-400">{ft.desc}</p></div>
              </li>
            ))}
          </ul>
        </div>
        <div className="border border-gray-200 rounded-xl p-4 bg-gray-50/50">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-5 h-5 rounded-full bg-gray-300 flex items-center justify-center"><span className="text-white text-[9px] font-black">+</span></div>
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Recommended</span>
          </div>
          <ul className="space-y-2">
            {RECOMMENDED_FILE_TYPES.map(ft => (
              <li key={ft.label} className="flex items-start gap-2">
                <div className="w-3 h-3 rounded-full border border-gray-300 mt-0.5 shrink-0" />
                <div><p className="text-xs font-medium text-gray-600">{ft.label}</p><p className="text-[10px] text-gray-400">{ft.desc}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${dragging ? "border-[#C9A84C] bg-[#C9A84C]/5" : "border-gray-200 hover:border-[#0a200a]/40 hover:bg-gray-50"}`}>
        <input ref={inputRef} type="file" accept=".pdf" multiple hidden onChange={e => e.target.files && addFiles(e.target.files)} />
        <div className="flex flex-col items-center gap-3">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${dragging ? "bg-[#C9A84C]/20" : "bg-gray-100"}`}>
            <Upload size={22} className={dragging ? "text-[#C9A84C]" : "text-gray-400"} />
          </div>
          <div><p className="font-semibold text-[#0a200a] text-sm">Drag & drop PDFs here</p><p className="text-gray-400 text-xs mt-0.5">or click to browse — multiple files supported</p></div>
          <span className="px-3 py-1 bg-[#0a200a] text-white text-xs rounded-full font-medium">Select Files</span>
        </div>
      </div>

      {state.files.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#0a200a] uppercase tracking-widest">{state.files.length} file{state.files.length > 1 ? "s" : ""} selected</p>
            <p className="text-xs text-gray-400">{(totalSize / 1024 / 1024).toFixed(1)} MB total</p>
          </div>
          {state.files.map(f => (
            <div key={f.name} className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3 border border-gray-100">
              <div className="flex items-center gap-3"><FileText size={16} className="text-[#C9A84C]" /><span className="text-sm text-[#0a200a] font-medium truncate max-w-[280px]">{f.name}</span></div>
              <div className="flex items-center gap-3"><span className="text-xs text-gray-400">{(f.size / 1024 / 1024).toFixed(1)} MB</span>
                <button onClick={e => { e.stopPropagation(); removeFile(f.name); }} className="text-gray-300 hover:text-red-400 transition-colors"><X size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!canContinue && (
        <div className="mt-4 bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-center gap-2">
          <AlertTriangle size={14} className="text-amber-500 shrink-0" />
          <p className="text-xs text-amber-700">Upload at least one PDF drawing to generate the intelligence report.</p>
        </div>
      )}

      <div className="mt-8 flex justify-between">
        <button onClick={() => setState(s => ({ ...s, step: 1 }))} className="flex items-center gap-2 px-6 py-3 text-gray-500 hover:text-[#0a200a] text-sm font-medium transition-colors"><ChevronLeft size={16} /> Back</button>
        <button disabled={!canContinue} onClick={onAnalyse}
          className="flex items-center gap-2 px-8 py-3 bg-[#C9A84C] text-[#0a200a] rounded-lg font-bold text-sm hover:bg-[#C9A84C]/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm">
          <Cpu size={16} /> Generate Report
        </button>
      </div>
    </div>
  );
}

function Step3Analysis({ state }: { state: WizardState }) {
  const msgs = [
    "Uploading drawing files...", "Extracting project identity...",
    "Analyzing millwork scope...", "Rating scope complexity...",
    "Evaluating drawing quality...", "Identifying design risks...",
    "Detecting coordination conflicts...", "Reviewing specifications...",
    "Building room-by-room reports...", "Estimating effort & timeline...",
    "Generating clarification list...", "Composing executive summary...",
    "Finalizing intelligence report...",
  ];
  const idx = Math.floor((state.progress / 100) * msgs.length);
  const msg = state.currentStep || msgs[Math.min(idx, msgs.length - 1)];

  if (state.error) {
    return (
      <div className="max-w-md mx-auto text-center">
        <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4"><AlertCircle size={30} className="text-red-500" /></div>
        <h2 className="text-xl font-bold text-[#0a200a] mb-2">Analysis Failed</h2>
        <p className="text-gray-500 text-sm mb-6">{state.error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto text-center">
      <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-[#0a200a] mb-6 relative">
        <BarChart3 size={36} className="text-[#C9A84C]" />
        <div className="absolute inset-0 rounded-full border-2 border-[#C9A84C]/30 animate-ping" />
      </div>
      <h2 className="text-2xl font-bold text-[#0a200a] mb-2">Generating Intelligence Report</h2>
      <p className="text-gray-500 text-sm mb-8">AI is performing a comprehensive 10-section analysis of your drawings — scope, risks, specs, coordination, timeline, and more.</p>
      <div className="w-full bg-gray-200 rounded-full h-3 mb-4 overflow-hidden">
        <div className="h-full bg-gradient-to-r from-[#0a200a] to-[#C9A84C] rounded-full transition-all duration-500" style={{ width: `${Math.max(state.progress, 3)}%` }} />
      </div>
      <p className="text-sm font-medium text-[#0a200a]">{msg}</p>
      <p className="text-xs text-gray-400 mt-1">{state.progress}% complete</p>
    </div>
  );
}

function ScoreCard({ label, value, unit, color }: { label: string; value: number | string; unit?: string; color: string }) {
  return (
    <div className={`rounded-xl border p-4 text-center ${color}`}>
      <p className="text-2xl font-black">{value}{unit}</p>
      <p className="text-xs mt-1 opacity-80">{label}</p>
    </div>
  );
}

function RiskCard({ risk }: { risk: RiskFlag }) {
  const cfg = RISK_COLORS[risk.severity] || RISK_COLORS.Medium;
  return (
    <div className={`border rounded-xl p-3 ${cfg.bg} ${cfg.border}`}>
      <div className="flex items-start justify-between gap-2 mb-1">
        <p className={`text-xs font-semibold ${cfg.text}`}>{risk.description}</p>
        <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${cfg.bg} ${cfg.border} ${cfg.text}`}>{risk.severity}</span>
      </div>
      {risk.recommendation && <p className="text-[10px] text-gray-600 mt-1">Recommendation: {risk.recommendation}</p>}
      <div className="flex gap-3 mt-1 text-[10px] text-gray-400">
        {risk.sheet_ref && <span>Sheet: {risk.sheet_ref}</span>}
        {risk.location && <span>Location: {risk.location}</span>}
      </div>
    </div>
  );
}

function RoomCard({ room }: { room: RoomReport }) {
  const [expanded, setExpanded] = useState(false);
  const compCls = COMPLEXITY_COLORS[room.complexity] || COMPLEXITY_COLORS.Medium;
  return (
    <div className="border border-gray-200 rounded-xl bg-white overflow-hidden">
      <div className="p-3 cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-[#0a200a]">{room.room_name} {room.room_number && `(${room.room_number})`}</p>
            <p className="text-[10px] text-gray-400">{room.function}</p>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${compCls}`}>{room.complexity}</span>
            <ChevronDown size={14} className={`text-gray-300 transition-transform ${expanded ? "rotate-180" : ""}`} />
          </div>
        </div>
        <p className="text-xs text-gray-500 mt-1 line-clamp-2">{room.scope_summary}</p>
        <div className="flex gap-2 mt-2 flex-wrap">
          {[["Elev", room.elevation_status], ["Detail", room.detail_status], ["Finish", room.finish_specified], ["HW", room.hardware_specified]].map(([label, val]) => {
            const cls = STATUS_COLORS[val] || "text-gray-500 bg-gray-50";
            return <span key={label} className={`text-[9px] font-semibold px-1.5 py-0.5 rounded ${cls}`}>{label}: {val}</span>;
          })}
        </div>
      </div>
      {expanded && (
        <div className="px-3 pb-3 border-t border-gray-100 pt-2 space-y-2">
          {room.risk_flags.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-2">
              <p className="text-[10px] font-bold text-red-700 uppercase mb-1">Risk Flags</p>
              {room.risk_flags.map((f, i) => <p key={i} className="text-[10px] text-red-800">• {f}</p>)}
            </div>
          )}
          {room.clarifications.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-2">
              <p className="text-[10px] font-bold text-amber-700 uppercase mb-1">Clarifications</p>
              {room.clarifications.map((c, i) => <p key={i} className="text-[10px] text-amber-800">• {c}</p>)}
            </div>
          )}
          {room.sheets_covering.length > 0 && (
            <p className="text-[10px] text-gray-400">Sheets: {room.sheets_covering.join(", ")}</p>
          )}
        </div>
      )}
    </div>
  );
}

type SectionKey = "summary" | "scope" | "quality" | "risks" | "specs" | "rooms" | "coordination" | "timeline" | "clarifications";

const SECTION_TABS: { key: SectionKey; label: string; icon: typeof BarChart3 }[] = [
  { key: "summary", label: "Executive Summary", icon: TrendingUp },
  { key: "scope", label: "Scope Intelligence", icon: Layers },
  { key: "quality", label: "Drawing Quality", icon: Eye },
  { key: "risks", label: "Risks & Flags", icon: AlertOctagon },
  { key: "specs", label: "Specifications", icon: Settings },
  { key: "rooms", label: "Room Reports", icon: Building2 },
  { key: "coordination", label: "Coordination", icon: Wrench },
  { key: "timeline", label: "Timeline", icon: Clock },
  { key: "clarifications", label: "Clarifications", icon: ClipboardList },
];

function Step4Results({ state, onDownload, downloading }: {
  state: WizardState;
  onDownload: (type: "pdf" | "excel") => void;
  downloading: Record<string, boolean>;
}) {
  const [activeSection, setActiveSection] = useState<SectionKey>("summary");
  const r = state.report;
  const m = state.meta;
  if (!r || !m) return null;

  const allRisks: RiskFlag[] = [...(r.design_risks || []), ...(r.coordination_risks || []), ...(r.constructability_risks || []), ...(r.commercial_risks || [])];

  const riskColor = m.risk_level === "Critical" ? "text-red-700 bg-red-50 border-red-200" : m.risk_level === "High" ? "text-orange-700 bg-orange-50 border-orange-200" : m.risk_level === "Medium" ? "text-amber-700 bg-amber-50 border-amber-200" : "text-emerald-700 bg-emerald-50 border-emerald-200";
  const compColor = COMPLEXITY_COLORS[m.complexity] || COMPLEXITY_COLORS.Medium;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-[#0a200a]">Project Intelligence Report</h2>
          <p className="text-sm text-gray-500">{m.project_name} — {m.date_prepared}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => onDownload("pdf")} disabled={downloading.pdf}
            className="flex items-center gap-2 px-4 py-2 bg-[#0a200a] text-white rounded-lg text-xs font-semibold hover:bg-[#0a200a]/90 disabled:opacity-50 transition-all">
            {downloading.pdf ? <Loader2 size={14} className="animate-spin" /> : <FileDown size={14} />} PDF Report
          </button>
          <button onClick={() => onDownload("excel")} disabled={downloading.excel}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-all">
            {downloading.excel ? <Loader2 size={14} className="animate-spin" /> : <FileSpreadsheet size={14} />} Excel Export
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        <ScoreCard label="Drawing Completeness" value={m.drawing_completeness_pct} unit="%" color="bg-white border-gray-200 text-[#0a200a]" />
        <ScoreCard label="Scope Clarity" value={m.scope_clarity_pct} unit="%" color="bg-white border-gray-200 text-[#0a200a]" />
        <div className={`rounded-xl border p-4 text-center ${riskColor}`}><p className="text-lg font-black">{m.risk_level}</p><p className="text-xs mt-1 opacity-80">Risk Level</p></div>
        <div className={`rounded-xl border p-4 text-center ${compColor}`}><p className="text-lg font-black">{m.complexity}</p><p className="text-xs mt-1 opacity-80">Complexity</p></div>
        <ScoreCard label="Total Risks" value={m.total_risks} color="bg-red-50 border-red-200 text-red-700" />
        <ScoreCard label="Clarifications" value={m.total_clarifications} color="bg-amber-50 border-amber-200 text-amber-700" />
      </div>

      <div className="flex gap-1 mb-4 overflow-x-auto pb-2 border-b border-gray-200">
        {SECTION_TABS.map(tab => {
          const Icon = tab.icon;
          return (
            <button key={tab.key} onClick={() => setActiveSection(tab.key)}
              className={`flex items-center gap-1.5 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider rounded-t-lg whitespace-nowrap transition-colors
                ${activeSection === tab.key ? "bg-[#0a200a] text-white" : "text-gray-400 hover:text-[#0a200a]"}`}>
              <Icon size={12} /> {tab.label}
            </button>
          );
        })}
      </div>

      <div className="space-y-4">
        {activeSection === "summary" && (
          <div>
            {r.executive_summary?.key_stats && <p className="text-sm text-gray-700 mb-4">{r.executive_summary.key_stats}</p>}
            {r.executive_summary?.top_flags?.length > 0 && (
              <div className="mb-4">
                <h3 className="text-sm font-bold text-red-700 uppercase tracking-widest mb-2 flex items-center gap-2"><AlertTriangle size={14} /> Top Flags</h3>
                <div className="space-y-2">
                  {r.executive_summary.top_flags.map((f: string, i: number) => (
                    <div key={i} className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-lg p-3">
                      <AlertTriangle size={12} className="text-red-500 mt-0.5 shrink-0" />
                      <p className="text-xs text-red-800">{f}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {r.executive_summary?.top_clarifications?.length > 0 && (
              <div className="mb-4">
                <h3 className="text-sm font-bold text-amber-700 uppercase tracking-widest mb-2 flex items-center gap-2"><HelpCircle size={14} /> Top Clarifications</h3>
                <div className="space-y-2">
                  {r.executive_summary.top_clarifications.map((c: string, i: number) => (
                    <div key={i} className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg p-3">
                      <HelpCircle size={12} className="text-amber-500 mt-0.5 shrink-0" />
                      <p className="text-xs text-amber-800">{c}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {r.executive_summary?.recommended_next_steps?.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-emerald-700 uppercase tracking-widest mb-2 flex items-center gap-2"><CheckCircle2 size={14} /> Recommended Next Steps</h3>
                <div className="space-y-2">
                  {r.executive_summary.recommended_next_steps.map((s: string, i: number) => (
                    <div key={i} className="flex items-start gap-2 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                      <ChevronRight size={12} className="text-emerald-500 mt-0.5 shrink-0" />
                      <p className="text-xs text-emerald-800">{s}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeSection === "scope" && (
          <div>
            {r.scope_overview?.summary && <p className="text-sm text-gray-700 mb-4">{r.scope_overview.summary}</p>}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
              {[["Casework LF", r.scope_overview?.estimated_casework_lf], ["Cabinet Count", r.scope_overview?.total_cabinet_count],
                ["Countertop SF", r.scope_overview?.total_countertop_sf], ["Trim LF", r.scope_overview?.total_trim_lf],
                ["Paneling SF", r.scope_overview?.total_paneling_sf]].filter(([,v]) => v).map(([label, val]) => (
                <div key={label as string} className="bg-white border border-gray-200 rounded-xl p-3 text-center">
                  <p className="text-lg font-black text-[#0a200a]">{val}</p>
                  <p className="text-[10px] text-gray-500">{label}</p>
                </div>
              ))}
            </div>
            {r.zone_scopes?.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-[#0a200a] uppercase tracking-widest mb-2">Scope by Zone</h3>
                <div className="space-y-2">
                  {r.zone_scopes.map((z: any, i: number) => (
                    <div key={i} className="border border-gray-200 rounded-xl p-3 bg-white">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-[#0a200a]">{z.zone_name} — {z.floor}</p>
                        <span className="text-[10px] text-gray-400">{z.item_count} items | {z.complexity}</span>
                      </div>
                      <p className="text-[10px] text-gray-500 mt-1">{z.scope_summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeSection === "quality" && (
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              <div className="bg-white border border-gray-200 rounded-xl p-3 text-center">
                <p className="text-sm font-semibold text-[#0a200a]">{r.drawing_completeness?.finish_schedule_status || "—"}</p>
                <p className="text-[10px] text-gray-500">Finish Schedule</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-3 text-center">
                <p className="text-sm font-semibold text-[#0a200a]">{r.drawing_completeness?.hardware_schedule_status || "—"}</p>
                <p className="text-[10px] text-gray-500">Hardware Schedule</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-3 text-center">
                <p className="text-sm font-semibold text-[#0a200a]">{r.drawing_completeness?.specifications_status || "—"}</p>
                <p className="text-[10px] text-gray-500">Specifications</p>
              </div>
            </div>
            {[["Missing Dimensions", r.drawing_completeness?.missing_dimensions], ["Missing Details", r.drawing_completeness?.missing_details],
              ["Missing Elevations", r.drawing_completeness?.missing_elevations], ["Dimension Conflicts", r.drawing_consistency?.dimension_conflicts],
              ["Material Conflicts", r.drawing_consistency?.material_conflicts]].map(([label, items]) => {
              const arr = items as string[] || [];
              if (arr.length === 0) return null;
              return (
                <div key={label as string} className="mb-3">
                  <h4 className="text-xs font-bold text-red-700 uppercase mb-1">{label} ({arr.length})</h4>
                  <div className="space-y-1">{arr.map((item: string, i: number) => <p key={i} className="text-[10px] text-gray-600 bg-red-50 border border-red-100 rounded px-2 py-1">• {item}</p>)}</div>
                </div>
              );
            })}
          </div>
        )}

        {activeSection === "risks" && (
          <div>
            {[["Design Risks", r.design_risks], ["Coordination Risks", r.coordination_risks],
              ["Constructability Risks", r.constructability_risks], ["Commercial Risks", r.commercial_risks]].map(([label, risks]) => {
              const arr = risks as RiskFlag[] || [];
              if (arr.length === 0) return null;
              return (
                <div key={label as string} className="mb-6">
                  <h3 className="text-sm font-bold text-[#0a200a] uppercase tracking-widest mb-2 flex items-center gap-2">
                    <Shield size={14} className="text-[#C9A84C]" /> {label} ({arr.length})
                  </h3>
                  <div className="space-y-2">{arr.map((risk: RiskFlag, i: number) => <RiskCard key={i} risk={risk} />)}</div>
                </div>
              );
            })}
          </div>
        )}

        {activeSection === "specs" && (
          <div>
            {r.spec_review?.awi_grade && (
              <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
                <p className="text-xs font-bold text-[#0a200a] uppercase tracking-widest mb-1">AWI Grade</p>
                <p className="text-sm text-[#0a200a] font-semibold">{r.spec_review.awi_grade}</p>
              </div>
            )}
            {r.spec_review?.materials?.length > 0 && (
              <div className="mb-4">
                <h3 className="text-sm font-bold text-[#0a200a] uppercase tracking-widest mb-2">Materials</h3>
                <div className="space-y-1">{r.spec_review.materials.map((mat: any, i: number) => (
                  <div key={i} className="bg-white border border-gray-100 rounded-lg px-3 py-2 text-xs"><span className="font-semibold text-[#0a200a]">{mat.item}:</span> <span className="text-gray-600">{mat.material} ({mat.spec_section})</span></div>
                ))}</div>
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              <ScoreCard label="Paint" value={r.finish_analysis?.paint_count || 0} color="bg-white border-gray-200 text-[#0a200a]" />
              <ScoreCard label="Stain" value={r.finish_analysis?.stain_count || 0} color="bg-white border-gray-200 text-[#0a200a]" />
              <ScoreCard label="Laminate" value={r.finish_analysis?.laminate_count || 0} color="bg-white border-gray-200 text-[#0a200a]" />
              <ScoreCard label="Veneer" value={r.finish_analysis?.veneer_count || 0} color="bg-white border-gray-200 text-[#0a200a]" />
            </div>
            {r.hardware_analysis?.long_lead_items?.length > 0 && (
              <div className="mb-3">
                <h4 className="text-xs font-bold text-orange-700 uppercase mb-1">Long Lead Hardware</h4>
                <div className="space-y-1">{r.hardware_analysis.long_lead_items.map((item: string, i: number) => <p key={i} className="text-[10px] text-gray-600 bg-orange-50 border border-orange-100 rounded px-2 py-1">• {item}</p>)}</div>
              </div>
            )}
          </div>
        )}

        {activeSection === "rooms" && (
          <div className="space-y-3">
            {(r.room_reports || []).map((room: RoomReport, i: number) => <RoomCard key={i} room={room} />)}
            {(!r.room_reports || r.room_reports.length === 0) && <p className="text-sm text-gray-400 text-center py-8">No room data available</p>}
          </div>
        )}

        {activeSection === "coordination" && (
          <div>
            {r.coordination_items?.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-bold text-[#0a200a] uppercase tracking-widest mb-2">Trade Coordination</h3>
                <div className="space-y-2">{r.coordination_items.map((c: any, i: number) => (
                  <div key={i} className="border border-gray-200 rounded-xl p-3 bg-white">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-[#0a200a]">[{c.trade}] {c.description}</p>
                    </div>
                    <p className="text-[10px] text-gray-500 mt-1">Location: {c.location} | Sheet: {c.sheet_ref}</p>
                    <p className="text-[10px] text-emerald-700 mt-1">Action: {c.action_required}</p>
                  </div>
                ))}</div>
              </div>
            )}
            {r.shop_drawing_reqs?.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-bold text-[#0a200a] uppercase tracking-widest mb-2">Shop Drawing Requirements</h3>
                <div className="space-y-2">{r.shop_drawing_reqs.map((s: any, i: number) => (
                  <div key={i} className="border border-gray-200 rounded-xl p-3 bg-white">
                    <p className="text-xs font-semibold text-[#0a200a]">{s.item}</p>
                    <p className="text-[10px] text-gray-500">Approval: {s.approval_needed}</p>
                    {s.notes && <p className="text-[10px] text-gray-400 mt-1">{s.notes}</p>}
                  </div>
                ))}</div>
              </div>
            )}
            {r.site_conditions?.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-[#0a200a] uppercase tracking-widest mb-2">Site Conditions to Verify</h3>
                <div className="space-y-1">{r.site_conditions.map((s: any, i: number) => (
                  <p key={i} className="text-xs text-gray-600 bg-gray-50 border border-gray-100 rounded-lg px-3 py-2">• {s.item} ({s.type}) — {s.location}</p>
                ))}</div>
              </div>
            )}
          </div>
        )}

        {activeSection === "timeline" && (
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
                <p className="text-lg font-black text-[#0a200a]">{r.effort_estimation?.total_drafting_hours || "—"}</p>
                <p className="text-[10px] text-gray-500">Est. Drafting Hours</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
                <p className="text-lg font-black text-[#0a200a]">{r.effort_estimation?.recommended_team_size || "—"}</p>
                <p className="text-[10px] text-gray-500">Recommended Team</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
                <p className="text-sm font-semibold text-[#0a200a]">{r.schedule_intelligence?.fabrication_start || "—"}</p>
                <p className="text-[10px] text-gray-500">Fabrication Start</p>
              </div>
            </div>
            {r.effort_estimation?.critical_path_items?.length > 0 && (
              <div className="mb-4">
                <h3 className="text-xs font-bold text-red-700 uppercase mb-2">Critical Path Items</h3>
                <div className="space-y-1">{r.effort_estimation.critical_path_items.map((item: string, i: number) => (
                  <p key={i} className="text-[10px] text-red-800 bg-red-50 border border-red-100 rounded px-2 py-1">• {item}</p>
                ))}</div>
              </div>
            )}
            {r.procurement_intelligence?.priority_list?.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-[#0a200a] uppercase mb-2">Procurement Priority</h3>
                <div className="space-y-1">{r.procurement_intelligence.priority_list.map((p: any, i: number) => {
                  const priCfg = RISK_COLORS[p.priority] || RISK_COLORS.Medium;
                  return (
                    <div key={i} className={`flex items-center justify-between rounded-lg px-3 py-2 border ${priCfg.bg} ${priCfg.border}`}>
                      <span className={`text-xs font-medium ${priCfg.text}`}>{p.item}</span>
                      <span className="text-[10px] text-gray-500">Lead: {p.lead_time}</span>
                    </div>
                  );
                })}</div>
              </div>
            )}
          </div>
        )}

        {activeSection === "clarifications" && (
          <div>
            {(r.clarifications || []).map((c: ClarificationItem, i: number) => {
              const priCfg = RISK_COLORS[c.priority] || RISK_COLORS.Medium;
              return (
                <div key={i} className="border border-gray-200 rounded-xl p-3 bg-white mb-2">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p className="text-xs font-semibold text-[#0a200a]">{c.id} — {c.question}</p>
                    <div className="flex gap-1.5 shrink-0">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${priCfg.bg} ${priCfg.border} ${priCfg.text}`}>{c.priority}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-violet-50 border-violet-200 text-violet-700">{c.directed_to}</span>
                    </div>
                  </div>
                  <div className="flex gap-3 text-[10px] text-gray-400">
                    {c.sheet_ref && <span>Sheet: {c.sheet_ref}</span>}
                    {c.item_ref && <span>Item: {c.item_ref}</span>}
                  </div>
                </div>
              );
            })}
            {r.info_required && (
              <div className="mt-6">
                <h3 className="text-sm font-bold text-[#0a200a] uppercase tracking-widest mb-2">Information Required Before Proceeding</h3>
                {[["Missing Drawings", r.info_required.missing_drawings], ["Owner Decisions", r.info_required.owner_decisions],
                  ["Approvals Needed", r.info_required.approvals_needed], ["Site Conditions", r.info_required.site_conditions]].map(([label, items]) => {
                  const arr = items as string[] || [];
                  if (arr.length === 0) return null;
                  return (
                    <div key={label as string} className="mb-3">
                      <h4 className="text-xs font-bold text-gray-600 uppercase mb-1">{label}</h4>
                      <div className="space-y-1">{arr.map((item: string, i: number) => <p key={i} className="text-[10px] text-gray-600 bg-gray-50 border border-gray-100 rounded px-2 py-1">• {item}</p>)}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <TrainingUpload
        serviceType="report"
        projectName={state.projectInfo?.project_name}
        originalResult={{ report: state.report, meta: state.meta }}
      />
    </div>
  );
}

export default function ProjectReport() {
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
      if (state.projectInfo.scope_inclusions.length > 0) fd.append("scope_inclusions", JSON.stringify(state.projectInfo.scope_inclusions));
      if (state.projectInfo.scope_exclusions) fd.append("scope_exclusions", state.projectInfo.scope_exclusions);
      if (state.projectInfo.linked_project_id) fd.append("linked_project_id", String(state.projectInfo.linked_project_id));
      state.files.forEach(f => fd.append("files", f));

      const res = await fetch(`${BASE_URL}/api/project-report/analyse`, { method: "POST", body: fd, credentials: "include" });
      const { jobId, error } = await res.json();
      if (!res.ok || error) throw new Error(error || "Failed to start");

      setState(s => ({ ...s, jobId, progress: 5, currentStep: "Job queued..." }));

      pollRef.current = setInterval(async () => {
        try {
          const r = await fetch(`${BASE_URL}/api/project-report/status/${jobId}`, { credentials: "include" });
          const data = await r.json();
          setState(s => ({ ...s, progress: data.progress || s.progress, currentStep: data.currentStep || s.currentStep }));
          if (data.status === "complete") {
            stopPolling();
            setState(s => ({ ...s, step: 4, report: data.report || {}, meta: data.meta || emptyMeta, progress: 100 }));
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
      const res = await fetch(`${BASE_URL}/api/project-report/${endpoint}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ report: state.report, meta: state.meta, projectInfo: state.projectInfo }),
      });
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const name = (state.projectInfo.project_name || "Report").replace(/[^a-zA-Z0-9]/g, "_");
      a.download = `Project_Intelligence_Report_${name}.${type === "pdf" ? "pdf" : "xlsx"}`;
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
            <div className="w-7 h-7 bg-[#C9A84C] rounded flex items-center justify-center"><span className="text-[#0a200a] font-black text-[10px]">B</span></div>
            <span className="text-white font-bold text-sm tracking-wide">BID<span className="text-[#C9A84C]">ALLY</span> AI</span>
          </button>
          <div className="hidden sm:flex items-center gap-6">
            {[["Estimator", "/"], ["Takeoff", "/takeoff"], ["Scope", "/scope-of-work"], ["RFI Log", "/rfi-log"], ["Report", "/project-report"], ["Learn", "/learn"]].map(([label, path]) => (
              <button key={label} onClick={() => navigate(path)}
                className={`text-xs font-semibold uppercase tracking-widest transition-colors ${path === "/project-report" ? "text-[#C9A84C]" : "text-gray-400 hover:text-white"}`}>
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
              <BarChart3 size={13} className="text-[#C9A84C]" />
              <span className="text-[#C9A84C] text-xs font-semibold uppercase tracking-wider">AI-Powered Intelligence Engine</span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-black text-white mb-4 leading-tight">
              Project Intelligence<br /><span className="text-[#C9A84C]">Report</span>
            </h1>
            <p className="text-gray-300 text-lg mb-8 max-w-xl mx-auto leading-relaxed">
              Upload your drawing set and receive a comprehensive 10-section intelligence report covering scope, quality, risks, specifications, coordination, timeline, and actionable clarifications.
            </p>
            <div className="flex flex-wrap justify-center gap-3 mb-2">
              {["10-Section Analysis", "Risk & Flag Report", "Room-by-Room Cards", "Timeline Intelligence", "RFI-Ready Clarifications", "PDF & Excel Export"].map(b => (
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
