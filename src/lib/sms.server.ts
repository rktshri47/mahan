// Server-only helpers for MSG91 SMS and phone login codes.
import { checkOtp, OTP_TTL_MS, type OtpCheck } from "./phone";

const MSG91_GATEWAY_URL = "https://connector-gateway.lovable.dev/udc_msg91";

function smsHeaders(): Record<string, string> {
  const key = process.env["UDC_MSG91_API_KEY"];
  const gatewayKey = process.env["LOVABLE_API_KEY"];
  if (!key || !gatewayKey) throw new Error("SMS service not configured");
  return {
    Authorization: `Bearer ${gatewayKey}`,
    "X-Connection-Api-Key": key,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

async function confirmSmsResponse(res: Response): Promise<void> {
  // Never log provider bodies: they can contain credentials, phone numbers or codes.
  if (!res.ok) {
    console.error("MSG91 request failed", res.status);
    throw new Error("SMS provider error");
  }
  const result: unknown = await res.json();
  if (!result || typeof result !== "object" || !("type" in result) || result.type !== "success") {
    throw new Error("SMS provider did not accept the message");
  }
}

export function isRealSmsEnabled(): boolean {
  return process.env["ENABLE_REAL_SMS"] === "true";
}

export async function sendLoginOtp(phone10: string, otp: string): Promise<void> {
  const templateId = process.env["MSG91_OTP_TEMPLATE_ID"];
  if (!templateId) throw new Error("OTP template not configured");
  const query = new URLSearchParams({
    template_id: templateId,
    mobile: `91${phone10}`,
    otp,
    otp_length: "6",
    otp_expiry: String(OTP_TTL_MS / 60_000),
  });
  const res = await fetch(`${MSG91_GATEWAY_URL}/api/v5/otp?${query}`, {
    method: "POST",
    headers: smsHeaders(),
    body: JSON.stringify({}),
  });
  await confirmSmsResponse(res);
}

export async function sendTemplateSms(phone10: string, vars: Record<string, string>): Promise<void> {
  const templateId = process.env["MSG91_TEMPLATE_ID"];
  if (!templateId) throw new Error("SMS template not configured");
  const res = await fetch(`${MSG91_GATEWAY_URL}/api/v5/flow`, {
    method: "POST",
    headers: smsHeaders(),
    body: JSON.stringify({
      template_id: templateId,
      short_url: "0",
      realTimeResponse: "1",
      recipients: [{ mobiles: `91${phone10}`, ...vars }],
    }),
  });
  await confirmSmsResponse(res);
}

export function generateOtp(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String((buf[0] ?? 0) % 1_000_000).padStart(6, "0");
}

export async function storeOtp(phone10: string, code: string): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("phone_verifications").upsert(
    {
      phone: phone10,
      code,
      expires_at: new Date(Date.now() + OTP_TTL_MS).toISOString(),
      attempts: 0,
    },
    { onConflict: "phone" },
  );
  if (error) throw new Error("Could not store login code");
}

/** Check a login code, counting the attempt and clearing the code when it is used up. */
export async function consumeOtp(phone10: string, code: string): Promise<OtpCheck> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: record } = await supabaseAdmin
    .from("phone_verifications")
    .select("code, expires_at, attempts")
    .eq("phone", phone10)
    .maybeSingle();
  const result = checkOtp(record, code, Date.now());
  if (result === "missing") return result;
  if (result === "wrong") {
    await supabaseAdmin
      .from("phone_verifications")
      .update({ attempts: (record?.attempts ?? 0) + 1 })
      .eq("phone", phone10);
    return result;
  }
  await supabaseAdmin.from("phone_verifications").delete().eq("phone", phone10);
  return result;
}

/** Find the account that owns a verified phone number. */
export async function findUserIdByPhone(phone10: string): Promise<{ userId: string; verified: boolean } | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("profiles")
    .select("user_id, phone_verified")
    .in("phone", [phone10, `+91${phone10}`, `91${phone10}`])
    .order("phone_verified", { ascending: false })
    .limit(1);
  const row = data?.[0];
  return row ? { userId: row.user_id, verified: row.phone_verified } : null;
}

/** One-time sign-in token for an account whose phone was just verified. */
export async function createSignInToken(userId: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: userData, error: userError } = await supabaseAdmin.auth.admin.getUserById(userId);
  const email = userData?.user?.email;
  if (userError || !email) throw new Error("Account not found");
  const { data, error } = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email });
  const token = data?.properties?.hashed_token;
  if (error || !token) throw new Error("Could not start session");
  return token;
}
