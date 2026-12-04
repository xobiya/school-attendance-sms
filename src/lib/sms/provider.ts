import type { SendSmsResult } from "@/lib/sms/smshub";

export type { SendSmsResult };

export type SmsProviderName = "smshub" | "twilio" | "africastalking";

/**
 * Provider-agnostic SMS gateway interface.
 * Implement this interface to swap SMSHub.et for Twilio, Africa's Talking, or another gateway.
 */
export interface SmsProvider {
  readonly name: SmsProviderName;
  send(to: string, message: string): Promise<SendSmsResult>;
}
