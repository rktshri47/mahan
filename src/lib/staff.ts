import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type StaffRole =
  | "super_admin"
  | "admin"
  | "operations_manager"
  | "finance_manager"
  | "support_manager"
  | "state_manager"
  | "city_manager";

interface StaffRoleInfo {
  value: StaffRole;
  label: string;
  /** Central roles work for the whole country; regional roles need a city or state. */
  scope: "central" | "regional";
  summary: string;
}

export const STAFF_ROLES: StaffRoleInfo[] = [
  { value: "super_admin", label: "Super Admin (Owner)", scope: "central", summary: "Full control, including staff and settings" },
  { value: "admin", label: "Admin", scope: "central", summary: "Runs the whole dashboard, except staff and settings" },
  { value: "operations_manager", label: "Operations Manager", scope: "central", summary: "Providers and bookings, all cities" },
  { value: "finance_manager", label: "Finance Manager", scope: "central", summary: "Wallets, payouts, refunds and credit" },
  { value: "support_manager", label: "Support Manager", scope: "central", summary: "Customer and provider help" },
  { value: "state_manager", label: "State / Zone Manager", scope: "regional", summary: "Providers and bookings in their states or cities" },
  { value: "city_manager", label: "City Manager", scope: "regional", summary: "Providers and bookings in their city" },
];

const roleInfo = (role: string | null | undefined) => STAFF_ROLES.find((item) => item.value === role);

export const staffRoleLabel = (role: string | null | undefined): string => roleInfo(role)?.label ?? "Staff";

/** State/Zone and City Managers work in chosen places; central roles cover the whole country. */
export const needsArea = (role: string | null | undefined): boolean => roleInfo(role)?.scope === "regional";

/** Roles that open the full admin dashboard. */
export const hasFullDashboard = (role: string | null | undefined): boolean => role === "super_admin" || role === "admin";

export interface StaffArea {
  city_id: string | null;
  state: string | null;
  /** null means every category. */
  category_id: string | null;
}

/** Why this role and its areas cannot be saved, or null when they can. */
export function staffAreaError(role: string, areas: StaffArea[]): string | null {
  if (!needsArea(role)) return null;
  if (areas.length === 0) return "Choose at least one city or state for this role.";
  if (role === "city_manager" && areas.some((area) => !area.city_id)) return "A City Manager needs a city.";
  if (areas.some((area) => !area.city_id && !(area.state ?? "").trim())) return "Choose a city or a state.";
  return null;
}

/** A refund, credit or payout strictly above the limit needs the Super Admin. */
export function isLargeAmount(amount: number | null | undefined, limit: number | null | undefined): boolean {
  if (amount == null || limit == null) return false;
  return Math.abs(amount) > limit;
}

const FIELD_LABELS: Record<string, string> = {
  status: "Status",
  provider_id: "Provider",
  booking_date: "Date",
  booking_time: "Time",
  total_amount: "Job amount",
  advance_amount: "Advance",
  commission_amount: "Commission",
  commission_status: "Commission status",
  payment_status: "Payment",
  entry_type: "Entry",
  amount: "Amount",
  reference: "Reference",
  notes: "Reason",
  admin_notes: "Note",
  is_active: "Active",
  price_range: "Price",
  category_id: "Category",
  role: "Role",
  recommendation: "City recommendation",
  note: "Note",
  staff_role: "Staff role",
  areas: "Areas",
  large_amount_limit: "Large-amount limit",
  min_balance: "Minimum balance",
  min_balance_override: "Own minimum balance",
  default_commission: "Suggested commission",
  recharge_upi_id: "Recharge UPI",
  recharge_payee_name: "Payee name",
  demo_payments_enabled: "Demo payments",
  booking_charge: "Booking charge",
};

const MONEY_FIELDS = new Set([
  "total_amount", "advance_amount", "commission_amount", "amount", "large_amount_limit",
  "min_balance", "min_balance_override", "default_commission", "booking_charge",
]);

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function showValue(field: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "none";
  if (typeof value === "boolean") return value ? "on" : "off";
  if (field === "staff_role" && typeof value === "string") return staffRoleLabel(value);
  if (MONEY_FIELDS.has(field) && typeof value === "number") return `₹${Math.abs(value).toLocaleString("en-IN")}`;
  if (typeof value === "string") return value.replace(/_/g, " ");
  return String(value);
}

