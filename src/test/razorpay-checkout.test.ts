import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useRazorpayCheckout } from "@/hooks/useRazorpayCheckout";

// Safe self-check: every server function and Razorpay Checkout itself is mocked.
// No network request, payment, Razorpay order, database row or user is created.
const server = vi.hoisted(() => ({
  start: vi.fn(),
  confirm: vi.fn(),
  sync: vi.fn(),
}));

vi.mock("@/lib/razorpay.functions", () => ({
  startRazorpayPayment: server.start,
  confirmRazorpayPayment: server.confirm,
  syncPendingRazorpayPayments: server.sync,
}));

vi.mock("@tanstack/react-start", () => ({
  useServerFn: (fn: unknown) => fn,
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: {
      id: "existing-user",
      email: "owner@example.com",
      user_metadata: {},
    },
  }),
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), message: vi.fn() },
}));

type FakeCheckoutOptions = {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill: { email?: string; contact?: string };
  handler: () => void;
  modal: { ondismiss: () => void };
};

class FakeRazorpay {
  static options: FakeCheckoutOptions | undefined;
  static openCount = 0;
  static openAction: "pay" | "dismiss" | "none" = "pay";

  constructor(private readonly options: FakeCheckoutOptions) {
    FakeRazorpay.options = options;
  }

  open() {
    FakeRazorpay.openCount += 1;
    if (FakeRazorpay.openAction === "pay") this.options.handler();
    if (FakeRazorpay.openAction === "dismiss") this.options.modal.ondismiss();
  }

  on(_event: "payment.failed", _callback: (response: { error?: { description?: string } }) => void) {}
}

async function runMockedPayment() {
  const { result } = renderHook(() => useRazorpayCheckout());
  let paid = false;
  await act(async () => {
    paid = await result.current.pay(
      { purpose: "membership", plan: "monthly" },
      "Monthly Pro membership",
    );
  });
  return paid;
}

describe("Razorpay checkout self-check (fully mocked)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    FakeRazorpay.options = undefined;
    FakeRazorpay.openCount = 0;
    FakeRazorpay.openAction = "pay";
    window.Razorpay = FakeRazorpay;
  });

  it("opens checkout with the server order and confirms only after the payment handler", async () => {
    server.start.mockResolvedValue({
      status: "checkout",
      orderId: "11111111-1111-4111-8111-111111111111",
      rzpOrderId: "order_mock",
      amount: 29900,
      currency: "INR",
      keyId: "mock-key",
    });
    server.confirm.mockResolvedValue({ status: "paid" });

    expect(await runMockedPayment()).toBe(true);
    expect(server.start).toHaveBeenCalledWith({
      data: { purpose: "membership", plan: "monthly" },
    });
    expect(FakeRazorpay.options).toMatchObject({
      key: "mock-key",
      order_id: "order_mock",
      amount: 29900,
      currency: "INR",
      name: "Mangal Hands",
      description: "Monthly Pro membership",
    });
    expect(FakeRazorpay.openCount).toBe(1);
    expect(server.confirm).toHaveBeenCalledWith({
      data: { orderId: "11111111-1111-4111-8111-111111111111" },
    });
  });

  it("keeps the payment unconfirmed when checkout is dismissed", async () => {
    FakeRazorpay.openAction = "dismiss";
    server.start.mockResolvedValue({
      status: "checkout",
      orderId: "11111111-1111-4111-8111-111111111111",
      rzpOrderId: "order_mock",
      amount: 29900,
      currency: "INR",
      keyId: "mock-key",
    });
    server.confirm.mockResolvedValue({ status: "pending" });

    expect(await runMockedPayment()).toBe(false);
    expect(FakeRazorpay.openCount).toBe(1);
    expect(server.confirm).toHaveBeenCalledTimes(1);
  });

  it("does not reopen checkout for an order the server already knows is paid", async () => {
    server.start.mockResolvedValue({
      status: "paid",
      orderId: "11111111-1111-4111-8111-111111111111",
    });

    expect(await runMockedPayment()).toBe(true);
    expect(FakeRazorpay.openCount).toBe(0);
    expect(server.confirm).not.toHaveBeenCalled();
  });

  it("never opens or confirms checkout when the server refuses to start a payment", async () => {
    server.start.mockResolvedValue({ status: "error", message: "Payment unavailable" });

    expect(await runMockedPayment()).toBe(false);
    expect(FakeRazorpay.openCount).toBe(0);
    expect(server.confirm).not.toHaveBeenCalled();
  });
});
