import { Clock, Sun, Sunset, Moon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";

interface TimeSlot {
  value: string;
  label: string;
  period: "morning" | "afternoon" | "evening";
  isPopular?: boolean;
}

interface TimeSlotPickerProps {
  value?: string;
  onChange: (value: string) => void;
  selectedDate?: Date;
}

export const timeSlots: TimeSlot[] = [
  { value: "9:00 AM - 11:00 AM", label: "9:00 - 11:00 AM", period: "morning", isPopular: true },
  { value: "11:00 AM - 1:00 PM", label: "11:00 - 1:00 PM", period: "morning" },
  { value: "1:00 PM - 3:00 PM", label: "1:00 - 3:00 PM", period: "afternoon", isPopular: true },
  { value: "3:00 PM - 5:00 PM", label: "3:00 - 5:00 PM", period: "afternoon" },
  { value: "5:00 PM - 7:00 PM", label: "5:00 - 7:00 PM", period: "evening", isPopular: true },
  { value: "7:00 PM - 9:00 PM", label: "7:00 - 9:00 PM", period: "evening" },
];

const isPastTimeSlot = (slot: string, date?: Date): boolean => {
  if (!date) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const selectedDate = new Date(date);
  selectedDate.setHours(0, 0, 0, 0);
  
  if (selectedDate > today) return false;
  if (selectedDate < today) return true;

  const currentHour = new Date().getHours();
  const slotStartHour = parseInt(slot.split(":")[0] ?? "0");
  const isPM = slot.includes("PM") && !slot.startsWith("12");
  const adjustedHour = isPM ? slotStartHour + 12 : slotStartHour;

  return adjustedHour < currentHour;
};

const getPeriodIcon = (period: string) => {
  switch (period) {
    case "morning":
      return Sun;
    case "afternoon":
      return Sunset;
    case "evening":
      return Moon;
    default:
      return Clock;
  }
};

export function TimeSlotPicker({ value, onChange, selectedDate }: TimeSlotPickerProps) {
  const periods = {
    morning: timeSlots.filter(s => s.period === "morning"),
    afternoon: timeSlots.filter(s => s.period === "afternoon"),
    evening: timeSlots.filter(s => s.period === "evening"),
  };

  return (
    <div className="space-y-6">
      <Label className="flex items-center gap-2 font-body">
        <Clock className="w-4 h-4 text-primary" />
        Select Your Preferred Time
      </Label>

      {Object.entries(periods).map(([period, slots]) => {
        const Icon = getPeriodIcon(period);
        
        return (
          <div key={period} className="space-y-3">
            <div className="flex items-center gap-2">
              <Icon className="w-4 h-4 text-muted-foreground" />
              <h4 className="text-sm font-body font-semibold text-foreground capitalize">
                {period}
              </h4>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {slots.map((slot) => {
                const isSelected = value === slot.value;
                const isPast = isPastTimeSlot(slot.value, selectedDate);
                
                return (
                  <Card
                    key={slot.value}
                    className={cn(
                      "relative cursor-pointer transition-all duration-200 hover:shadow-md",
                      isSelected && "border-primary bg-primary/5 shadow-md",
                      isPast && "opacity-50 cursor-not-allowed",
                      !isSelected && !isPast && "hover:border-primary/50"
                    )}
                    onClick={() => !isPast && onChange(slot.value)}
                  >
                    <div className="p-3">
                      <div className="text-center">
                        <p className={cn(
                          "font-body font-medium text-sm",
                          isSelected ? "text-primary" : "text-foreground"
                        )}>
                          {slot.label}
                        </p>
                      </div>
                      
                      {slot.isPopular && !isPast && (
                        <div className="absolute -top-2 -right-2">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-body bg-accent text-accent-foreground">
                            Popular
                          </span>
                        </div>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        );
      })}

      <p className="text-xs font-body text-muted-foreground">
        Time slots are in Indian Standard Time (IST). Past time slots for today are disabled.
      </p>
    </div>
  );
}