/** Plain lines for an Activity Record entry, such as "Status: pending → approved". */
export function describeChanges(details: unknown, action: string): string[] {
  if (!isRecord(details)) return [];
  const lines: string[] = [];
  for (const [field, change] of Object.entries(details)) {
    if (!isRecord(change)) continue;
    const label = FIELD_LABELS[field] ?? field.replace(/_/g, " ");
    const from = change["from"];
    const to = change["to"];
    const isId = [from, to].some((value) => typeof value === "string" && UUID_PATTERN.test(value));
    if (isId) {
      lines.push(action === "update" ? `${label} changed` : `${label} set`);
    } else if (action === "update") {
      lines.push(`${label}: ${showValue(field, from)} → ${showValue(field, to)}`);
    } else if (to !== null && to !== undefined && to !== "") {
      lines.push(`${label}: ${showValue(field, to)}`);
    }
  }
  return lines;
}

export const ACTION_LABELS: Record<string, string> = { insert: "Added", update: "Changed", delete: "Removed" };

/** Sign-in emails made up for phone accounts are not real contact details. */
export const contactLine = (phone: string | null, email: string | null): string =>
  [phone, email && !email.endsWith("@phone.mangalhands.temp") ? email : null].filter(Boolean).join(" · ");

export interface StaffAreaRow extends StaffArea {
  city_name: string | null;
  category_title: string | null;
}

export interface StaffMember {
  user_id: string;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  staff_role: string;
  is_active: boolean;
  notes: string | null;
  areas: StaffAreaRow[];
}

const text = (value: unknown): string | null => (typeof value === "string" && value !== "" ? value : null);

function readAreas(value: unknown): StaffAreaRow[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).map((area) => ({
    city_id: text(area["city_id"]),
    city_name: text(area["city_name"]),
    state: text(area["state"]),
    category_id: text(area["category_id"]),
    category_title: text(area["category_title"]),
  }));
}

export const areaLabel = (area: StaffAreaRow): string =>
  `${area.city_name ?? (area.state ? `All of ${area.state}` : "Unknown place")} · ${area.category_title ?? "All categories"}`;

/** The signed-in person's staff role, or null when they are not staff. */
export const staffRoleQuery = (userId: string | undefined) =>
  queryOptions({
    queryKey: ["staff", "my-role", userId ?? null],
    queryFn: async (): Promise<string | null> => {
      const { data, error } = await supabase.rpc("current_staff_role");
      if (error) throw error;
      return data ?? null;
    },
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
  });

export const staffDirectoryQuery = queryOptions({
  queryKey: ["staff", "directory"],
  queryFn: async (): Promise<StaffMember[]> => {
    const { data, error } = await supabase.rpc("staff_directory");
    if (error) throw error;
    return (data ?? []).map((row) => ({
      user_id: row.user_id,
      full_name: row.full_name,
      phone: row.phone,
      email: row.email,
      staff_role: row.staff_role,
      is_active: row.is_active,
      notes: row.notes,
      areas: readAreas(row.assignments),
    }));
  },
});

export const largeAmountLimitQuery = queryOptions({
  queryKey: ["platform-settings", "large-amount-limit"],
  queryFn: async (): Promise<number | null> => {
    const { data, error } = await supabase.from("platform_settings").select("large_amount_limit").maybeSingle();
    if (error) throw error;
    return data?.large_amount_limit ?? null;
  },
});

/** What a staff member may do. The database decides; this mirrors it so the dashboard shows only what will work. */
export type StaffCapability =
  | "bookings_view"
  | "bookings_assign"
  | "bookings_pricing"
  | "bookings_change"
  | "providers_view"
  | "providers_review"
  | "providers_recommend"
  | "kyc_view"
  | "finance";

