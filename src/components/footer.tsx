import Link from "next/link";
import { Logo } from "@/components/logo";

export function Footer() {
  return (
    <footer data-site-footer className="mx-auto w-full max-w-7xl px-4 pb-4 pt-10 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-2xl border border-border/70 bg-background/70 shadow-lg shadow-black/5 backdrop-blur-xl supports-[backdrop-filter]:bg-background/55">
        <div className="flex flex-col gap-8 px-5 py-8 sm:px-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-xs space-y-3">
            <Logo />
            <p className="text-sm text-muted-foreground">
              Market data for information only. Not financial advice.
            </p>
          </div>
          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-8 text-sm sm:grid-cols-3"
          >
            <div className="space-y-3">
              <p className="font-medium">Product</p>
              <ul className="space-y-2 text-muted-foreground">
                <li>
                  <Link href="/#markets" className="hover:text-foreground">
                    Markets
                  </Link>
                </li>
                <li>
                  <Link href="/#converter" className="hover:text-foreground">
                    Converter
                  </Link>
                </li>
                <li>
                  <Link href="/#about" className="hover:text-foreground">
                    About
                  </Link>
                </li>
              </ul>
            </div>
            <div className="space-y-3">
              <p className="font-medium">Data</p>
              <ul className="space-y-2 text-muted-foreground">
                <li>
                  <a
                    href="https://www.coingecko.com/en/api"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-foreground"
                  >
                    CoinGecko
                  </a>
                </li>
                <li>
                  <a
                    href="https://coincap.io"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-foreground"
                  >
                    CoinCap
                  </a>
                </li>
              </ul>
            </div>
          </nav>
        </div>
        <div className="border-t border-border/70">
          <div className="flex flex-col gap-2 px-5 py-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p>© {new Date().getFullYear()} Auren. All rights reserved.</p>
            <p>
              Powered by{" "}
              <a
                href="https://nextaar.up.railway.app"
                target="_blank"
                rel="noopener"
                className="font-medium text-foreground underline-offset-4 transition-colors hover:text-brand hover:underline"
              >
                Nextaar
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
