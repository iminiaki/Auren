import { Hero } from "@/components/hero";
import { Markets } from "@/components/markets";
import { Converter } from "@/components/converter";
import { Features } from "@/components/features";
import { LastaarSpotlight } from "@/components/lastaar-spotlight";

export default function Home() {
  return (
    <>
      <Hero />
      <LastaarSpotlight />
      <Markets />
      <Converter />
      <Features />
    </>
  );
}
