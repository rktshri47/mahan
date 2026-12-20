/** Normalise an Indian phone number to its 10-digit form. Returns null when it is not valid. */
export function normalizeIndianPhone(phone: string): string | null {
  let cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("91") && cleaned.length === 12) cleaned = cleaned.substring(2);
  return cleaned.length === 10 ? cleaned : null;
}

export const OTP_MAX_ATTEMPTS = 3;
export const OTP_TTL_MS = 5 * 60 * 1000;

export type OtpRecord = { code: string; expires_at: string; attempts: number };
export type OtpCheck = "ok" | "missing" | "expired" | "too_many_attempts" | "wrong";

/** Decide the outcome of a login-code attempt. Pure, so the rule is testable. */
export function checkOtp(record: OtpRecord | null, code: string, now: number): OtpCheck {
  if (!record) return "missing";
  if (new Date(record.expires_at).getTime() < now) return "expired";
  if (record.attempts >= OTP_MAX_ATTEMPTS) return "too_many_attempts";
  return record.code === code ? "ok" : "wrong";
}
