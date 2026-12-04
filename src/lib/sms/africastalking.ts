import "server-only";
import type { SmsProvider, SendSmsResult } from "@/lib/sms/provider";

/**
 * Africa's Talking REST API SMS provider implementation.
 * Requires: AT_USERNAME, AT_API_KEY (and optional AT_SENDER_ID).
 */
export class AfricasTalkingProvider implements SmsProvider {
  readonly name = "africastalking" as const;

  async send(to: string, message: string): Promise<SendSmsResult> {
    const username = process.env.AT_USERNAME;
    const apiKey = process.env.AT_API_KEY;
    const senderId = process.env.AT_SENDER_ID;

    if (!username || !apiKey) {
      return {
        accepted: false,
        raw: null,
        error: "Africa's Talking credentials (AT_USERNAME, AT_API_KEY) are not configured",
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);

    try {
      const params = new URLSearchParams({
        username,
        to,
        message,
      });
      if (senderId) params.set("from", senderId);

      const baseUrl =
        username === "sandbox"
          ? "https://api.sandbox.africastalking.com/version1/messaging"
          : "https://api.africastalking.com/version1/messaging";

      const res = await fetch(baseUrl, {
        method: "POST",
        headers: {
          apiKey,
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
        body: params.toString(),
        signal: controller.signal,
      });

      const raw = (await res.json().catch(() => ({}))) as {
        SMSMessageData?: {
          Recipients?: Array<{ statusCode?: number; status?: string; messageId?: string }>;
        };
      };

      const recipient = raw.SMSMessageData?.Recipients?.[0];
      const accepted =
        res.ok && (recipient?.statusCode === 101 || recipient?.status === "Success");

      return {
        accepted,
        providerRef: recipient?.messageId,
        httpStatus: res.status,
        raw,
        error: accepted ? undefined : recipient?.status || `HTTP ${res.status}`,
      };
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      return {
        accepted: false,
        raw: null,
        error: isAbort
          ? "Africa's Talking request timed out after 10s"
          : err instanceof Error
          ? err.message
          : "Unknown error",
      };
    } finally {
      clearTimeout(timer);
    }
  }
}
