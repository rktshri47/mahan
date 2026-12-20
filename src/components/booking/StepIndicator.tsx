import { Check, Calendar, MapPin, Users, CreditCard, FileText, Wrench, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface Step {
  number: number;
  label: string;
  icon: any;
}

interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
}

export function StepIndicator({ currentStep, totalSteps }: StepIndicatorProps) {
  // 7-step booking flow
  const steps: Step[] = [
    { number: 1, label: "Service", icon: Wrench },
    { number: 2, label: "Sub-Service", icon: FileText },
    { number: 3, label: "Details", icon: Calendar },
    { number: 4, label: "Provider", icon: Users },
    { number: 5, label: "Review", icon: FileText },
    { number: 6, label: "Payment", icon: CreditCard },
    { number: 7, label: "Confirmation", icon: CheckCircle },
  ];

  const displaySteps = steps.slice(0, totalSteps);

  return (
    <div className="w-full py-4">
      {/* Desktop View */}
      <div className="hidden md:flex items-center justify-between">
        {displaySteps.map((step, index) => {
          const isActive = currentStep === step.number;
          const isCompleted = currentStep > step.number;
          const Icon = step.icon;

          return (
            <div key={step.number} className="flex items-center flex-1">
              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300",
                    isCompleted && "bg-primary text-primary-foreground",
                    isActive && "bg-primary text-primary-foreground ring-4 ring-primary/20",
                    !isActive && !isCompleted && "bg-muted text-muted-foreground"
                  )}
                >
                  {isCompleted ? (
                    <Check className="w-5 h-5" />
                  ) : (
                    <Icon className="w-5 h-5" />
                  )}
                </div>
                <span
                  className={cn(
                    "text-xs mt-2 font-body transition-colors duration-300",
                    isActive && "text-primary font-semibold",
                    isCompleted && "text-foreground",
                    !isActive && !isCompleted && "text-muted-foreground"
                  )}
                >
                  {step.label}
                </span>
              </div>
              {index < displaySteps.length - 1 && (
                <div className="flex-1 h-0.5 mx-2 mb-6">
                  <div
                    className={cn(
                      "h-full transition-all duration-300",
                      isCompleted ? "bg-primary" : "bg-muted"
                    )}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Mobile View */}
      <div className="md:hidden">
        <div className="flex items-center justify-center gap-1">
          {displaySteps.map((step) => {
            const isActive = currentStep === step.number;
            const isCompleted = currentStep > step.number;

            return (
              <div
                key={step.number}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  isActive && "w-8 bg-primary",
                  isCompleted && "w-6 bg-primary",
                  !isActive && !isCompleted && "w-6 bg-muted"
                )}
              />
            );
          })}
        </div>
        <div className="text-center mt-2">
          <span className="text-sm font-body text-muted-foreground">
            {displaySteps.find(s => s.number === currentStep)?.label}
          </span>
          <span className="text-xs font-body text-muted-foreground ml-2">
            ({currentStep}/{totalSteps})
          </span>
        </div>
      </div>
    </div>
  );
}
