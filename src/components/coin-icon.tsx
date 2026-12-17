import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export function CoinIcon({
  src,
  name,
  symbol,
  className,
}: {
  src?: string | null;
  name: string;
  symbol?: string;
  className?: string;
}) {
  return (
    <Avatar className={cn("size-8 bg-muted ring-1 ring-border", className)}>
      {src ? <AvatarImage src={src} alt="" loading="lazy" /> : null}
      <AvatarFallback className="text-[10px] font-semibold uppercase">
        {(symbol || name).slice(0, 3)}
      </AvatarFallback>
      <span className="sr-only">{name}</span>
    </Avatar>
  );
}
