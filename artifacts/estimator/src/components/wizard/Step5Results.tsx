import { useEffect, useState, useCallback } from "react";
import { Button, Card, CardContent } from "@/components/ui";
import { ArrowLeft, Download, Mail, Loader2, CheckCircle, FileText, Table, Send, Ruler, ClipboardList, MessageSquareWarning, BarChart3, Calculator, ShieldAlert, AlertTriangle, Info, DollarSign, Wrench, Package, TrendingUp } from "lucide-react";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { SaveToDropboxButton } from "@/components/dropbox/SaveToDropboxButton";
import { WaitingAnimation } from "./WaitingAnimation";
import { useToast } from "@/hooks/use-toast";
import { TrainingUpload } from "@/components/TrainingUpload";
import {
  useGenerateReports,
  useSendEstimateEmail,
  type ScopeData,
  type ProjectInfo,
  type EstimateParams,
  type EstimateResult,
  type RfiItem,
  type RiskItem,
  type ProjectReport,
  type CostSummary,
  type CostLineItem,
  type CategoryCost,
  type IndirectCostItem,
  type RoomCost,
} from "@workspace/api-client-react";

type DeliverableType = "takeoff" | "scope" | "rfi" | "project-report" | "estimation" | "risk-analysis";

interface Step5ResultsProps {
  scopeData: ScopeData | null;
  projectInfo: ProjectInfo | null;
  params: EstimateParams;
  onBack: () => void;
  onReset: () => void;
}

