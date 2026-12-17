import Link from "next/link";
import { Logo } from "@/components/logo";

export function Footer() {
  return (
    <footer className="border-t bg-muted/20">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between lg:px-8">
        <div className="max-w-xs space-y-3">
          <Logo />
          <p className="text-sm text-muted-foreground">
            Market data for information only. Not financial advice.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-8 text-sm sm:grid-cols-3">
          <div className="space-y-3">
            <p className="font-medium">Product</p>
            <ul className="space-y-2 text-muted-foreground">
              <li><Link href="/#markets" className="hover:text-foreground">Markets</Link></li>
              <li><Link href="/#converter" className="hover:text-foreground">Converter</Link></li>
              <li><Link href="/#about" className="hover:text-foreground">About</Link></li>
            </ul>
          </div>
          <div className="space-y-3">
            <p className="font-medium">Data</p>
            <ul className="space-y-2 text-muted-foreground">
              <li><a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" className="hover:text-foreground">CoinGecko</a></li>
              <li><a href="https://coincap.io" target="_blank" rel="noreferrer" className="hover:text-foreground">CoinCap</a></li>
            </ul>
          </div>
        </nav>
      </div>
      <div className="border-t">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-muted-foreground sm:px-6 lg:px-8">
          © {new Date().getFullYear()} Tokena. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
