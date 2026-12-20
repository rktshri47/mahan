// Server-only helpers for MSG91 SMS and phone login codes.
import { checkOtp, OTP_TTL_MS, type OtpCheck } from "./phone";

const MSG91_SEND_URL = "https://control.msg91.com/api/sendhttp.php";
const MSG91_FLOW_URL = "https://control.msg91.com/api/v5/flow/";

export function isRealSmsEnabled(): boolean {
  return process.env["ENABLE_REAL_SMS"] === "true";
}

export async function sendPlainSms(phone10: string, message: string): Promise<void> {
  const authkey = process.env["MSG91_API_KEY"];
  const sender = process.env["MSG91_SENDER_ID"];
  if (!authkey || !sender) throw new Error("SMS service not configured");
  const res = await fetch(MSG91_SEND_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      authkey,
      mobiles: `91${phone10}`,
      message,
      sender,
      route: "4",
      country: "91",
    }),
  });
  if (!res.ok) {
    console.error("MSG91 error", res.status, await res.text());
    throw new Error("SMS provider error");
  }
}

export async function sendTemplateSms(phone10: string, vars: Record<string, string>): Promise<void> {
  const authkey = process.env["MSG91_API_KEY"];
  const templateId = process.env["MSG91_TEMPLATE_ID"];
  if (!authkey || !templateId) throw new Error("SMS service not configured");
  const res = await fetch(MSG91_FLOW_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", authkey },
    body: JSON.stringify({
      template_id: templateId,
      short_url: "0",
      realTimeResponse: "1",
      recipients: [{ mobiles: `91${phone10}`, ...vars }],
    }),
  });
  if (!res.ok) {
    console.error("MSG91 template error", res.status, await res.text());
    throw new Error("SMS provider error");
  }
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
