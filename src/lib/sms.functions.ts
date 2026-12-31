import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizeIndianPhone } from "./phone";
import { sendTemplateSms } from "./sms.server";

const bookingSmsSchema = z.object({
  phone: z.string().min(10).max(20),
  customerName: z.string().max(120),
  bookingReference: z.string().max(80),
  serviceType: z.string().max(160),
  bookingDate: z.string().max(40),
  bookingTime: z.string().max(40),
  address: z.string().max(500),
  type: z.enum(["confirmation", "provider_assigned", "status_update"]),
  providerName: z.string().max(160).optional(),
  status: z.string().max(60).optional(),
});

/** Sends a booking text message through MSG91. Only signed-in users can trigger it. */
export const sendBookingSms = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => bookingSmsSchema.parse(d))
  .handler(async ({ data }): Promise<{ success: boolean; error?: string }> => {
    const phone = normalizeIndianPhone(data.phone);
    if (!phone) return { success: false, error: "Invalid phone number format" };
    // Booking texts have their own switch; real login codes (ENABLE_REAL_SMS) do not turn them on.
    if (process.env["ENABLE_BOOKING_SMS"] !== "true") {
      return { success: false, error: "Booking SMS is switched off" };
    }
    if (!process.env["UDC_MSG91_API_KEY"] || !process.env["MSG91_TEMPLATE_ID"]) {
      return { success: false, error: "SMS service not configured properly" };
    }

    try {
      await sendTemplateSms(phone, {
          var1: data.customerName,
          var2: data.bookingReference,
          var3: data.serviceType,
          var4: data.bookingDate,
          var5: data.bookingTime,
          var6: data.address,
          var7: data.providerName ?? "",
          var8: data.status ?? "",
      });
      return { success: true };
    } catch {
      return { success: false, error: "SMS could not be sent" };
    }
  });
