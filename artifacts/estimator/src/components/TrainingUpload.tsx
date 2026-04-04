import { useState } from "react";
import { Upload, CheckCircle2, Brain, X } from "lucide-react";

interface TrainingUploadProps {
  serviceType: "estimator" | "takeoff" | "scope" | "rfi" | "report" | "bid";
  projectName?: string;
  originalResult: any;
}

export function TrainingUpload({ serviceType, projectName, originalResult }: TrainingUploadProps) {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [refinedJson, setRefinedJson] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setError("");

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = reader.result as string;
        if (f.name.endsWith(".json")) {
          JSON.parse(text);
          setRefinedJson(text);
        } else {
          setRefinedJson(text);
        }
      } catch {
        setError("Could not read file content");
      }
    };
    reader.readAsText(f);
  };

  const handleSubmit = async () => {
    if (!refinedJson && !notes) {
      setError("Please provide refined results or notes");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");
      let refinedResult = null;
      if (refinedJson) {
        try {
          refinedResult = JSON.parse(refinedJson);
        } catch {
          refinedResult = { rawText: refinedJson };
        }
      }

      const res = await fetch(`${baseUrl}/api/training`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          serviceType,
          projectName: projectName || undefined,
          originalResult: originalResult || undefined,
          refinedResult,
          notes: notes || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Failed (${res.status})`);
      }

      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || "Failed to submit");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="mt-6 border border-green-200 bg-green-50 rounded-xl p-4 flex items-center gap-3">
        <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
        <div>
          <p className="text-sm font-semibold text-green-800">Training data submitted</p>
          <p className="text-xs text-green-600">Future analyses will learn from your corrections and preferences.</p>
        </div>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-6 w-full flex items-center justify-center gap-2 py-3 px-4 border-2 border-dashed border-[#0a200a]/20 rounded-xl text-sm font-semibold text-[#0a200a]/70 hover:border-[#C9A84C] hover:text-[#0a200a] hover:bg-[#C9A84C]/5 transition-all"
      >
        <Brain className="w-4 h-4" />
        Train AI — Upload Refined Results
      </button>
    );
  }

  return (
    <div className="mt-6 border border-[#0a200a]/15 rounded-xl overflow-hidden">
      <div className="px-4 py-3 bg-[#0a200a]/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4 text-[#0a200a]" />
          <span className="text-sm font-bold text-[#0a200a]">Train AI — Submit Corrections</span>
        </div>
        <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 space-y-4">
        <p className="text-xs text-gray-500">
          Upload your edited/finalized results. The AI will learn from your corrections and apply the same
          patterns, naming conventions, and quality standards to future analyses.
        </p>

        <div>
          <label className="block text-xs font-semibold text-[#0a200a] uppercase tracking-wider mb-1.5">
            Upload Refined File
          </label>
          <label className={`flex items-center justify-center gap-2 py-3 px-4 border-2 border-dashed rounded-lg cursor-pointer transition-all
            ${file ? "border-[#C9A84C] bg-[#C9A84C]/5" : "border-gray-200 hover:border-[#0a200a]/40"}`}>
            <Upload className="w-4 h-4 text-gray-400" />
            <span className="text-sm text-gray-500">
              {file ? file.name : "JSON, CSV, or text file"}
            </span>
            <input type="file" accept=".json,.csv,.txt,.xlsx" onChange={handleFileChange} className="hidden" />
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0a200a] uppercase tracking-wider mb-1.5">
            Or Paste Corrected Results
          </label>
          <textarea
            value={refinedJson}
            onChange={(e) => { setRefinedJson(e.target.value); setError(""); }}
            rows={4}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#C9A84C] resize-none"
            placeholder='Paste your corrected JSON, CSV data, or formatted results here...'
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0a200a] uppercase tracking-wider mb-1.5">
            Notes (Optional)
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9A84C] resize-none"
            placeholder="e.g. 'I corrected cabinet naming to use our internal codes', 'Added missing countertop items'..."
          />
        </div>

        {error && (
          <p className="text-xs text-red-600 font-medium">{error}</p>
        )}

        <button
          onClick={handleSubmit}
          disabled={submitting || (!refinedJson && !notes)}
          className="w-full flex items-center justify-center gap-2 py-3 bg-[#0a200a] text-white rounded-lg text-sm font-semibold hover:bg-[#0a200a]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {submitting ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Submitting...
            </>
          ) : (
            <>
              <Brain className="w-4 h-4" />
              Submit Training Data
            </>
          )}
        </button>
      </div>
    </div>
  );
}
