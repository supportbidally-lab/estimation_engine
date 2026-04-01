import { CheckCircle, Circle } from "lucide-react";

interface Step {
  key: string;
  label: string;
  icon: React.ReactNode;
}

interface SetupProgressProps {
  steps: Step[];
  currentStep: number;
  completedSteps: string[];
}

export function SetupProgress({ steps, currentStep, completedSteps }: SetupProgressProps) {
  return (
    <div className="w-full">
      <div className="flex items-center justify-between relative">
        <div className="absolute top-5 left-0 right-0 h-0.5 bg-border z-0" />
        <div
          className="absolute top-5 left-0 h-0.5 bg-secondary z-0 transition-all duration-500"
          style={{ width: `${(Math.max(0, currentStep) / (steps.length - 1)) * 100}%` }}
        />

        {steps.map((step, i) => {
          const isCompleted = completedSteps.includes(step.key);
          const isCurrent = i === currentStep;
          const isPast = i < currentStep;

          return (
            <div key={step.key} className="flex flex-col items-center relative z-10">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                  isCompleted
                    ? "bg-secondary border-secondary text-white"
                    : isCurrent
                    ? "bg-white border-secondary text-secondary shadow-md"
                    : isPast
                    ? "bg-secondary/20 border-secondary/40 text-secondary"
                    : "bg-white border-border text-muted-foreground"
                }`}
              >
                {isCompleted ? <CheckCircle className="w-5 h-5" /> : step.icon}
              </div>
              <span
                className={`text-[10px] mt-2 font-medium text-center max-w-[70px] leading-tight ${
                  isCurrent ? "text-secondary font-bold" : isCompleted ? "text-secondary" : "text-muted-foreground"
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
