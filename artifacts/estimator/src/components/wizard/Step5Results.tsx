import { useEffect, useState } from "react";
import { Button, Card, CardContent } from "@/components/ui";
import { ArrowLeft, Download, Mail, Loader2, CheckCircle } from "lucide-react";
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
        <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto">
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
      <div className="max-w-3xl mx-auto py-20 text-center space-y-6">
        <Loader2 className="w-16 h-16 text-secondary animate-spin mx-auto" />
        <h2 className="text-2xl font-display font-bold text-primary">Building Your Reports...</h2>
        <p className="text-muted-foreground">Generating Scope PDF and Estimation Excel Workbook.</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center space-y-2">
        <div className="inline-block px-3 py-1 bg-secondary/20 text-primary font-mono text-sm font-bold rounded-full mb-2">Step 5 of 5</div>
        <h2 className="text-3xl font-display font-bold text-primary">Scope Extracted. Reports Ready.</h2>
        <p className="text-muted-foreground text-lg">Download your reports and submit to receive a binding revised quote within 24 hours.</p>
      </div>

      {/* Hero Estimate Box */}
      <div className="bg-primary rounded-2xl p-8 md:p-12 text-center text-white shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-secondary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
        <div className="relative z-10">
          <div className="text-sm font-mono text-white/50 uppercase tracking-widest mb-4">Ballpark Estimate — Indicative Only</div>
          <div className="text-5xl md:text-6xl font-bold text-secondary mb-4 tracking-tight">
            ${estimate.priceLow.toLocaleString()} – ${estimate.priceHigh.toLocaleString()}
          </div>
          <div className="text-lg text-white/80 font-mono mb-6">{estimate.totalHoursLow}–{estimate.totalHoursHigh} hours</div>
          <div className="text-sm text-white/50 italic max-w-2xl mx-auto">
            Based on AI scope extraction + your parameters. A2Z will review and send a binding revised quote within 24 hrs.
          </div>
        </div>
      </div>

      {/* Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <a href={pdfUrl || "#"} target="_blank" rel="noopener noreferrer" className={!pdfUrl ? "pointer-events-none" : ""}>
          <Card className="hover:border-primary transition-colors group cursor-pointer h-full">
            <CardContent className="p-6 text-center space-y-4">
              <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                <Download className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-primary">Scope PDF</h3>
                <p className="text-sm text-muted-foreground mt-1">Level → Room → Item breakdown</p>
              </div>
              <Button variant="outline" className="w-full" disabled={!pdfUrl}>Download PDF</Button>
            </CardContent>
          </Card>
        </a>

        <a href={excelUrl || "#"} target="_blank" rel="noopener noreferrer" className={!excelUrl ? "pointer-events-none" : ""}>
          <Card className="hover:border-primary transition-colors group cursor-pointer h-full">
            <CardContent className="p-6 text-center space-y-4">
              <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                <Download className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-primary">Estimation Excel</h3>
                <p className="text-sm text-muted-foreground mt-1">Fully editable hours breakdown</p>
              </div>
              <Button variant="outline" className="w-full" disabled={!excelUrl}>Download Excel</Button>
            </CardContent>
          </Card>
        </a>

        <Card className="bg-primary border-none shadow-lg text-white group cursor-pointer" onClick={handleSendEmail}>
          <CardContent className="p-6 text-center space-y-4">
            <div className="w-12 h-12 bg-secondary text-primary rounded-full flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              {emailSent ? <CheckCircle className="w-6 h-6" /> : <Mail className="w-6 h-6" />}
            </div>
            <div>
              <h3 className="font-bold text-lg text-white">Send Formal Estimate</h3>
              <p className="text-sm text-white/70 mt-1">Email reports to your inbox</p>
            </div>
            <Button variant="secondary" className="w-full" disabled={emailSent || emailMutation.isPending}>
              {emailMutation.isPending ? "Sending..." : emailSent ? "Sent!" : "Send Now"}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* CTA Section */}
      <div className="bg-white border-2 border-secondary/30 rounded-2xl p-8 md:p-12 text-center shadow-lg relative overflow-hidden">
        <div className="absolute top-0 w-full h-1 bg-secondary left-0" />
        <h3 className="text-2xl font-display font-bold text-primary mb-4">Get Your Official Revised Quote</h3>
        <p className="text-muted-foreground mb-8 max-w-2xl mx-auto">
          Our estimators will verify this scope against your drawings and send a binding line-item proposal within 24 business hours — including coordination allowance for kickoff, meetings, redlines & R&R.
        </p>
        <Button size="lg" className="w-full md:w-auto px-12" onClick={handleSendEmail} disabled={emailSent || emailMutation.isPending}>
          {emailMutation.isPending ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : emailSent ? <CheckCircle className="w-5 h-5 mr-2" /> : <Mail className="w-5 h-5 mr-2" />}
          {emailSent ? "Official Quote Requested ✓" : "Send Me the Official Quote + Attachments"}
        </Button>
        <p className="text-xs text-muted-foreground mt-4 italic">Zero obligation. No spam. Files stay private.</p>
      </div>

      <div className="flex justify-between pt-6 border-t border-border">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="mr-2 w-4 h-4" /> Adjust Parameters
        </Button>
        <Button variant="ghost" onClick={onReset}>
          Start New Estimate
        </Button>
      </div>
    </div>
  );
}
