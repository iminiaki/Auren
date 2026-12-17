import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 font-semibold tracking-tight", className)}>
      <Image src="/auren-logo.svg" alt="" width={725} height={498} priority className="h-6 w-auto" />
      <span className="text-lg">Auren</span>
    </Link>
  );
}
