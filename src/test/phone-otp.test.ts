import { describe, expect, it } from "vitest";
import { checkOtp, normalizeIndianPhone, OTP_MAX_ATTEMPTS } from "@/lib/phone";

const now = Date.parse("2026-01-01T10:00:00Z");
const inFuture = new Date(now + 60_000).toISOString();
const inPast = new Date(now - 1_000).toISOString();

describe("phone login code rules", () => {
  it("accepts the right code before it expires", () => {
    expect(checkOtp({ code: "482913", expires_at: inFuture, attempts: 0 }, "482913", now)).toBe("ok");
  });

  it("rejects a wrong code", () => {
    expect(checkOtp({ code: "482913", expires_at: inFuture, attempts: 0 }, "000000", now)).toBe("wrong");
  });

  it("rejects an expired code even when it matches", () => {
    expect(checkOtp({ code: "482913", expires_at: inPast, attempts: 0 }, "482913", now)).toBe("expired");
  });

  it("locks the code after three attempts even when it matches", () => {
    expect(OTP_MAX_ATTEMPTS).toBe(3);
    expect(checkOtp({ code: "482913", expires_at: inFuture, attempts: 3 }, "482913", now)).toBe(
      "too_many_attempts",
    );
  });

  it("rejects when no code was requested", () => {
    expect(checkOtp(null, "482913", now)).toBe("missing");
  });
});

describe("Indian phone numbers", () => {
  it("normalises +91 numbers to 10 digits", () => {
    expect(normalizeIndianPhone("+91 98765 43210")).toBe("9876543210");
  });

  it("rejects numbers that are not 10 digits", () => {
    expect(normalizeIndianPhone("12345")).toBeNull();
  });
});
