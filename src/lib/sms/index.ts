import "server-only";
import { sendSms } from "@/lib/sms/smshub";
import { TwilioProvider } from "@/lib/sms/twilio";
import { AfricasTalkingProvider } from "@/lib/sms/africastalking";
import type { SmsProvider, SmsProviderName } from "@/lib/sms/provider";

/**
 * Returns the configured SMS gateway provider based on SMS_PROVIDER env var.
 * Defaults to SMSHub.et. Supports "smshub", "twilio", and "africastalking".
 */
export function getSmsProvider(): SmsProvider {
  const configured = (process.env.SMS_PROVIDER || "smshub").toLowerCase() as SmsProviderName;

  switch (configured) {
    case "twilio":
      return new TwilioProvider();
    case "africastalking":
      return new AfricasTalkingProvider();
    case "smshub":
    default:
      return {
        name: "smshub",
        send: (to: string, message: string) => sendSms(to, message),
      };
  }
}
