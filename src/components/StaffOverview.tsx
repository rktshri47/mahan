import { Card, CardContent } from "@/components/ui/card";

interface StaffOverviewProps {
  scope: string;
  items: { label: string; value: number }[];
}

/** A short, real count of the work inside a staff member's own area. */
export function StaffOverview({ scope, items }: StaffOverviewProps) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-semibold">Overview</h2>
        <p className="text-muted-foreground break-words">{scope}</p>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map((item) => (
          <Card key={item.label}>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">{item.label}</p>
              <p className="text-2xl font-bold text-foreground">{item.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
