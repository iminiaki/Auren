import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Hero } from "@/components/hero";
import { Markets } from "@/components/markets";
import { Converter } from "@/components/converter";

export default function Home() {
  return (
    <div className="font-sans">
      <Navbar />
      <main>
        <Hero />
        <Markets />
        <Converter />
        <section id="about" className="py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-6 md:grid-cols-3">
            <div className="p-6 rounded-xl border border-border bg-card">
              <h3 className="text-lg font-semibold">Secure</h3>
              <p className="mt-2 text-muted-foreground">We prioritize security in every layer.</p>
            </div>
            <div className="p-6 rounded-xl border border-border bg-card">
              <h3 className="text-lg font-semibold">Fast</h3>
              <p className="mt-2 text-muted-foreground">Lightning-fast market data and UI.</p>
            </div>
            <div className="p-6 rounded-xl border border-border bg-card">
              <h3 className="text-lg font-semibold">Beautiful</h3>
              <p className="mt-2 text-muted-foreground">A polished, modern trading experience.</p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
