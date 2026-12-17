import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { SearchX } from "lucide-react";
import "./(frontend)/globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Page not found · Auren",
};

/** 404 for URLs outside every route group (the site and /admin have their own root layouts). */
export default function GlobalNotFound() {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} min-h-dvh font-sans antialiased`}>
        <ThemeProvider>
          <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-4 text-center">
            <div className="mb-5 grid size-14 place-items-center rounded-full bg-muted">
              <SearchX className="size-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-brand">404</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">We couldn&apos;t find that page</h1>
            <p className="mt-2 text-muted-foreground">The link may be broken, or the page may have moved.</p>
            <Button asChild className="mt-6">
              <Link href="/">Back to Auren</Link>
            </Button>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
