import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { normalizeIndianPhone } from "./phone";
import {
  consumeOtp,
  createSignInToken,
  findUserIdByPhone,
  generateOtp,
  isRealSmsEnabled,
  sendPlainSms,
  storeOtp,
} from "./sms.server";

const DEMO_OTP = "123456";

type OtpResult =
  | { success: true; demoMode: boolean; otp?: string }
  | { success: false; error: string };
type SessionResult = { success: true; tokenHash: string } | { success: false; error: string };

const otpFailureMessage: Record<string, string> = {
  missing: "Verification not found. Please request a new OTP.",
  expired: "Verification code expired",
  too_many_attempts: "Too many verification attempts",
  wrong: "Invalid verification code",
};

/** Sends a login code to a phone number. Until real SMS is switched on, the code is shown on screen (demo mode). */
export const sendPhoneOtp = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ phone: z.string().min(10).max(20), mode: z.enum(["signin", "signup"]) }).parse(d),
  )
  .handler(async ({ data }): Promise<OtpResult> => {
    const phone = normalizeIndianPhone(data.phone);
    if (!phone) return { success: false, error: "Invalid phone number format" };

    const existing = await findUserIdByPhone(phone);
    if (data.mode === "signin") {
      if (!existing) {
        return { success: false, error: "Phone number not registered. Please sign up first." };
      }
      if (!existing.verified) {
        return { success: false, error: "Phone number not verified. Please complete signup first." };
      }
    } else if (existing?.verified) {
      return { success: false, error: "This phone number is already registered. Please sign in instead." };
    }

    const demoMode = !isRealSmsEnabled();
    const otp = demoMode ? DEMO_OTP : generateOtp();
    await storeOtp(phone, otp);

    if (demoMode) return { success: true, demoMode: true, otp };

    try {
      const purpose = data.mode === "signin" ? "sign-in" : "verification";
      await sendPlainSms(
        phone,
        `Your OTP for Mangal Hands ${purpose} is: ${otp}. Valid for 5 minutes. Do not share with anyone.`,
      );
    } catch {
      return { success: false, error: "Could not send OTP. Please try again." };
    }
    return { success: true, demoMode: false };
  });

/** Signs in an existing account after its phone code is confirmed. */
export const signInWithPhoneOtp = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ phone: z.string().min(10).max(20), otp: z.string().regex(/^\d{6}$/) }).parse(d),
  )
  .handler(async ({ data }): Promise<SessionResult> => {
    const phone = normalizeIndianPhone(data.phone);
    if (!phone) return { success: false, error: "Invalid phone number format" };
    const account = await findUserIdByPhone(phone);
    if (!account?.verified) return { success: false, error: "Phone number not registered" };

    const check = await consumeOtp(phone, data.otp);
    if (check !== "ok") return { success: false, error: otpFailureMessage[check] ?? "Invalid verification code" };

    return { success: true, tokenHash: await createSignInToken(account.userId) };
  });

/** Creates an account for a phone number after its code is confirmed. */
export const signUpWithPhoneOtp = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        phone: z.string().min(10).max(20),
        otp: z.string().regex(/^\d{6}$/),
        fullName: z.string().trim().min(1).max(120),
      })
      .parse(d),
  )
  .handler(async ({ data }): Promise<SessionResult> => {
    const phone = normalizeIndianPhone(data.phone);
    if (!phone) return { success: false, error: "Invalid phone number format" };
    const existing = await findUserIdByPhone(phone);
    if (existing?.verified) return { success: false, error: "Phone number already registered" };

    const check = await consumeOtp(phone, data.otp);
    if (check !== "ok") return { success: false, error: otpFailureMessage[check] ?? "Invalid verification code" };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: `${phone}@phone.mangalhands.temp`,
      email_confirm: true,
      user_metadata: { full_name: data.fullName, phone: `+91${phone}` },
    });
    if (error || !created.user) {
      const already = /already|registered|exists/i.test(error?.message ?? "");
      return { success: false, error: already ? "Phone number already registered" : "Failed to create account" };
    }
    await supabaseAdmin
      .from("profiles")
      .update({ phone, phone_verified: true, full_name: data.fullName })
      .eq("user_id", created.user.id);

    return { success: true, tokenHash: await createSignInToken(created.user.id) };
  });
