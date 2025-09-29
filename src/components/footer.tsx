export function Footer() {
  return (
    <footer className="border-t border-border py-10 mt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-sm text-muted-foreground flex flex-col md:flex-row items-center justify-between gap-4">
        <p>© {new Date().getFullYear()} Tokena. All rights reserved.</p>
        <p>
          Data by <a className="text-[--accent] hover:underline" href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">CoinGecko</a>
        </p>
      </div>
    </footer>
  );
}


