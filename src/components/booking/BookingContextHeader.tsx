import { ChevronDown, ChevronUp, Clock } from "lucide-react";
import { useState } from "react";
import { getServiceIcon } from "@/lib/service-icon";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { useIsMobile } from "@/hooks/use-mobile";

interface BookingContextHeaderProps {
  serviceDetails?: any;
  subServiceDetails?: any;
}

export function BookingContextHeader({ serviceDetails, subServiceDetails }: BookingContextHeaderProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const isMobile = useIsMobile();

  if (!serviceDetails && !subServiceDetails) return null;

  const ServiceIcon = serviceDetails?.icon ? getServiceIcon(serviceDetails.icon) : null;

  return (
    <Card className={cn(
      "mb-6 transition-all duration-300 bg-linear-to-r from-primary/5 to-accent/5 border-primary/20",
      isCollapsed && isMobile && "py-2"
    )}>
      <div className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {ServiceIcon && (
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <ServiceIcon className="w-5 h-5 text-primary" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h3 className="font-heading font-semibold text-foreground truncate">
                {subServiceDetails?.name || serviceDetails?.title}
              </h3>
              {!isCollapsed && (
                <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground flex-wrap">
                  {subServiceDetails?.estimated_time && (
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span className="font-body">{subServiceDetails.estimated_time}</span>
                    </div>
                  )}
                  {subServiceDetails?.price_range && (
                    <div className="flex items-center gap-1">
                      <span className="font-body">{subServiceDetails.price_range}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          {isMobile && (
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="ml-2 p-1 hover:bg-muted rounded-full transition-colors shrink-0"
              aria-label={isCollapsed ? "Expand" : "Collapse"}
            >
              {isCollapsed ? (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronUp className="w-4 h-4 text-muted-foreground" />
              )}
            </button>
          )}
        </div>
      </div>
    </Card>
  );
}