const LIMITED_ROLE_CAPABILITIES: Partial<Record<StaffRole, StaffCapability[]>> = {
  operations_manager: ["bookings_view", "bookings_assign", "bookings_pricing", "bookings_change", "providers_view", "providers_review", "kyc_view"],
  finance_manager: ["bookings_view", "providers_view", "finance"],
  support_manager: ["bookings_view", "bookings_change", "providers_view"],
  state_manager: ["bookings_view", "bookings_assign", "bookings_pricing", "bookings_change", "providers_view", "providers_recommend", "kyc_view"],
  city_manager: ["bookings_view", "bookings_assign", "bookings_change", "providers_view", "providers_recommend", "kyc_view"],
};

export function staffCan(role: string | null | undefined, capability: StaffCapability): boolean {
  if (hasFullDashboard(role)) return true;
  const known = roleInfo(role)?.value;
  if (!known) return false;
  return (LIMITED_ROLE_CAPABILITIES[known] ?? []).includes(capability);
}

const FULL_DASHBOARD_SECTIONS = [
  "overview", "providers", "bookings", "users", "services", "charges", "wallets", "blog", "analytics", "notifications", "settings",
];

/** The dashboard sections a role opens, in menu order. */
export function dashboardSections(role: string | null | undefined): string[] {
  if (hasFullDashboard(role)) return [...FULL_DASHBOARD_SECTIONS];
  if (!roleInfo(role)) return [];
  const sections = ["overview"];
  if (staffCan(role, "providers_view")) sections.push("providers");
  if (staffCan(role, "bookings_view")) sections.push("bookings");
  if (staffCan(role, "bookings_change")) sections.push("reschedules");
  if (staffCan(role, "finance")) sections.push("wallets");
  return sections;
}

export type ProviderAccess = "review" | "recommend" | "view";

/** review = headquarters approves or rejects; recommend = reads the application and KYC and recommends to headquarters; view = profile only. */
export function providerAccess(role: string | null | undefined): ProviderAccess {
  if (staffCan(role, "providers_review")) return "review";
  if (staffCan(role, "providers_recommend")) return "recommend";
  return "view";
}

/** A City or State Manager's recommendation that headquarters has not decided on yet. */
export interface OpenRecommendation {
  provider_id: string;
  recommendation: string;
  note: string | null;
  recommender_name: string | null;
  recommender_role: string | null;
  updated_at: string;
}

/** Why a recommendation cannot be sent, or null when it can. Recommending rejection needs a reason. */
export function recommendationError(recommendation: string | null, note: string): string | null {
  if (recommendation !== "approve" && recommendation !== "reject") return "Choose to recommend approval or rejection.";
  if (recommendation === "reject" && note.trim().length < 3) return "Give a reason for recommending rejection.";
  return null;
}

export const recommendationLabel = (recommendation: string): string =>
  recommendation === "approve" ? "Recommended for approval" : "Recommended for rejection";

/** Recommendations waiting for the headquarters decision, as far as this person may read them. */
export const openRecommendationsQuery = (enabled: boolean) =>
  queryOptions({
    queryKey: ["staff", "open-recommendations"],
    queryFn: async (): Promise<OpenRecommendation[]> => {
      const { data, error } = await supabase
        .from("provider_recommendations")
        .select("provider_id, recommendation, note, recommender_name, recommender_role, updated_at")
        .eq("status", "open");
      if (error) throw error;
      return data ?? [];
    },
    enabled,
    staleTime: 30 * 1000,
  });

/** The places and categories a State/Zone or City Manager looks after. */
export const myAreasQuery = (userId: string | undefined, enabled: boolean) =>
  queryOptions({
    queryKey: ["staff", "my-areas", userId ?? null],
    queryFn: async (): Promise<StaffAreaRow[]> => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("staff_assignments")
        .select("city_id, state, category_id, service_cities(name), service_categories(title)")
        .eq("user_id", userId)
        .order("id");
      if (error) throw error;
      return (data ?? []).map((row) => ({
        city_id: row.city_id,
        state: row.state,
        category_id: row.category_id,
        city_name: row.service_cities?.name ?? null,
        category_title: row.service_categories?.title ?? null,
      }));
    },
    enabled: Boolean(userId) && enabled,
    staleTime: 60 * 1000,
  });
