import { Upload, Brain, FileOutput, ArrowRight } from "lucide-react";

const steps = [
  {
    icon: <Upload className="w-8 h-8" />,
    step: "01",
    title: "Upload Your Drawings",
    description: "Drop your architectural PDFs — floor plans, RCPs, elevations, schedules, detail sheets. Any standard construction document format. Takes 30 seconds.",
    highlight: "PDF, JPG, PNG, TIFF accepted",
  },
  {
    icon: <Brain className="w-8 h-8" />,
    step: "02",
    title: "AI Reads Every Page",
    description: "Our AI processes each sheet like a senior estimator — extracting levels, rooms, millwork items, quantities, and cross-referencing between drawings to flag gaps.",
    highlight: "Same analysis your team does in 2-3 days",
  },
  {
    icon: <FileOutput className="w-8 h-8" />,
    step: "03",
    title: "Download Your Package",
    description: "Receive your complete intelligence package: Takeoff, Scope PDF, Estimation Excel, RFI Log, Risk Report, and Project Intel — ready to send or present.",
    highlight: "6 professional reports, under 15 minutes",
  },
];

export function HowItWorks() {
  return (
    <section className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center mb-14 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/5 border border-primary/10 text-xs font-mono text-primary/60 tracking-wider uppercase">
            How It Works
          </div>
          <h2 className="text-3xl md:text-4xl font-display font-bold text-primary">
            Three Steps to a Complete <span className="text-gold-gradient italic">Project Package</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            No training required. No software to install. Upload and go.
          </p>
        </div>

        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            <div className="hidden md:block absolute top-10 left-[calc(33.333%+1rem)] right-[calc(33.333%+1rem)] h-px">
              <div className="w-full h-px bg-gradient-to-r from-secondary/20 via-secondary/40 to-secondary/20" />
              <div className="absolute left-1/2 -top-1 w-2 h-2 rounded-full bg-secondary/30 -translate-x-1/2" />
            </div>

            {steps.map((s, i) => (
              <div key={i} className="text-center space-y-5 animate-fade-up relative" style={{ animationDelay: `${i * 120}ms` }}>
                <div className="relative mx-auto w-20 h-20">
                  <div className="w-20 h-20 rounded-2xl navy-gradient flex items-center justify-center text-secondary shadow-lg shadow-primary/20 group">
                    {s.icon}
                  </div>
                  <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full gold-gradient flex items-center justify-center text-xs font-bold text-primary shadow-md">
                    {s.step}
                  </div>
                </div>
                <h3 className="font-display font-bold text-xl text-primary">{s.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed max-w-xs mx-auto">{s.description}</p>
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary/[0.06] border border-secondary/15 text-[10px] font-mono text-gold-dim tracking-wider uppercase">
                  {s.highlight}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
