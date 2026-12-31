import { describe, expect, it } from "vitest";
import { dashboardSections, describeChanges, hasFullDashboard, isLargeAmount, needsArea, providerAccess, staffAreaError, staffCan, recommendationError } from "@/lib/staff";

const lucknow = { city_id: "8737c7ad-0821-43e6-ae9d-80500307b98d", state: null, category_id: null };
const wholeState = { city_id: null, state: "Uttar Pradesh", category_id: null };

describe("staff areas", () => {
  it("only State/Zone and City Managers are tied to places", () => {
    expect(needsArea("city_manager")).toBe(true);
    expect(needsArea("state_manager")).toBe(true);
    expect(needsArea("finance_manager")).toBe(false);
    expect(needsArea("super_admin")).toBe(false);
  });

  it("central roles save without any area", () => {
    expect(staffAreaError("operations_manager", [])).toBeNull();
  });

  it("a City Manager must have a city, not just a state", () => {
    expect(staffAreaError("city_manager", [])).not.toBeNull();
    expect(staffAreaError("city_manager", [wholeState])).not.toBeNull();
    expect(staffAreaError("city_manager", [lucknow])).toBeNull();
  });

  it("a State/Zone Manager may hold a whole state or a city", () => {
    expect(staffAreaError("state_manager", [wholeState, lucknow])).toBeNull();
    expect(staffAreaError("state_manager", [{ city_id: null, state: " ", category_id: null }])).not.toBeNull();
  });
});

describe("full dashboard access", () => {
  it("is held only by Super Admin and Admin", () => {
    expect(hasFullDashboard("super_admin")).toBe(true);
    expect(hasFullDashboard("admin")).toBe(true);
    expect(hasFullDashboard("city_manager")).toBe(false);
    expect(hasFullDashboard(null)).toBe(false);
  });
});

describe("large-amount limit", () => {
  it("flags only amounts above the limit, whichever way the money moves", () => {
    expect(isLargeAmount(5000, 5000)).toBe(false);
    expect(isLargeAmount(5001, 5000)).toBe(true);
    expect(isLargeAmount(-7500, 5000)).toBe(true);
    expect(isLargeAmount(null, 5000)).toBe(false);
  });
});

describe("activity lines", () => {
  it("shows what a change went from and to", () => {
    expect(describeChanges({ status: { from: "pending", to: "approved" } }, "update")).toEqual(["Status: pending → approved"]);
  });

  it("hides internal ids and formats money", () => {
    expect(
      describeChanges(
        { provider_id: { from: null, to: "8737c7ad-0821-43e6-ae9d-80500307b98d" }, large_amount_limit: { from: 5000, to: 10000 } },
        "update",
      ),
    ).toEqual(["Provider changed", "Large-amount limit: ₹5,000 → ₹10,000"]);
  });
});

describe("limited dashboards", () => {
  it("Operations runs bookings and providers but not money", () => {
    expect(dashboardSections("operations_manager")).toEqual(["overview", "providers", "bookings", "reschedules"]);
    expect(staffCan("operations_manager", "providers_review")).toBe(true);
    expect(staffCan("operations_manager", "finance")).toBe(false);
  });

  it("Finance opens Wallets & Credits and only reads bookings and providers", () => {
    expect(dashboardSections("finance_manager")).toEqual(["overview", "providers", "bookings", "wallets"]);
    expect(staffCan("finance_manager", "bookings_assign")).toBe(false);
    expect(staffCan("finance_manager", "bookings_change")).toBe(false);
    expect(providerAccess("finance_manager")).toBe("view");
  });

  it("Support handles cancellations and reschedules, nothing else", () => {
    expect(dashboardSections("support_manager")).toEqual(["overview", "providers", "bookings", "reschedules"]);
    expect(staffCan("support_manager", "bookings_change")).toBe(true);
    expect(staffCan("support_manager", "bookings_assign")).toBe(false);
    expect(staffCan("support_manager", "bookings_pricing")).toBe(false);
  });

  it("a City Manager assigns jobs and reads KYC, but final provider approval stays with headquarters", () => {
    expect(staffCan("city_manager", "bookings_assign")).toBe(true);
    expect(staffCan("city_manager", "bookings_pricing")).toBe(false);
    expect(providerAccess("city_manager")).toBe("recommend");
    expect(providerAccess("state_manager")).toBe("recommend");
    expect(staffCan("city_manager", "providers_review")).toBe(false);
    expect(staffCan("operations_manager", "providers_recommend")).toBe(false);
    expect(providerAccess("operations_manager")).toBe("review");
    expect(dashboardSections("city_manager")).not.toContain("wallets");
  });

  it("recommending rejection needs a reason; recommending approval does not", () => {
    expect(recommendationError("reject", "")).toBe("Give a reason for recommending rejection.");
    expect(recommendationError("reject", "Fake address")).toBeNull();
    expect(recommendationError("approve", "")).toBeNull();
    expect(recommendationError(null, "note")).toBe("Choose to recommend approval or rejection.");
  });

  it("only Super Admin and Admin get settings, services and users", () => {
    expect(dashboardSections("super_admin")).toContain("settings");
    for (const role of ["operations_manager", "finance_manager", "support_manager", "state_manager", "city_manager"]) {
      const sections = dashboardSections(role);
      expect(sections).not.toContain("settings");
      expect(sections).not.toContain("services");
      expect(sections).not.toContain("users");
    }
  });

  it("someone who is not staff opens nothing", () => {
    expect(dashboardSections(null)).toEqual([]);
    expect(staffCan("customer", "bookings_view")).toBe(false);
  });
});
