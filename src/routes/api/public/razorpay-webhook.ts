import { createFileRoute } from "@tanstack/react-router";
import { webhookOrderId } from "@/lib/razorpay";

// Razorpay calls this after a payment. The event body is never trusted: it only names an order,
// and the order is then read from Razorpay itself before anything is recorded.
export const Route = createFileRoute("/api/public/razorpay-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return new Response("ok");
        }
        const rzpOrderId = webhookOrderId(body);
        if (!rzpOrderId) return new Response("ok");
        try {
          const { confirmOrder, findOrderIdByGatewayId } = await import("@/lib/razorpay.server");
          const orderId = await findOrderIdByGatewayId(rzpOrderId);
          if (!orderId) return new Response("ok");
          await confirmOrder(orderId);
          return new Response("ok");
        } catch {
          // Razorpay delivers the event again.
          return new Response("retry", { status: 500 });
        }
      },
    },
  },
});
