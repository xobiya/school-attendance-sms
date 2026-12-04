import "server-only";
import type { SmsProvider, SendSmsResult } from "@/lib/sms/provider";

/**
 * Twilio REST API SMS provider implementation.
 * Requires: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER.
 */
export class TwilioProvider implements SmsProvider {
  readonly name = "twilio" as const;

  async send(to: string, message: string): Promise<SendSmsResult> {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_FROM_NUMBER;

    if (!accountSid || !authToken || !fromNumber) {
      return {
        accepted: false,
        raw: null,
        error: "Twilio credentials (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER) are not configured",
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);

    try {
      const body = new URLSearchParams({
        To: to,
        From: fromNumber,
        Body: message,
      });

      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: body.toString(),
          signal: controller.signal,
        }
      );

      const raw = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      const accepted = res.ok && typeof raw.sid === "string";

      return {
        accepted,
        providerRef: typeof raw.sid === "string" ? raw.sid : undefined,
        httpStatus: res.status,
        raw,
        error: accepted ? undefined : String(raw.message || `HTTP ${res.status}`),
      };
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      return {
        accepted: false,
        raw: null,
        error: isAbort ? "Twilio request timed out after 10s" : err instanceof Error ? err.message : "Unknown error",
      };
    } finally {
      clearTimeout(timer);
    }
  }
}
