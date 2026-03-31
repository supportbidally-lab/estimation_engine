import { Upload, Brain, FileOutput } from "lucide-react";

const steps = [
  {
    icon: <Upload className="w-8 h-8" />,
    step: "01",
    title: "Upload Drawings",
    description: "Drop your architectural PDFs — floor plans, RCPs, elevations, schedules. Our engine accepts any standard construction document format.",
  },
  {
    icon: <Brain className="w-8 h-8" />,
    step: "02",
    title: "AI Analyses Everything",
    description: "Our AI reads every sheet like a senior estimator — extracting levels, rooms, millwork items, quantities, and flagging coordination issues.",
  },
  {
    icon: <FileOutput className="w-8 h-8" />,
    step: "03",
    title: "Download Your Reports",
    description: "Receive your complete project package: Takeoff, Scope PDF, Estimation Excel, RFI Log, Risk Report — all in under 15 minutes.",
  },
];

export function HowItWorks() {
  return (
    <section className="py-16 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/5 border border-primary/10 text-xs font-mono text-primary/60 tracking-wider uppercase">
            How It Works
          </div>
          <h2 className="text-3xl md:text-4xl font-display font-bold text-primary">
            Three Steps to a Complete <span className="text-gold-gradient italic">Project Package</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {steps.map((s, i) => (
            <div key={i} className="text-center space-y-5 animate-fade-up" style={{ animationDelay: `${i * 120}ms` }}>
              <div className="relative mx-auto w-20 h-20">
                <div className="w-20 h-20 rounded-2xl navy-gradient flex items-center justify-center text-secondary shadow-lg shadow-primary/20">
                  {s.icon}
                </div>
                <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full gold-gradient flex items-center justify-center text-xs font-bold text-primary shadow-md">
                  {s.step}
                </div>
              </div>
              <h3 className="font-display font-bold text-xl text-primary">{s.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-xs mx-auto">{s.description}</p>
              {i < steps.length - 1 && (
                <div className="hidden md:block absolute top-10 right-0 w-12 text-border">
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
