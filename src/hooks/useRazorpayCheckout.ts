import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import type { StartPaymentInput } from "@/lib/razorpay";
import {
  confirmRazorpayPayment,
  startRazorpayPayment,
  syncPendingRazorpayPayments,
} from "@/lib/razorpay.functions";

interface CheckoutOptions {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill: { email?: string; contact?: string };
  handler: () => void;
  modal: { ondismiss: () => void };
}
interface CheckoutInstance {
  open(): void;
  on(event: "payment.failed", callback: (response: { error?: { description?: string } }) => void): void;
}
declare global {
  interface Window {
    Razorpay?: new (options: CheckoutOptions) => CheckoutInstance;
  }
}

let checkoutScript: Promise<boolean> | null = null;
function loadCheckout(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  checkoutScript ??= new Promise<boolean>((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => {
      checkoutScript = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });
  return checkoutScript;
}

/** Opens Razorpay Checkout for a payment. Resolves true only after the server has confirmed the money. */
export function useRazorpayCheckout() {
  const start = useServerFn(startRazorpayPayment);
  const confirm = useServerFn(confirmRazorpayPayment);
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);

  const pay = async (input: StartPaymentInput, description: string): Promise<boolean> => {
    setBusy(true);
    try {
      const [order, loaded] = await Promise.all([start({ data: input }), loadCheckout()]);
      if (order.status === "error") {
        toast.error(order.message);
        return false;
      }
      if (order.status === "paid") return true;
      const Checkout = window.Razorpay;
      if (!loaded || !Checkout) {
        toast.error("Could not open the payment screen. Check your connection and try again.");
        return false;
      }

      const email = user?.email && !user.email.endsWith(".temp") ? user.email : undefined;
      const phone: unknown = user?.user_metadata["phone"];
      const state = await new Promise<string>((resolve) => {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          confirm({ data: { orderId: order.orderId } }).then(
            (result) => resolve(result.status),
            () => resolve("pending"),
          );
        };
        const checkout = new Checkout({
          key: order.keyId,
          order_id: order.rzpOrderId,
          amount: order.amount,
          currency: order.currency,
          name: "Mangal Hands",
          description,
          prefill: {
            ...(email ? { email } : {}),
            ...(typeof phone === "string" && phone ? { contact: phone } : {}),
          },
          handler: finish,
          modal: { ondismiss: finish },
        });
        checkout.on("payment.failed", (response) => {
          toast.error(response.error?.description ?? "Payment failed. Please try again.");
        });
        checkout.open();
      });
      if (state === "paid") return true;
      toast.message("Payment not completed", {
        description: "If money left your account, it will show here within a few minutes.",
      });
      return false;
    } catch {
      toast.error("Online payment could not be started. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { pay, busy };
}

/** On first load, records payments the customer finished outside the app, then calls onPaid. */
export function usePendingPaymentSync(onPaid: () => void) {
  const sync = useServerFn(syncPendingRazorpayPayments);
  const { user } = useAuth();
  const userId = user?.id;
  const onPaidRef = useRef(onPaid);
  onPaidRef.current = onPaid;

  useEffect(() => {
    if (!userId) return;
    let active = true;
    sync().then(
      (result) => {
        if (active && result.paid > 0) onPaidRef.current();
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [userId, sync]);
}
