import { normalizeIndianPhone } from "@/lib/phone";

/** Accounts created by phone carry this internal placeholder address instead of a real email. */
const PHONE_ACCOUNT_EMAIL_SUFFIX = "@phone.mangalhands.temp";

export const MAX_NAME_LENGTH = 120;

/** The email to show a person; the placeholder address of a phone account is hidden. */
export function visibleEmail(email: string | null | undefined): string | null {
  if (!email) return null;
  return email.toLowerCase().endsWith(PHONE_ACCOUNT_EMAIL_SUFFIX) ? null : email;
}

/** A verified phone number is how the person signs in, so the profile page cannot change it. */
export function canEditPhone(phoneVerified: boolean | null | undefined): boolean {
  return phoneVerified !== true;
}

/** Show a stored phone number as +91 XXXXX XXXXX; anything unexpected is shown as stored. */
export function formatPhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = normalizeIndianPhone(phone);
  return digits ? `+91 ${digits.slice(0, 5)} ${digits.slice(5)}` : phone;
}

export type ProfileEdit =
  | { ok: true; fullName: string; phone: string | null }
  | { ok: false; error: string };

/** Check the name and phone a person typed on their profile. An empty phone means "no phone". */
export function validateProfileEdit(fullName: string, phone: string): ProfileEdit {
  const name = fullName.trim();
  if (!name) return { ok: false, error: "Please enter your full name" };
  if (name.length > MAX_NAME_LENGTH) {
    return { ok: false, error: `Name can be at most ${MAX_NAME_LENGTH} characters` };
  }
  if (!phone.trim()) return { ok: true, fullName: name, phone: null };
  const digits = normalizeIndianPhone(phone);
  if (!digits) return { ok: false, error: "Please enter a valid 10-digit phone number" };
  return { ok: true, fullName: name, phone: digits };
}
