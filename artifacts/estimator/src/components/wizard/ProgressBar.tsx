import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

interface ProgressBarProps {
  currentStep: number;
}

const steps = [
  { label: "Project Info", icon: "01" },
  { label: "Upload", icon: "02" },
  { label: "AI Analysis", icon: "03" },
  { label: "Parameters", icon: "04" },
  { label: "Reports", icon: "05" },
];

export function ProgressBar({ currentStep }: ProgressBarProps) {
  return (
    <div className="w-full bg-warm-white border-b border-border sticky top-[73px] z-40">
      <div className="container mx-auto px-4 py-3.5">
        <div className="flex items-center justify-between max-w-3xl mx-auto relative">
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-0.5 bg-border rounded-full" />

          <div
            className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 rounded-full transition-all duration-700 ease-out gold-gradient"
            style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
          />

          {steps.map((step, index) => {
            const stepNum = index + 1;
            const isActive = stepNum === currentStep;
            const isDone = stepNum < currentStep;

            return (
              <div key={step.label} className="flex flex-col items-center gap-1.5 relative">
                <div
                  className={cn(
                    "w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-500",
                    isActive
                      ? "bg-primary text-white scale-110 shadow-lg shadow-primary/25 ring-4 ring-secondary/20"
                      : isDone
                        ? "gold-gradient text-primary shadow-md shadow-secondary/15"
                        : "bg-white border-2 border-border text-muted-foreground"
                  )}
                >
                  {isDone ? <Check className="w-4 h-4" strokeWidth={3} /> : step.icon}
                </div>
                <span
                  className={cn(
                    "text-[10px] font-semibold hidden md:block w-20 text-center transition-colors duration-300 tracking-wide uppercase",
                    isActive
                      ? "text-primary"
                      : isDone
                        ? "text-secondary"
                        : "text-muted-foreground/60"
                  )}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
