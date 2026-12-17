"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

/** Centered card used by the sign-in and sign-up pages. */
export function AuthShell({
  title,
  hint,
  children,
  footer,
}: {
  title: string;
  hint: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="relative isolate px-4 py-10 sm:py-16">
      <div aria-hidden className="bg-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_65%)]" />
      <div
        aria-hidden
        className="absolute -top-24 left-1/2 -z-10 h-72 w-[40rem] max-w-full -translate-x-1/2 rounded-full bg-brand/20 blur-3xl"
      />
      <div className="mx-auto w-full max-w-md animate-in fade-in slide-in-from-bottom-3 duration-500">
        <Link href="/" aria-label="Auren home" className="mx-auto mb-6 flex w-fit items-center">
          <Image src="/auren-logo.svg" alt="" width={725} height={498} priority className="h-9 w-auto" />
        </Link>
        <section className="relative overflow-hidden rounded-3xl border border-border/80 bg-card/70 p-6 shadow-xl shadow-black/5 backdrop-blur-xl sm:p-8">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-brand/50 to-transparent"
          />
          <header className="relative mb-6 space-y-1.5 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="text-sm text-muted-foreground">{hint}</p>
          </header>
          <div className="relative [&_input]:bg-background/70">{children}</div>
        </section>
        {footer ? <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div> : null}
      </div>
    </div>
  );
}

/** Two-option segmented switch (password / one-time code, email / mobile). */
export function AuthTabs<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; icon?: ReactNode }[];
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "inline-flex h-9 items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors",
            value === option.value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.icon}
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Only same-site paths are allowed as a post-login destination. */
export function safeNext(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  return value;
}
