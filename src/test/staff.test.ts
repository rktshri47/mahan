import { describe, expect, it } from "vitest";
import { describeChanges, hasFullDashboard, isLargeAmount, needsArea, staffAreaError } from "@/lib/staff";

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
