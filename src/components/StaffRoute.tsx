import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Navigate } from "@/lib/router-compat";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { staffRoleQuery } from "@/lib/staff";

/** Opens the staff dashboard for admins and for every active staff role; the database limits what each one can see and do. */
const StaffRoute = ({ children }: { children: ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const { hasRole, loading: roleLoading } = useUserRole();
  const { data: staffRole, isLoading: staffLoading } = useQuery(staffRoleQuery(user?.id));

  if (authLoading || roleLoading || staffLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="font-body text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (!hasRole("admin") && !staffRole) return <Navigate to="/" replace />;
  return <>{children}</>;
};

export default StaffRoute;
