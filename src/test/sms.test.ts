import { afterEach, describe, expect, it, vi } from "vitest";
import { sendLoginOtp } from "@/lib/sms.server";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("MSG91 OTP delivery", () => {
  function configure() {
    // Deliberately fake credentials; every request is mocked and never sent.
    vi.stubEnv("UDC_MSG91_API_KEY", "mock-connection");
    vi.stubEnv("LOVABLE_API_KEY", "mock-gateway");
    vi.stubEnv("MSG91_OTP_TEMPLATE_ID", "mock-template");
  }

  it("sends a six-digit code with five-minute expiry through the connector", async () => {
    configure();
    const request = vi.fn().mockResolvedValue(new Response(JSON.stringify({ type: "success" })));
    vi.stubGlobal("fetch", request);
    await sendLoginOtp("9876543210", "482913");
    const url = new URL(String(request.mock.calls[0]?.[0]));
    expect(url.origin).toBe("https://connector-gateway.lovable.dev");
    expect(url.pathname).toBe("/udc_msg91/api/v5/otp");
    expect(url.searchParams.get("otp")).toBe("482913");
    expect(url.searchParams.get("otp_expiry")).toBe("5");
    expect(url.searchParams.get("otp_length")).toBe("6");
    expect(url.searchParams.get("mobile")).toBe("919876543210");
  });

  it("does not treat a provider error in an HTTP 200 response as successful delivery", async () => {
    configure();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ type: "error" }))));
    await expect(sendLoginOtp("9876543210", "482913")).rejects.toThrow("SMS provider did not accept the message");
  });

  it("does not send without an OTP template", async () => {
    configure();
    vi.stubEnv("MSG91_OTP_TEMPLATE_ID", "");
    const request = vi.fn();
    vi.stubGlobal("fetch", request);
    await expect(sendLoginOtp("9876543210", "482913")).rejects.toThrow("OTP template not configured");
    expect(request).not.toHaveBeenCalled();
  });
});