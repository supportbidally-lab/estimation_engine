import { useEffect, useState } from "react";
import { Button, Card, CardContent } from "@/components/ui";
import { ArrowLeft, Download, Mail, Loader2, CheckCircle, FileText, Table, Send } from "lucide-react";
import { WaitingAnimation } from "./WaitingAnimation";
import { useToast } from "@/hooks/use-toast";
import {
  useGenerateReports,
  useSendEstimateEmail,
  type ScopeData,
  type ProjectInfo,
  type EstimateParams,
  type EstimateResult
} from "@workspace/api-client-react";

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

  useEffect(() => {
    if (scopeData && projectInfo) {
      generateMutation.mutate({
        data: { scope: scopeData, projectInfo, params }
      }, {
        onSuccess: (res: any) => {
          if (res.ok && res.estimate) {
            setEstimate(res.estimate);
            setPdfBase64(res.pdf || null);
            setExcelBase64(res.excel || null);
            setPdfUrl(res.pdfDownloadUrl || null);
            setExcelUrl(res.excelDownloadUrl || null);
            toast({ title: "Reports generated successfully!" });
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
          {generateMutation.isError ? "Network error \u2014 could not reach the server." : generateMutation.data?.error || "An unknown error occurred."}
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
          <h2 className="text-3xl md:text-4xl font-display font-bold text-primary">Building Your Reports...</h2>
          <p className="text-muted-foreground text-lg">Generating Scope PDF and Estimation Excel Workbook.</p>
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

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-up">
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-xs font-mono text-gold-dim tracking-wider uppercase">
          Step 5 of 5
        </div>
        <h2 className="text-3xl md:text-4xl font-display font-bold text-primary">Scope Extracted. Reports Ready.</h2>
        <p className="text-muted-foreground text-lg">Download your reports and submit to receive a binding revised quote within 24 hours.</p>
      </div>

      <div className="navy-gradient rounded-2xl p-8 md:p-12 text-center text-white shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-secondary/[0.06] rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 left-0 w-60 h-60 bg-secondary/[0.04] rounded-full blur-3xl translate-y-1/2 -translate-x-1/4" />
        <div className="relative z-10">
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-[0.3em] mb-6">Ballpark Estimate &mdash; Indicative Only</div>
          <div className="text-5xl md:text-7xl font-display font-bold text-gold-gradient mb-4 tracking-tight">
            ${estimate.priceLow.toLocaleString()} &ndash; ${estimate.priceHigh.toLocaleString()}
          </div>
          <div className="text-lg text-white/60 font-mono mb-8">{estimate.totalHoursLow}&ndash;{estimate.totalHoursHigh} hours</div>
          <div className="divider-gold max-w-sm mx-auto mb-6" />
          <div className="text-xs text-white/40 italic max-w-2xl mx-auto leading-relaxed">
            Based on AI scope extraction + your parameters. A2Z will review and send a binding revised quote within 24 hrs.
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <a href={pdfUrl || "#"} target="_blank" rel="noopener noreferrer" className={!pdfUrl ? "pointer-events-none" : ""}>
          <Card className="card-hover cursor-pointer h-full border-border/60 overflow-hidden group">
            <div className="h-0.5 w-full bg-red-400/40 group-hover:bg-red-500 transition-colors" />
            <CardContent className="p-6 pt-6 text-center space-y-4">
              <div className="w-14 h-14 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mx-auto group-hover:scale-110 transition-transform shadow-sm">
                <FileText className="w-7 h-7" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg text-primary">Scope PDF</h3>
                <p className="text-xs text-muted-foreground mt-1.5">Level &rarr; Room &rarr; Item breakdown</p>
              </div>
              <Button variant="outline" className="w-full" disabled={!pdfUrl}>
                <Download className="w-4 h-4 mr-2" /> Download PDF
              </Button>
            </CardContent>
          </Card>
        </a>

        <a href={excelUrl || "#"} target="_blank" rel="noopener noreferrer" className={!excelUrl ? "pointer-events-none" : ""}>
          <Card className="card-hover cursor-pointer h-full border-border/60 overflow-hidden group">
            <div className="h-0.5 w-full bg-green-400/40 group-hover:bg-green-500 transition-colors" />
            <CardContent className="p-6 pt-6 text-center space-y-4">
              <div className="w-14 h-14 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center mx-auto group-hover:scale-110 transition-transform shadow-sm">
                <Table className="w-7 h-7" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg text-primary">Estimation Excel</h3>
                <p className="text-xs text-muted-foreground mt-1.5">Fully editable hours breakdown</p>
              </div>
              <Button variant="outline" className="w-full" disabled={!excelUrl}>
                <Download className="w-4 h-4 mr-2" /> Download Excel
              </Button>
            </CardContent>
          </Card>
        </a>

        <Card role="button" tabIndex={0} aria-label="Send formal estimate email" onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSendEmail(); } }} className="navy-gradient border-none shadow-xl text-white group cursor-pointer overflow-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none" onClick={handleSendEmail}>
          <div className="h-0.5 w-full gold-gradient" />
          <CardContent className="p-6 pt-6 text-center space-y-4">
            <div className="w-14 h-14 gold-gradient text-primary rounded-2xl flex items-center justify-center mx-auto group-hover:scale-110 transition-transform shadow-lg shadow-secondary/30">
              {emailSent ? <CheckCircle className="w-7 h-7" /> : <Send className="w-7 h-7" />}
            </div>
            <div>
              <h3 className="font-display font-bold text-lg text-white">Send Formal Estimate</h3>
              <p className="text-xs text-white/50 mt-1.5">Email reports to your inbox</p>
            </div>
            <Button variant="secondary" className="w-full font-semibold" disabled={emailSent || emailMutation.isPending}>
              {emailMutation.isPending ? "Sending..." : emailSent ? "Sent!" : "Send Now"}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="border-secondary/20 shadow-lg shadow-secondary/[0.05] relative overflow-hidden">
        <div className="h-1 w-full gold-gradient" />
        <CardContent className="p-8 md:p-12 text-center">
          <h3 className="text-2xl font-display font-bold text-primary mb-4">Get Your Official Revised Quote</h3>
          <p className="text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
            Our estimators will verify this scope against your drawings and send a binding line-item proposal within 24 business hours &mdash; including coordination allowance for kickoff, meetings, redlines & R&R.
          </p>
          <Button size="lg" className="w-full md:w-auto px-12 font-semibold shadow-md" onClick={handleSendEmail} disabled={emailSent || emailMutation.isPending}>
            {emailMutation.isPending ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : emailSent ? <CheckCircle className="w-5 h-5 mr-2" /> : <Mail className="w-5 h-5 mr-2" />}
            {emailSent ? "Official Quote Requested" : "Send Me the Official Quote + Attachments"}
          </Button>
          <p className="text-[11px] text-muted-foreground mt-5 italic font-mono">Zero obligation. No spam. Files stay private.</p>
        </CardContent>
      </Card>

      <div className="flex justify-between pt-6 border-t border-border">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="mr-2 w-4 h-4" /> Adjust Parameters
        </Button>
        <Button variant="ghost" onClick={onReset} className="text-muted-foreground hover:text-primary">
          Start New Estimate
        </Button>
      </div>
    </div>
  );
}
