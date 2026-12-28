import { describe, expect, it } from "vitest";
import { acceptBlockReason, effectiveMinBalance } from "@/lib/wallet";

const settings = { min_balance: 1000 };

describe("provider wallet rules", () => {
  it("blocks new jobs when the balance is below the ₹1,000 minimum", () => {
    expect(acceptBlockReason({ balance: 999, min_balance_override: null, status: "active" }, settings)).toContain("₹1,000");
    expect(acceptBlockReason({ balance: -200, min_balance_override: null, status: "active" }, settings)).not.toBeNull();
    expect(acceptBlockReason(null, settings)).not.toBeNull();
  });

  it("allows new jobs when the balance is at or above the minimum", () => {
    expect(acceptBlockReason({ balance: 1000, min_balance_override: null, status: "active" }, settings)).toBeNull();
    expect(acceptBlockReason({ balance: 2500, min_balance_override: null, status: "active" }, settings)).toBeNull();
  });

  it("uses the provider's own minimum when the admin has set one", () => {
    const wallet = { balance: 600, min_balance_override: 500, status: "active" };
    expect(effectiveMinBalance(wallet, settings)).toBe(500);
    expect(acceptBlockReason(wallet, settings)).toBeNull();
    expect(acceptBlockReason({ ...wallet, min_balance_override: 2000 }, settings)).toContain("₹2,000");
  });

  it("blocks new jobs while the wallet is on hold, whatever the balance", () => {
    expect(acceptBlockReason({ balance: 5000, min_balance_override: null, status: "frozen" }, settings)).toContain("on hold");
  });
});