export function Step5Results({ scopeData, projectInfo, params, onBack, onReset }: Step5ResultsProps) {
  const { toast } = useToast();
  const generateMutation = useGenerateReports();
  const emailMutation = useSendEstimateEmail();

  const [estimate, setEstimate] = useState<EstimateResult | null>(null);
  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const [excelBase64, setExcelBase64] = useState<string | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [excelUrl, setExcelUrl] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("overview");
  const [generatingDeliverable, setGeneratingDeliverable] = useState<Record<string, boolean>>({});
  const [savedProjectId, setSavedProjectId] = useState<number | null>(null);

  const handleDownloadDeliverable = useCallback(async (type: DeliverableType) => {
    if (!scopeData || !projectInfo) return;
    setGeneratingDeliverable(prev => ({ ...prev, [type]: true }));
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${baseUrl}/api/generate-deliverable`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, scope: scopeData, projectInfo, params }),
      });
      const data = await res.json();
      if (data.ok && data.downloadUrl) {
        window.open(`${baseUrl}${data.downloadUrl}`, "_blank");
      } else {
        toast({ title: "Download failed", description: data.error || "Could not generate the report.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Network error", description: "Failed to connect to server.", variant: "destructive" });
    } finally {
      setGeneratingDeliverable(prev => ({ ...prev, [type]: false }));
    }
  }, [scopeData, projectInfo, params, toast]);

  useEffect(() => {
    if (scopeData && projectInfo) {
      generateMutation.mutate({
        data: { scope: scopeData, projectInfo, params } as any
      }, {
        onSuccess: (res: any) => {
          if (res.ok && res.estimate) {
            setEstimate(res.estimate);
            setPdfBase64(res.pdf || null);
            setExcelBase64(res.excel || null);
            setPdfUrl(res.pdfDownloadUrl || null);
            setExcelUrl(res.excelDownloadUrl || null);
            if (res.projectId) setSavedProjectId(res.projectId);
            if (res.emailSent) {
              setEmailSent(true);
              toast({
                title: "Reports generated & emailed!",
                description: `Estimate package sent to ${projectInfo.email}`,
                className: "bg-green-50 text-green-900 border-green-200"
              });
            } else {
              toast({ title: "All reports generated successfully!" });
            }
          } else {
            toast({ title: "Generation failed", description: res.error, variant: "destructive" });
          }
        },
        onError: () => {
          toast({ title: "Network error", description: "Failed to connect to generator.", variant: "destructive" });
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSendEmail = () => {
    if (emailSent) return;
    if (!scopeData || !projectInfo || !estimate) return;

    emailMutation.mutate({
      data: { scope: scopeData, projectInfo, params, estimate, excel: excelBase64 || undefined, pdf: pdfBase64 || undefined }
    }, {
      onSuccess: (res) => {
        if (res.ok) {
          setEmailSent(true);
          toast({
            title: "Email Sent Successfully!",
            description: `Check ${projectInfo.email} for your reports.`,
            className: "bg-green-50 text-green-900 border-green-200"
          });
        } else {
          toast({ title: "Email failed", description: res.error, variant: "destructive" });
        }
      }
    });
  };

  const isGenerating = generateMutation.isPending;
  const genError = generateMutation.isError || (generateMutation.isSuccess && !generateMutation.data?.ok);

  if (genError) {
    return (
      <div className="max-w-3xl mx-auto py-20 text-center space-y-6">
        <div className="w-16 h-16 bg-destructive/10 rounded-2xl flex items-center justify-center mx-auto">
          <ArrowLeft className="w-8 h-8 text-destructive" />
        </div>
        <h2 className="text-2xl font-display font-bold text-primary">Report Generation Failed</h2>
        <p className="text-muted-foreground">
          {generateMutation.isError ? "Network error — could not reach the server." : generateMutation.data?.error || "An unknown error occurred."}
        </p>
        <div className="flex justify-center gap-4 pt-4">
          <Button variant="outline" onClick={onBack}>Go Back</Button>
          <Button variant="secondary" onClick={() => window.location.reload()}>Retry</Button>
        </div>
      </div>
    );
  }

  if (isGenerating || !estimate) {
    return (
      <div className="max-w-3xl mx-auto py-10 space-y-8">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-xs font-mono text-gold-dim tracking-wider uppercase">
            Step 5 of 5
          </div>
          <h2 className="text-3xl md:text-4xl font-display font-bold text-primary">Building Your Project Package...</h2>
          <p className="text-muted-foreground text-lg">Generating Takeoff, Scope, RFIs, Estimate, Risk Analysis & Project Report.</p>
        </div>
        <div className="navy-gradient rounded-2xl p-10 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-secondary/[0.04] rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
          <div className="absolute bottom-0 left-0 w-60 h-60 bg-secondary/[0.03] rounded-full blur-3xl translate-y-1/2 -translate-x-1/4" />
          <div className="relative z-10">
            <WaitingAnimation />
          </div>
        </div>
      </div>
    );
  }

  const rfis: RfiItem[] = scopeData?.rfis || [];
  const risks: RiskItem[] = scopeData?.riskAnalysis || [];
  const report: Partial<ProjectReport> = scopeData?.projectReport || {};
  const rfiCountHigh = rfis.filter((r) => r.priority === "High").length;
  const riskCountCritHigh = risks.filter((r) => r.severity === "Critical" || r.severity === "High").length;

  const costBreakdown = estimate.costBreakdown;
  const costLineItems = estimate.lineItems || [];

  const tabs = [
    { key: "overview", label: "Overview", icon: <BarChart3 className="w-4 h-4" /> },
    { key: "costBreakdown", label: "Cost Breakdown", icon: <DollarSign className="w-4 h-4" /> },
    { key: "rfis", label: `RFIs (${rfis.length})`, icon: <MessageSquareWarning className="w-4 h-4" /> },
    { key: "risks", label: `Risks (${risks.length})`, icon: <ShieldAlert className="w-4 h-4" /> },
    { key: "downloads", label: "Downloads", icon: <Download className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-up">
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-xs font-mono text-gold-dim tracking-wider uppercase">
          Step 5 of 5 — Project Package Ready
        </div>
        <h2 className="text-3xl md:text-4xl font-display font-bold text-primary">Your Complete Project Intelligence Package</h2>
        <p className="text-muted-foreground text-lg">Six AI-powered reports generated from your drawings. Download, review, and submit for a binding quote.</p>
      </div>

      <div className="navy-gradient rounded-2xl p-8 md:p-12 text-white shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-secondary/[0.06] rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 left-0 w-60 h-60 bg-secondary/[0.04] rounded-full blur-3xl translate-y-1/2 -translate-x-1/4" />
        <div className="relative z-10">
          <div className="text-center">
            <div className="text-[10px] font-mono text-white/40 uppercase tracking-[0.3em] mb-6">RS Means-Calibrated Cost Estimate</div>
            <div className="text-5xl md:text-7xl font-display font-bold text-gold-gradient mb-2 tracking-tight">
              ${estimate.priceLow.toLocaleString()} &ndash; ${estimate.priceHigh.toLocaleString()}
            </div>
            {estimate.costBreakdown && (
              <div className="text-sm text-white/50 font-mono mb-6">
                Base: ${estimate.costBreakdown.grandTotal.toLocaleString()} | {estimate.costBreakdown.totalLaborHours.toLocaleString()} labor hours
              </div>
            )}
          </div>

          {estimate.costBreakdown && (
            <>
              <div className="text-[9px] font-mono text-white/30 uppercase tracking-[0.2em] mt-6 mb-3 text-center">Manufacturing Cost Breakdown</div>
              <div className="grid grid-cols-3 md:grid-cols-6 gap-2 mb-6">
                <div className="rounded-xl bg-white/[0.06] border border-white/[0.08] p-3 text-center">
                  <Package className="w-4 h-4 text-secondary mx-auto mb-1.5" />
                  <div className="text-sm font-bold text-white font-mono">${estimate.costBreakdown.totalMaterialCost.toLocaleString()}</div>
                  <div className="text-[9px] text-white/40 uppercase tracking-wider mt-1">Materials</div>
                </div>
                <div className="rounded-xl bg-white/[0.06] border border-white/[0.08] p-3 text-center">
                  <Wrench className="w-4 h-4 text-secondary mx-auto mb-1.5" />
                  <div className="text-sm font-bold text-white font-mono">${(estimate.costBreakdown.totalHardwareCost || 0).toLocaleString()}</div>
                  <div className="text-[9px] text-white/40 uppercase tracking-wider mt-1">Hardware</div>
                </div>
                <div className="rounded-xl bg-white/[0.06] border border-white/[0.08] p-3 text-center">
                  <TrendingUp className="w-4 h-4 text-secondary mx-auto mb-1.5" />
                  <div className="text-sm font-bold text-white font-mono">${(estimate.costBreakdown.totalFinishMaterialCost || 0).toLocaleString()}</div>
                  <div className="text-[9px] text-white/40 uppercase tracking-wider mt-1">Finishes</div>
                </div>
                <div className="rounded-xl bg-white/[0.06] border border-white/[0.08] p-3 text-center">
                  <Calculator className="w-4 h-4 text-secondary mx-auto mb-1.5" />
                  <div className="text-sm font-bold text-white font-mono">${(estimate.costBreakdown.totalCncCost || 0).toLocaleString()}</div>
                  <div className="text-[9px] text-white/40 uppercase tracking-wider mt-1">CNC Work</div>
                </div>
                <div className="rounded-xl bg-white/[0.06] border border-white/[0.08] p-3 text-center">
                  <Ruler className="w-4 h-4 text-secondary mx-auto mb-1.5" />
                  <div className="text-sm font-bold text-white font-mono">${estimate.costBreakdown.totalLaborCost.toLocaleString()}</div>
                  <div className="text-[9px] text-white/40 uppercase tracking-wider mt-1">Labor</div>
                </div>
                <div className="rounded-xl bg-white/[0.06] border border-white/[0.08] p-3 text-center">
                  <AlertTriangle className="w-4 h-4 text-secondary mx-auto mb-1.5" />
                  <div className="text-sm font-bold text-white font-mono">${estimate.costBreakdown.totalIndirectCost.toLocaleString()}</div>
                  <div className="text-[9px] text-white/40 uppercase tracking-wider mt-1">Indirect</div>
                </div>
              </div>
            </>
          )}

          <div className="divider-gold max-w-sm mx-auto mb-6" />
          <div className="flex flex-wrap items-center justify-center gap-4 mb-4">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.06] text-white/70 text-xs font-mono">
              <ClipboardList className="w-3.5 h-3.5 text-secondary" />
              {estimate.costBreakdown?.totalItems || scopeData?.totalItems || 0} Costed Items
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.06] text-white/70 text-xs font-mono">
              <MessageSquareWarning className="w-3.5 h-3.5 text-secondary" />
              {rfis.length} RFIs
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.06] text-white/70 text-xs font-mono">
              <ShieldAlert className="w-3.5 h-3.5 text-secondary" />
              {risks.length} Risks Flagged
            </div>
            {report.complexityRating && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.06] text-white/70 text-xs font-mono">
                <BarChart3 className="w-3.5 h-3.5 text-secondary" />
                {report.complexityRating} Complexity
              </div>
            )}
          </div>
          <div className="mt-6 mx-auto max-w-2xl px-5 py-3 rounded-xl bg-white/[0.06] border border-white/[0.08]">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-secondary/70 shrink-0 mt-0.5" />
              <p className="text-[11px] text-white/50 leading-relaxed">
                <span className="font-semibold text-secondary/80">Data-Driven Estimate</span> — Costs derived from RS Means-calibrated millwork pricing database with auto-selected measurement units (EA, LF, SF, CF).
                Includes 13 indirect cost categories: tax, transport, equipment, supervision, engineering, permits, insurance, bond, fuel, escalation, mobilization, cleanup, and disposal.
                <span className="font-medium text-white/60"> Verify with your team before final submission.</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        {[
          { icon: <Ruler className="w-5 h-5" />, label: "Online Takeoff", color: "text-emerald-600 bg-emerald-50", check: true },
          { icon: <ClipboardList className="w-5 h-5" />, label: "Scope of Work", color: "text-emerald-600 bg-emerald-50", check: true },
          { icon: <MessageSquareWarning className="w-5 h-5" />, label: "RFI Log", color: "text-violet-600 bg-violet-50", check: rfis.length > 0 },
          { icon: <BarChart3 className="w-5 h-5" />, label: "Project Report", color: "text-amber-600 bg-amber-50", check: !!report.executiveSummary },
          { icon: <Calculator className="w-5 h-5" />, label: "Estimation", color: "text-rose-600 bg-rose-50", check: true },
          { icon: <ShieldAlert className="w-5 h-5" />, label: "Risk Analysis", color: "text-emerald-600 bg-emerald-50", check: risks.length > 0 },
        ].map((d, i) => (
          <div key={i} className={`flex flex-col items-center gap-2 py-4 px-2 rounded-xl border ${d.check ? "border-green-200 bg-green-50/30" : "border-border bg-muted/30"}`}>
            <div className={`w-10 h-10 rounded-xl ${d.color} flex items-center justify-center`}>{d.icon}</div>
            <span className="text-xs font-semibold text-primary text-center">{d.label}</span>
            {d.check && <CheckCircle className="w-3.5 h-3.5 text-green-500" />}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 border-b border-border pb-0">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-all -mb-px ${
              activeTab === tab.key
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-primary hover:border-primary/30"
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <div className="space-y-6 animate-fade-up">
          {report.executiveSummary && (
            <Card className="border-secondary/20 overflow-hidden">
              <div className="h-1 w-full gold-gradient" />
              <CardContent className="p-6 space-y-3">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-gold-dim">
                  <BarChart3 className="w-3.5 h-3.5" />
                  Executive Summary
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">{report.executiveSummary}</p>
              </CardContent>
            </Card>
          )}

          {report.drawingCoverage && (
            <Card className="border-border/60">
              <CardContent className="p-6 space-y-4">
                <h3 className="font-display font-bold text-primary flex items-center gap-2">
                  <FileText className="w-4 h-4 text-secondary" />
                  Drawing Coverage Matrix
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {Object.entries(report.drawingCoverage).map(([dtype, coverage]: [string, any]) => (
                    <div key={dtype} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                      <span className="text-sm text-foreground">{dtype}</span>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                        coverage === "Complete" ? "bg-green-100 text-green-700" :
                        coverage === "Partial" ? "bg-amber-100 text-amber-700" :
                        "bg-red-100 text-red-700"
                      }`}>{coverage}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {report.complexityFactors && report.complexityFactors.length > 0 && (
            <Card className="border-border/60">
              <CardContent className="p-6 space-y-3">
                <h3 className="font-display font-bold text-primary flex items-center gap-2">
                  <Info className="w-4 h-4 text-secondary" />
                  Complexity Factors
                </h3>
                <div className="flex flex-wrap gap-2">
                  {report.complexityFactors.map((f: string, i: number) => (
                    <span key={i} className="px-3 py-1.5 rounded-lg bg-primary/5 border border-primary/10 text-sm text-primary font-medium">{f}</span>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {report.recommendations && report.recommendations.length > 0 && (
            <Card className="border-border/60">
              <CardContent className="p-6 space-y-3">
                <h3 className="font-display font-bold text-primary flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-secondary" />
                  Recommendations
                </h3>
                <ul className="space-y-2">
                  {report.recommendations.map((r: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <span className="text-secondary mt-1">▸</span> {r}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {activeTab === "costBreakdown" && costBreakdown && (
        <div className="space-y-6 animate-fade-up">
          <Card className="border-secondary/20 overflow-hidden">
            <div className="h-1 w-full gold-gradient" />
            <CardContent className="p-6 space-y-5">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-gold-dim">
                <DollarSign className="w-3.5 h-3.5" />
                Cost Buildup Summary
              </div>

              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-primary flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                  Manufacturing Direct Costs
                </h4>
                <div className="space-y-1">
                  {[
                    { label: "Raw Materials & Substrate", value: costBreakdown.totalMaterialCost },
                    { label: "Hardware (hinges, slides, pulls, locks)", value: costBreakdown.totalHardwareCost || 0 },
                    { label: "Finish Materials (paint, stain, lacquer, sealer)", value: costBreakdown.totalFinishMaterialCost || 0 },
                    { label: "CNC Machine Time", value: costBreakdown.totalCncCost || 0 },
                    { label: "Labor (Shop + Field + Finish + CNC)", value: costBreakdown.totalLaborCost },
                    { label: "Waste & Scrap Allowance", value: costBreakdown.totalWasteCost },
                  ].map((row, i) => (
                    <div key={i} className="flex justify-between items-center py-1.5 px-3 rounded bg-muted/30 text-sm">
                      <span className="text-muted-foreground">{row.label}</span>
                      <span className="font-mono font-semibold text-primary">${row.value.toLocaleString()}</span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center py-2 px-3 rounded bg-secondary/10 border border-secondary/20 text-sm font-bold">
                    <span className="text-primary">Direct Cost Subtotal</span>
                    <span className="font-mono text-primary">${costBreakdown.subtotal.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {costBreakdown.indirectCostItems && costBreakdown.indirectCostItems.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-primary flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
                    Indirect Costs
                  </h4>
                  <div className="space-y-1">
                    {costBreakdown.indirectCostItems.map((item: IndirectCostItem, i: number) => (
                      <div key={i} className="flex justify-between items-center py-1.5 px-3 rounded bg-muted/30 text-sm group">
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground/70 uppercase">{item.code}</span>
                          <span className="text-muted-foreground">{item.label}</span>
                          <span className="text-[10px] text-muted-foreground/50 hidden group-hover:inline">
                            {item.rate > 0 ? `${item.rate}% ${item.basisLabel}` : item.basisLabel}
                          </span>
                        </div>
                        <span className="font-mono font-semibold text-primary">${item.cost.toLocaleString()}</span>
                      </div>
                    ))}
                    <div className="flex justify-between items-center py-2 px-3 rounded bg-amber-50 border border-amber-200 text-sm font-bold">
                      <span className="text-amber-800">Total Indirect Costs</span>
                      <span className="font-mono text-amber-800">${costBreakdown.totalIndirectCost.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-primary flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" />
                  Markups & Adjustments
                </h4>
                <div className="space-y-1">
                  {[
                    { label: `Overhead (${costBreakdown.overheadPct}%)`, value: costBreakdown.overheadCost },
                    { label: `Profit (${costBreakdown.profitPct}%)`, value: costBreakdown.profitCost },
                    { label: `Contingency (${costBreakdown.contingencyPct}%)`, value: costBreakdown.contingencyCost },
                  ].map((row, i) => (
                    <div key={i} className="flex justify-between items-center py-1.5 px-3 rounded bg-muted/30 text-sm">
                      <span className="text-muted-foreground">{row.label}</span>
                      <span className="font-mono font-semibold text-primary">${row.value.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-between items-center py-3 px-4 rounded-lg bg-emerald-50 border-2 border-emerald-300 text-base font-bold">
                <span className="text-emerald-800">Grand Total</span>
                <span className="font-mono text-emerald-800 text-lg">${costBreakdown.grandTotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-xs text-muted-foreground px-1">
                <span>Bid Range: ${costBreakdown.priceLow.toLocaleString()} — ${costBreakdown.priceHigh.toLocaleString()}</span>
                <span>{costBreakdown.totalItems} line items</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/60">
            <CardContent className="p-6 space-y-4">
              <h3 className="font-display font-bold text-primary flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-secondary" />
                Cost by Area / Room
              </h3>
              {costBreakdown.roomBreakdown && costBreakdown.roomBreakdown.length > 0 ? (
                <div className="space-y-3">
                  {costBreakdown.roomBreakdown.map((rm: RoomCost, i: number) => (
                    <div key={i} className="space-y-1.5">
                      <div className="flex justify-between items-center text-sm">
                        <span className="font-medium text-primary">
                          {rm.roomNumber ? `${rm.roomNumber} — ` : ""}{rm.room}
                          <span className="text-muted-foreground font-normal ml-1">({rm.level}, {rm.itemCount} items)</span>
                        </span>
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-primary w-24 text-right">${rm.totalCost.toLocaleString()}</span>
                          <span className="text-xs text-muted-foreground font-mono w-12 text-right">{rm.percentage}%</span>
                        </div>
                      </div>
                      <div className="flex gap-2 text-[10px] font-mono text-muted-foreground pl-2">
                        <span>Mat: ${rm.materialCost.toLocaleString()}</span>
                        <span>Hdw: ${rm.hardwareCost.toLocaleString()}</span>
                        <span>Fin: ${rm.finishMaterialCost.toLocaleString()}</span>
                        <span>CNC: ${rm.cncCost.toLocaleString()}</span>
                        <span>Lab: ${rm.laborCost.toLocaleString()}</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-secondary/60 rounded-full transition-all" style={{ width: `${Math.min(rm.percentage, 100)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {costBreakdown.categoryBreakdown.map((cat: CategoryCost, i: number) => (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between items-center text-sm">
                        <span className="font-medium text-primary">{cat.category} <span className="text-muted-foreground font-normal">({cat.itemCount} items)</span></span>
                        <div className="flex items-center gap-4">
                          <span className="text-xs text-muted-foreground font-mono">Mat: ${cat.materialCost.toLocaleString()} | Lab: ${cat.laborCost.toLocaleString()}</span>
                          <span className="font-mono font-bold text-primary w-24 text-right">${cat.totalCost.toLocaleString()}</span>
                          <span className="text-xs text-muted-foreground font-mono w-12 text-right">{cat.percentage}%</span>
                        </div>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-secondary/60 rounded-full transition-all" style={{ width: `${Math.min(cat.percentage, 100)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/60">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-primary flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-secondary" />
                  Labor Hours Breakdown
                </h3>
                <div className="text-sm font-mono text-muted-foreground">
                  Total: <span className="font-bold text-primary">{costBreakdown.totalLaborHours.toLocaleString()} hrs</span>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="p-4 rounded-xl bg-muted/50 text-center">
                  <div className="text-lg font-bold font-mono text-primary">{costBreakdown.totalShopHours.toLocaleString()}</div>
                  <div className="text-xs text-muted-foreground mt-1">Shop / Fabrication</div>
                </div>
                <div className="p-4 rounded-xl bg-muted/50 text-center">
                  <div className="text-lg font-bold font-mono text-primary">{costBreakdown.totalFinishHours.toLocaleString()}</div>
                  <div className="text-xs text-muted-foreground mt-1">Finishing</div>
                </div>
                <div className="p-4 rounded-xl bg-muted/50 text-center">
                  <div className="text-lg font-bold font-mono text-primary">{(costBreakdown.totalCncHours || 0).toLocaleString()}</div>
                  <div className="text-xs text-muted-foreground mt-1">CNC Machine</div>
                </div>
                <div className="p-4 rounded-xl bg-muted/50 text-center">
                  <div className="text-lg font-bold font-mono text-primary">{costBreakdown.totalFieldHours.toLocaleString()}</div>
                  <div className="text-xs text-muted-foreground mt-1">Field Install</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {costLineItems.length > 0 && (() => {
            const roomGroups: Record<string, CostLineItem[]> = {};
            for (const item of costLineItems) {
              const key = `${item.level || "Level 1"}::${item.room || "General"}`;
              if (!roomGroups[key]) roomGroups[key] = [];
              roomGroups[key].push(item);
            }
            return (
              <div className="space-y-4">
                {Object.entries(roomGroups).map(([key, items]) => {
                  const [level, room] = key.split("::");
                  const roomTotal = items.reduce((s, i) => s + i.lineTotalCost, 0);
                  return (
                    <Card key={key} className="border-border/60">
                      <CardContent className="p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="font-display font-bold text-primary flex items-center gap-2">
                            <Table className="w-4 h-4 text-secondary" />
                            {items[0]?.roomNumber ? `${items[0].roomNumber} — ` : ""}{room}
                            <span className="text-xs font-normal text-muted-foreground">({level} &middot; {items.length} items)</span>
                          </h3>
                          <span className="font-mono font-bold text-primary">${roomTotal.toLocaleString()}</span>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b border-border">
                                <th className="text-left py-2 px-2 text-xs font-mono text-muted-foreground uppercase">Item</th>
                                <th className="text-center py-2 px-2 text-xs font-mono text-muted-foreground uppercase">Qty</th>
                                <th className="text-right py-2 px-2 text-xs font-mono text-muted-foreground uppercase">Material</th>
                                <th className="text-right py-2 px-2 text-xs font-mono text-muted-foreground uppercase">Hardware</th>
                                <th className="text-right py-2 px-2 text-xs font-mono text-muted-foreground uppercase">Finish</th>
                                <th className="text-right py-2 px-2 text-xs font-mono text-muted-foreground uppercase">CNC</th>
                                <th className="text-right py-2 px-2 text-xs font-mono text-muted-foreground uppercase">Labor</th>
                                <th className="text-right py-2 px-2 text-xs font-mono text-muted-foreground uppercase">Total</th>
                              </tr>
                            </thead>
                            <tbody>
                              {items.map((item: CostLineItem, i: number) => (
                                <tr key={i} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                                  <td className="py-2.5 px-2 max-w-[250px]">
                                    <div className="font-medium text-primary truncate" title={item.itemName}>{item.itemName.slice(0, 70)}{item.itemName.length > 70 ? "..." : ""}</div>
                                    <div className="flex flex-wrap gap-1 mt-0.5">
                                      <span className="px-1.5 py-0.5 rounded bg-muted text-[9px] font-mono text-muted-foreground">{item.category}</span>
                                      {item.cncRequired && <span className="px-1.5 py-0.5 rounded bg-violet-50 text-[9px] font-mono text-violet-600">CNC</span>}
                                      <span className="px-1.5 py-0.5 rounded bg-muted text-[9px] font-mono font-bold text-primary">{item.quantity} {item.unit}</span>
                                    </div>
                                    {item.materialSpec && <div className="text-[9px] text-muted-foreground/70 mt-0.5 truncate" title={item.materialSpec}>{item.materialSpec}</div>}
                                    {item.finishType && <div className="text-[9px] text-muted-foreground/60 truncate" title={item.finishType}>{item.finishType}</div>}
                                  </td>
                                  <td className="py-2.5 px-2 text-center font-mono text-primary text-xs">{item.totalLaborHours}h</td>
                                  <td className="py-2.5 px-2 text-right font-mono text-muted-foreground text-xs">${item.materialCostTotal.toLocaleString()}</td>
                                  <td className="py-2.5 px-2 text-right font-mono text-muted-foreground text-xs">${(item.hardwareCost || 0).toLocaleString()}</td>
                                  <td className="py-2.5 px-2 text-right font-mono text-muted-foreground text-xs">${(item.finishMaterialCost || 0).toLocaleString()}</td>
                                  <td className="py-2.5 px-2 text-right font-mono text-muted-foreground text-xs">${(item.cncCost || 0).toLocaleString()}</td>
                                  <td className="py-2.5 px-2 text-right font-mono text-muted-foreground text-xs">${item.totalLaborCost.toLocaleString()}</td>
                                  <td className="py-2.5 px-2 text-right font-mono font-bold text-primary text-xs">${item.lineTotalCost.toLocaleString()}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            );
          })()}

          {estimate.methodology && (
            <div className="flex items-start gap-2.5 p-4 rounded-xl bg-muted/30 border border-border/60">
              <Info className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground leading-relaxed">{estimate.methodology}</p>
            </div>
          )}
        </div>
      )}

      {activeTab === "rfis" && (
        <div className="space-y-4 animate-fade-up">
          {rfis.length === 0 ? (
            <Card className="border-border/60">
              <CardContent className="p-8 text-center">
                <MessageSquareWarning className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">No RFIs were generated — drawings appear to contain sufficient detail.</p>
              </CardContent>
            </Card>
          ) : (
            <>
              {rfiCountHigh > 0 && (
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="font-semibold">{rfiCountHigh} High Priority</span> RFI{rfiCountHigh !== 1 ? "s" : ""} requiring attention before bid submission
                </div>
              )}
              {rfis.map((rfi: any, i: number) => (
                <Card key={i} className="border-border/60 overflow-hidden">
                  <div className={`h-1 w-full ${rfi.priority === "High" ? "bg-red-500" : rfi.priority === "Medium" ? "bg-amber-500" : "bg-emerald-400"}`} />
                  <CardContent className="p-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-primary">{rfi.id}</span>
                        <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border font-bold ${
                          rfi.priority === "High" ? "bg-red-50 text-red-600 border-red-200" :
                          rfi.priority === "Medium" ? "bg-amber-50 text-amber-600 border-amber-200" :
                          "bg-emerald-50 text-emerald-600 border-emerald-200"
                        }`}>{rfi.priority}</span>
                        <span className="text-[10px] font-mono uppercase text-muted-foreground px-2 py-0.5 rounded bg-muted">{rfi.discipline}</span>
                      </div>
                      {rfi.drawingRef && (
                        <span className="text-xs font-mono text-muted-foreground">Ref: {rfi.drawingRef}</span>
                      )}
                    </div>
                    <h4 className="font-display font-bold text-primary">{rfi.subject}</h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">{rfi.description}</p>
                  </CardContent>
                </Card>
              ))}
            </>
          )}
        </div>
      )}

      {activeTab === "risks" && (
        <div className="space-y-4 animate-fade-up">
          {risks.length === 0 ? (
            <Card className="border-border/60">
              <CardContent className="p-8 text-center">
                <ShieldAlert className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">No significant risks identified from the provided drawings.</p>
              </CardContent>
            </Card>
          ) : (
            <>
              {riskCountCritHigh > 0 && (
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="font-semibold">{riskCountCritHigh}</span> Critical/High severity risk{riskCountCritHigh !== 1 ? "s" : ""} flagged
                </div>
              )}
              {risks.map((risk: any, i: number) => (
                <Card key={i} className="border-border/60 overflow-hidden">
                  <div className={`h-1 w-full ${
                    risk.severity === "Critical" ? "bg-red-600" :
                    risk.severity === "High" ? "bg-orange-500" :
                    risk.severity === "Medium" ? "bg-amber-500" : "bg-emerald-400"
                  }`} />
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-primary">{risk.id}</span>
                      <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border font-bold ${
                        risk.severity === "Critical" ? "bg-red-50 text-red-700 border-red-300" :
                        risk.severity === "High" ? "bg-orange-50 text-orange-600 border-orange-200" :
                        risk.severity === "Medium" ? "bg-amber-50 text-amber-600 border-amber-200" :
                        "bg-emerald-50 text-emerald-600 border-emerald-200"
                      }`}>{risk.severity}</span>
                      <span className="text-[10px] font-mono uppercase text-muted-foreground px-2 py-0.5 rounded bg-muted">{risk.category}</span>
                    </div>
                    <h4 className="font-display font-bold text-primary">{risk.title}</h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">{risk.description}</p>
                    <div className="flex items-start gap-2 p-3 rounded-lg bg-green-50/50 border border-green-200/50">
                      <CheckCircle className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                      <p className="text-sm text-green-700"><span className="font-semibold">Mitigation:</span> {risk.mitigation}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </>
          )}
        </div>
      )}

      {activeTab === "downloads" && (
        <div className="space-y-6 animate-fade-up">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="card-hover h-full border-secondary/30 overflow-hidden group">
              <div className="h-1 w-full gold-gradient" />
              <CardContent className="p-5 pt-5 flex items-center gap-4">
                <div className="w-12 h-12 bg-red-50 text-red-500 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-sm">
                  <FileText className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-bold text-primary">Complete Project PDF</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">All 6 deliverables in one document</p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <a href={pdfUrl || "#"} target="_blank" rel="noopener noreferrer" className={!pdfUrl ? "pointer-events-none" : ""}>
                    <Button variant="outline" size="sm" disabled={!pdfUrl}>
                      <Download className="w-3.5 h-3.5 mr-1.5" /> PDF
                    </Button>
                  </a>
                  {pdfUrl && (
                    <SaveToDropboxButton
                      downloadUrl={pdfUrl}
                      filename={`${projectInfo?.projectName || "Bidally"}-complete.pdf`}
                      folder={`Bidally/${projectInfo?.projectName || "Reports"}`}
                    />
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="card-hover h-full border-secondary/30 overflow-hidden group">
              <div className="h-1 w-full gold-gradient" />
              <CardContent className="p-5 pt-5 flex items-center gap-4">
                <div className="w-12 h-12 bg-green-50 text-green-600 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-sm">
                  <Table className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-bold text-primary">Estimation Workbook</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Takeoff + hours breakdown spreadsheet</p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <a href={excelUrl || "#"} target="_blank" rel="noopener noreferrer" className={!excelUrl ? "pointer-events-none" : ""}>
                    <Button variant="outline" size="sm" disabled={!excelUrl}>
                      <Download className="w-3.5 h-3.5 mr-1.5" /> Excel
                    </Button>
                  </a>
                  {excelUrl && (
                    <SaveToDropboxButton
                      downloadUrl={excelUrl}
                      filename={`${projectInfo?.projectName || "Bidally"}-workbook.xlsx`}
                      folder={`Bidally/${projectInfo?.projectName || "Reports"}`}
                    />
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs font-mono text-gold-dim tracking-wider uppercase font-medium px-3">Download Individual Reports</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {([
              { type: "takeoff" as DeliverableType, icon: <Ruler className="w-5 h-5" />, label: "Online Takeoff", desc: "Item-by-item millwork takeoff with quantities, dimensions & drawing refs", color: "text-emerald-600 bg-emerald-50", accentBar: "bg-emerald-400/40 group-hover:bg-emerald-400" },
              { type: "scope" as DeliverableType, icon: <ClipboardList className="w-5 h-5" />, label: "Scope of Work", desc: "Categorized scope overview with project summary & room breakdown", color: "text-emerald-600 bg-emerald-50", accentBar: "bg-emerald-400/40 group-hover:bg-emerald-400" },
              { type: "rfi" as DeliverableType, icon: <MessageSquareWarning className="w-5 h-5" />, label: "RFI Log", desc: "Requests for information with priority levels & drawing references", color: "text-violet-600 bg-violet-50", accentBar: "bg-violet-400/40 group-hover:bg-violet-400" },
              { type: "project-report" as DeliverableType, icon: <BarChart3 className="w-5 h-5" />, label: "Project Report", desc: "Executive summary, complexity analysis & recommendations", color: "text-amber-600 bg-amber-50", accentBar: "bg-amber-400/40 group-hover:bg-amber-400" },
              { type: "estimation" as DeliverableType, icon: <Calculator className="w-5 h-5" />, label: "Cost Estimation", desc: "Detailed hours breakdown, multipliers & ballpark pricing", color: "text-rose-600 bg-rose-50", accentBar: "bg-rose-400/40 group-hover:bg-rose-400" },
              { type: "risk-analysis" as DeliverableType, icon: <ShieldAlert className="w-5 h-5" />, label: "Risk Analysis", desc: "Risk severity ratings, categories & mitigation strategies", color: "text-emerald-600 bg-emerald-50", accentBar: "bg-emerald-400/40 group-hover:bg-emerald-400" },
            ]).map((d) => (
              <Card key={d.type} className="card-hover border-border/60 overflow-hidden group">
                <div className={`h-0.5 w-full ${d.accentBar} transition-colors`} />
                <CardContent className="p-5 pt-5 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl ${d.color} flex items-center justify-center shrink-0`}>
                      {d.icon}
                    </div>
                    <h3 className="font-display font-bold text-sm text-primary">{d.label}</h3>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{d.desc}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    disabled={generatingDeliverable[d.type]}
                    onClick={() => handleDownloadDeliverable(d.type)}
                  >
                    {generatingDeliverable[d.type] ? (
                      <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Generating...</>
                    ) : (
                      <><Download className="w-3.5 h-3.5 mr-1.5" /> Download PDF</>
                    )}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card role="button" tabIndex={0} aria-label="Send formal estimate email" onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSendEmail(); } }} className="navy-gradient border-none shadow-xl text-white group cursor-pointer overflow-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none" onClick={handleSendEmail}>
            <div className="h-0.5 w-full gold-gradient" />
            <CardContent className="p-6 pt-6 flex items-center gap-5">
              <div className="w-14 h-14 gold-gradient text-primary rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-lg shadow-secondary/30">
                {emailSent ? <CheckCircle className="w-7 h-7" /> : <Send className="w-7 h-7" />}
              </div>
              <div className="flex-1">
                <h3 className="font-display font-bold text-lg text-white">Email Complete Package</h3>
                <p className="text-xs text-white/50 mt-1">All reports + PDF + Excel delivered to your inbox</p>
              </div>
              <Button variant="secondary" className="font-semibold shrink-0" disabled={emailSent || emailMutation.isPending}>
                {emailMutation.isPending ? "Sending..." : emailSent ? "Sent!" : "Send Now"}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="border-secondary/20 shadow-lg shadow-secondary/[0.05] relative overflow-hidden">
        <div className="h-1 w-full gold-gradient" />
        <CardContent className="p-8 md:p-12 text-center">
          <h3 className="text-2xl font-display font-bold text-primary mb-4">Get Your Official Revised Quote</h3>
          <p className="text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
            Our estimators will verify this scope against your drawings and send a binding line-item proposal within 24 business hours — including coordination allowance for kickoff, meetings, redlines & R&R.
          </p>
          <Button size="lg" className="w-full md:w-auto px-12 font-semibold shadow-md" onClick={handleSendEmail} disabled={emailSent || emailMutation.isPending}>
            {emailMutation.isPending ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : emailSent ? <CheckCircle className="w-5 h-5 mr-2" /> : <Mail className="w-5 h-5 mr-2" />}
            {emailSent ? "Official Quote Requested" : "Send Me the Official Quote + All Reports"}
          </Button>
          <p className="text-[11px] text-muted-foreground mt-5 italic font-mono">Zero obligation. No spam. Files stay private.</p>
        </CardContent>
      </Card>

      <Disclaimer variant="banner" />

      <div className="flex items-center justify-between pt-6 border-t border-border">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="mr-2 w-4 h-4" /> Adjust Parameters
        </Button>
        <div className="flex items-center gap-3">
          {savedProjectId && (
            <a href={`${import.meta.env.BASE_URL.replace(/\/$/, "")}/project/${savedProjectId}`}>
              <Button variant="outline" className="text-secondary border-secondary/30 hover:bg-secondary/5">
                <FileText className="w-4 h-4 mr-2" /> View Project
              </Button>
            </a>
          )}
          <Button variant="ghost" onClick={onReset} className="text-muted-foreground hover:text-primary">
            Start New Project
          </Button>
        </div>
      </div>

      <TrainingUpload
        serviceType="estimator"
        projectName={projectInfo?.projectName || undefined}
        originalResult={scopeData}
      />
    </div>
  );
}
