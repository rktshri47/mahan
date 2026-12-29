import { describe, expect, it } from "vitest";
import { maskAccountNumber, payoutBlockReason, withdrawableAmount } from "@/lib/wallet";

describe("provider payout rules", () => {
  it("lets a provider withdraw only what is above the minimum balance", () => {
    expect(withdrawableAmount(2500, 1000, 0)).toBe(1500);
    expect(withdrawableAmount(1000, 1000, 0)).toBe(0);
    expect(withdrawableAmount(400, 1000, 0)).toBe(0);
  });

  it("holds back amounts already requested so the same money cannot be requested twice", () => {
    expect(withdrawableAmount(2500, 1000, 1000)).toBe(500);
    expect(withdrawableAmount(2500, 1000, 1500)).toBe(0);
  });

  it("blocks payout requests while the wallet is on hold", () => {
    expect(payoutBlockReason("frozen", "verified", 1500)).toContain("on hold");
  });

  it("needs payout details verified by the admin before a request", () => {
    expect(payoutBlockReason("active", null, 1500)).not.toBeNull();
    expect(payoutBlockReason("active", "pending", 1500)).toContain("verification");
    expect(payoutBlockReason("active", "rejected", 1500)).toContain("rejected");
    expect(payoutBlockReason("active", "verified", 1500)).toBeNull();
    expect(payoutBlockReason("active", "verified", 0)).not.toBeNull();
  });

  it("shows only the last four digits of an account number", () => {
    expect(maskAccountNumber("123456789012")).toBe("••••••••9012");
  });
});
