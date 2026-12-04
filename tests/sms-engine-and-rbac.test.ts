import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));

import {
  checkRateLimit,
  recordFailedLoginAttempt,
  clearLoginAttempts,
  LOGIN_MAX_ATTEMPTS,
} from "../src/lib/rate-limit";

const mockNotifications: Array<{
  id: string;
  attendanceId: string;
  status: string;
  lastError?: string | null;
}> = [];

vi.mock("@/lib/db", () => ({
  db: {
    orm: {
      public: {
        Notification: {
          where: vi.fn((query: { attendanceId?: string; id?: string }) => ({
            all: vi.fn(async () =>
              mockNotifications.filter((n) => n.attendanceId === query.attendanceId)
            ),
            update: vi.fn(async (data: Record<string, unknown>) => {
              const target = mockNotifications.find((n) => n.id === query.id);
              if (target) Object.assign(target, data);
              return target;
            }),
          })),
        },
        NotificationAttempt: {
          create: vi.fn(async () => ({})),
        },
      },
    },
  },
}));

import {
  cancelUnsentNotificationsForAttendance,
  computeBackoffMs,
  MAX_SMS_RETRIES,
} from "../src/lib/services/notification.service";
import { getSmsProvider } from "../src/lib/sms";

describe("SMS Engine, Backoff, Cancellation & Login Rate Limit", () => {
  beforeEach(() => {
    mockNotifications.length = 0;
    clearLoginAttempts("test@school.edu");
  });

  it("enforces max 3 retries and exponential backoff", () => {
    expect(MAX_SMS_RETRIES).toBe(3);
    expect(computeBackoffMs(0)).toBe(0);
    expect(computeBackoffMs(1)).toBe(60_000);
    expect(computeBackoffMs(2)).toBe(300_000);
    expect(computeBackoffMs(3)).toBe(900_000);
  });

  it("cancels PENDING and FAILED notifications when ABSENT changes to another status, but leaves ACCEPTED", async () => {
    mockNotifications.push(
      { id: "n1", attendanceId: "att_1", status: "PENDING" },
      { id: "n2", attendanceId: "att_1", status: "FAILED" },
      { id: "n3", attendanceId: "att_1", status: "ACCEPTED" }
    );

    const cancelled = await cancelUnsentNotificationsForAttendance(["att_1"]);
    expect(cancelled).toBe(2);
    expect(mockNotifications.find((n) => n.id === "n1")?.status).toBe("CANCELLED");
    expect(mockNotifications.find((n) => n.id === "n2")?.status).toBe("CANCELLED");
    expect(mockNotifications.find((n) => n.id === "n3")?.status).toBe("ACCEPTED");
  });

  it("rate-limits login after exceeding max failed attempts and resets on clear", () => {
    const email = "test@school.edu";
    for (let i = 0; i < LOGIN_MAX_ATTEMPTS; i++) {
      expect(checkRateLimit(email).allowed).toBe(true);
      recordFailedLoginAttempt(email);
    }

    const blocked = checkRateLimit(email);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    clearLoginAttempts(email);
    expect(checkRateLimit(email).allowed).toBe(true);
  });

  it("returns SMSHub provider by default from SmsProvider factory", () => {
    const provider = getSmsProvider();
    expect(provider.name).toBe("smshub");
    expect(typeof provider.send).toBe("function");
  });
});
