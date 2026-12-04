import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authConfig } from "@/auth.config";
import { db } from "@/lib/db";
import {
  checkRateLimit,
  recordFailedLoginAttempt,
  clearLoginAttempts,
} from "@/lib/rate-limit";

export type AppRole = "ADMIN" | "TEACHER" | "PRINCIPAL";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: AppRole;
    } & DefaultSession["user"];
  }

  interface User {
    id?: string;
    role?: AppRole;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = z
          .object({
            email: z.string().email(),
            password: z.string().min(6),
          })
          .safeParse(credentials);

        if (!parsed.success) {
          return null;
        }

        const { email, password } = parsed.data;
        const rateLimit = checkRateLimit(email);
        if (!rateLimit.allowed) {
          return null;
        }

        try {
          const user = await db.orm.public.User.where({ email }).first();
          if (!user || !user.isActive || !user.passwordHash) {
            recordFailedLoginAttempt(email);
            return null;
          }

          const passwordsMatch = await bcrypt.compare(password, user.passwordHash);
          if (!passwordsMatch) {
            recordFailedLoginAttempt(email);
            return null;
          }

          clearLoginAttempts(email);
          return {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role as AppRole,
          };
        } catch (error) {
          console.error("Authorize error in NextAuth:", error);
          return null;
        }
      },
    }),
  ],
});
