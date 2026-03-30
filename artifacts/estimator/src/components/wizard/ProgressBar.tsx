import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

interface ProgressBarProps {
  currentStep: number;
}

export function ProgressBar({ currentStep }: ProgressBarProps) {
  const steps = [
    "Your Info",
    "Upload Files",
    "AI Analysis",
    "Parameters",
    "Estimate"
  ];

  return (
    <div className="w-full bg-white border-b border-border shadow-sm sticky top-20 z-40">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between max-w-4xl mx-auto relative">
          {/* Connecting line */}
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-muted rounded-full -z-10" />
          
          {/* Active progress line */}
          <div 
            className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-secondary rounded-full -z-10 transition-all duration-500 ease-in-out" 
            style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
          />

          {steps.map((label, index) => {
            const stepNum = index + 1;
            const isActive = stepNum === currentStep;
            const isDone = stepNum < currentStep;

            return (
              <div key={label} className="flex flex-col items-center gap-2">
                <div 
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 border-2",
                    isActive ? "bg-primary border-primary text-white scale-110 shadow-lg shadow-primary/20" : 
                    isDone ? "bg-secondary border-secondary text-primary" : 
                    "bg-white border-muted-foreground/30 text-muted-foreground"
                  )}
                >
                  {isDone ? <Check className="w-4 h-4" /> : stepNum}
                </div>
                <span className={cn(
                  "text-xs font-semibold hidden md:block absolute mt-10 w-24 text-center transition-colors",
                  isActive ? "text-primary" : isDone ? "text-secondary" : "text-muted-foreground"
                )}>
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
