import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { staffRoleLabel, staffRoleQuery } from "@/lib/staff";
import { StaffManagement } from "@/components/StaffManagement";
import { WalletRulesCard } from "@/components/WalletRulesCard";
import { ApprovalLimitCard } from "@/components/ApprovalLimitCard";
import { ActivityRecord } from "@/components/ActivityRecord";

export function AdminSettings() {
  const { user } = useAuth();
  const { data: staffRole, isLoading } = useQuery(staffRoleQuery(user?.id));

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading settings…</p>;

  if (staffRole !== "super_admin") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Settings & Staff</CardTitle>
          <CardDescription>
            Only the Super Admin can open staff, rules and the Activity Record.
            {staffRole ? ` Your role is ${staffRoleLabel(staffRole)}.` : ""}
          </CardDescription>
        </CardHeader>
        <CardContent />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Settings & Staff</h2>
        <p className="text-muted-foreground">Your team, the rules everyone works under, and a record of what was done.</p>
      </div>
      <Tabs defaultValue="staff">
        <TabsList>
          <TabsTrigger value="staff">Staff</TabsTrigger>
          <TabsTrigger value="rules">Rules & limits</TabsTrigger>
          <TabsTrigger value="activity">Activity Record</TabsTrigger>
        </TabsList>
        <TabsContent value="staff" className="pt-4">
          <StaffManagement />
        </TabsContent>
        <TabsContent value="rules" className="space-y-6 pt-4">
          <ApprovalLimitCard />
          <WalletRulesCard />
        </TabsContent>
        <TabsContent value="activity" className="pt-4">
          <ActivityRecord />
        </TabsContent>
      </Tabs>
    </div>
  );
}
