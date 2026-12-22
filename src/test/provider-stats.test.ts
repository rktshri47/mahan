import { describe, expect, it } from "vitest";
import { computeProviderStats } from "@/lib/provider-stats";

describe("computeProviderStats", () => {
  it("shows zero jobs, zero earnings and no success rate for a provider with no bookings", () => {
    const others = [{ provider_id: "other", status: "completed", total_amount: 5000 }];
    expect(computeProviderStats(others, "new-provider")).toEqual({
      totalJobs: 0,
      completedJobs: 0,
      totalEarnings: 0,
      successRate: null,
    });
  });

  it("counts earnings only from the provider's completed jobs", () => {
    const bookings = [
      { provider_id: "p1", status: "completed", total_amount: 1200 },
      { provider_id: "p1", status: "completed", total_amount: null },
      { provider_id: "p1", status: "assigned", total_amount: 900 },
      { provider_id: "p1", status: "cancelled", total_amount: 700 },
      { provider_id: "p2", status: "completed", total_amount: 4000 },
    ];
    expect(computeProviderStats(bookings, "p1")).toEqual({
      totalJobs: 4,
      completedJobs: 2,
      totalEarnings: 1200,
      successRate: 67,
    });
  });
});
