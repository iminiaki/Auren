"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { AuthError, call } from "@/lib/api-client";
import type { VerificationLevel } from "@/lib/exchange/assets";
import type { MemberSettings } from "@/lib/exchange/preferences";

/**
 * Member session. The server owns it (HttpOnly cookie, see src/lib/customer-auth.ts);
 * this context only mirrors `/api/auth/me`.
 */

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  emailVerified: boolean;
  hasPassword: boolean;
  verificationLevel: VerificationLevel;
  watchlist: string[];
  settings: MemberSettings;
  createdAt: string | null;
}

export { AuthError };

export type OtpVerifyResult = { status: "signed_in" } | { status: "needs_profile"; ticket: string; phone: string };

type SignupInput = {
  firstName: string;
  lastName: string;
  email: string;
  password?: string;
  /** From an OTP verification of a new mobile number. */
  ticket?: string;
};

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  /** Whether SMS one-time codes can be sent (an SMS gateway is configured). */
  otpAvailable: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  requestOtp: (phone: string) => Promise<{ resendIn: number }>;
  verifyOtp: (phone: string, code: string) => Promise<OtpVerifyResult>;
  attachPhone: (phone: string, code: string) => Promise<void>;
  signup: (input: SignupInput) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (patch: {
    firstName?: string;
    lastName?: string;
    watchlist?: string[];
    settings?: Partial<MemberSettings>;
  }) => Promise<void>;
  setPassword: (newPassword: string, currentPassword?: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

type MeResponse = { customer: User | null; otpAvailable?: boolean };

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [otpAvailable, setOtpAvailable] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const apply = useCallback((data: MeResponse) => {
    setUser(data.customer ?? null);
    if (typeof data.otpAvailable === "boolean") setOtpAvailable(data.otpAvailable);
  }, []);

  const refresh = useCallback(async () => {
    try {
      apply(await call<MeResponse>("/api/auth/me"));
    } catch {
      setUser(null);
    }
  }, [apply]);

  useEffect(() => {
    let cancelled = false;
    call<MeResponse>("/api/auth/me")
      .then((data) => !cancelled && apply(data))
      .catch(() => !cancelled && setUser(null))
      .finally(() => !cancelled && setIsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [apply]);

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      otpAvailable,
      login: async (identifier, password) => {
        apply(await call<MeResponse>("/api/auth/login", { body: { identifier, password } }));
      },
      requestOtp: async (phone) => {
        const data = await call<{ resendIn: number }>("/api/auth/otp/request", { body: { phone } });
        return { resendIn: data.resendIn };
      },
      verifyOtp: async (phone, code) => {
        const data = await call<MeResponse & { status: "signed_in" | "needs_profile"; ticket?: string; phone?: string }>(
          "/api/auth/otp/verify",
          { body: { phone, code, intent: "login" } },
        );
        if (data.status === "needs_profile") {
          return { status: "needs_profile", ticket: data.ticket || "", phone: data.phone || phone };
        }
        apply(data);
        return { status: "signed_in" };
      },
      attachPhone: async (phone, code) => {
        apply(await call<MeResponse>("/api/auth/otp/verify", { body: { phone, code, intent: "attach" } }));
      },
      signup: async (input) => {
        apply(await call<MeResponse>("/api/auth/signup", { body: input }));
      },
      logout: async () => {
        try {
          await call("/api/auth/logout", { body: {} });
        } finally {
          setUser(null);
        }
      },
      updateProfile: async (patch) => {
        apply(await call<MeResponse>("/api/auth/me", { method: "PATCH", body: patch }));
      },
      setPassword: async (newPassword, currentPassword) => {
        apply(await call<MeResponse>("/api/auth/password", { body: { newPassword, currentPassword } }));
      },
      refresh,
    }),
    [user, isLoading, otpAvailable, apply, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
