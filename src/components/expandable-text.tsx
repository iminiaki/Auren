"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ExpandableText({ text, lines = 5 }: { text: string; lines?: number }) {
  const [open, setOpen] = React.useState(false);
  const paragraphs = text.split(/\r?\n\s*\r?\n/).filter(Boolean);
  const long = text.length > 480;

  return (
    <div>
      <div
        className={cn("space-y-3 text-sm leading-relaxed text-muted-foreground", !open && long && "overflow-hidden")}
        style={!open && long ? { display: "-webkit-box", WebkitLineClamp: lines, WebkitBoxOrient: "vertical" } : undefined}
      >
        {paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      {long && (
        <Button variant="link" size="sm" className="mt-2 h-auto px-0" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? "Show less" : "Read more"}
          <ChevronDown className={cn("transition-transform", open && "rotate-180")} />
        </Button>
      )}
    </div>
  );
}
