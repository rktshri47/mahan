import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizeIndianPhone } from "./phone";
import { sendPlainSms, sendTemplateSms } from "./sms.server";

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
    if (!process.env["MSG91_API_KEY"] || !process.env["MSG91_SENDER_ID"]) {
      return { success: false, error: "SMS service not configured properly" };
    }

    let message: string;
    if (data.type === "confirmation") {
      message = `Hi ${data.customerName}, your booking is confirmed! \nReference: ${data.bookingReference}\nService: ${data.serviceType}\nDate & Time: ${data.bookingDate} at ${data.bookingTime}\nAddress: ${data.address}\nWe'll notify you once a provider is assigned. Thanks for choosing our service!`;
    } else if (data.type === "provider_assigned") {
      message = `Hi ${data.customerName}, great news! Provider ${data.providerName ?? ""} has been assigned to your booking ${data.bookingReference} for ${data.serviceType} on ${data.bookingDate} at ${data.bookingTime}. They will contact you soon.`;
    } else {
      message = `Hi ${data.customerName}, your booking ${data.bookingReference} status has been updated to: ${data.status ?? ""}. Service: ${data.serviceType} on ${data.bookingDate}. Contact us for any queries.`;
    }

    try {
      if (process.env["MSG91_TEMPLATE_ID"]) {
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
      } else {
        await sendPlainSms(phone, message);
      }
      return { success: true };
    } catch {
      return { success: false, error: "SMS could not be sent" };
    }
  });
