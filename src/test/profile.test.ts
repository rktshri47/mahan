import { describe, expect, it } from "vitest";
import { canEditPhone, formatPhone, validateProfileEdit, visibleEmail } from "@/lib/profile";

describe("profile details", () => {
  it("hides the placeholder email of an account created by phone", () => {
    expect(visibleEmail("9876543210@phone.mangalhands.temp")).toBeNull();
    expect(visibleEmail("asha@example.com")).toBe("asha@example.com");
    expect(visibleEmail(null)).toBeNull();
  });

  it("locks a verified phone number and leaves an unverified one editable", () => {
    expect(canEditPhone(true)).toBe(false);
    expect(canEditPhone(false)).toBe(true);
  });

  it("requires a name", () => {
    expect(validateProfileEdit("   ", "")).toEqual({ ok: false, error: "Please enter your full name" });
  });

  it("accepts a 10-digit phone, with or without the country code, and stores 10 digits", () => {
    expect(validateProfileEdit(" Asha Devi ", "+91 98765 43210")).toEqual({
      ok: true,
      fullName: "Asha Devi",
      phone: "9876543210",
    });
    expect(validateProfileEdit("Asha", "")).toEqual({ ok: true, fullName: "Asha", phone: null });
  });

  it("rejects a phone number that is not 10 digits", () => {
    expect(validateProfileEdit("Asha", "12345").ok).toBe(false);
  });

  it("shows a stored phone number with the country code", () => {
    expect(formatPhone("9876543210")).toBe("+91 98765 43210");
    expect(formatPhone("+919876543210")).toBe("+91 98765 43210");
    expect(formatPhone(null)).toBeNull();
  });
});
