import { Gauge, LineChart, Search, ShieldCheck } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const FEATURES = [
  {
    icon: Gauge,
    title: "Real-time data",
    body: "Prices refresh automatically, with server-side caching and fallback providers so the board stays up.",
  },
  {
    icon: LineChart,
    title: "Interactive charts",
    body: "Explore price history from 24 hours to a full year, with precise values on hover.",
  },
  {
    icon: Search,
    title: "Find anything fast",
    body: "Press ⌘K from any page to search thousands of tokens by name or symbol.",
  },
  {
    icon: ShieldCheck,
    title: "Read-only and private",
    body: "No account, no wallet connection, no tracking. Just transparent market information.",
  },
];

export function Features() {
  return (
    <section id="about" className="py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-medium text-brand">Why Tokena</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance">
            Everything you need to follow the market
          </h2>
          <p className="mt-3 text-muted-foreground">A focused toolkit with no noise or clutter.</p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <Card key={title} className="shadow-none transition-colors hover:border-brand/40">
              <CardHeader>
                <div className="mb-3 grid size-10 place-items-center rounded-lg bg-brand/10 text-brand">
                  <Icon className="size-5" />
                </div>
                <CardTitle>{title}</CardTitle>
                <CardDescription className="leading-relaxed">{body}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
