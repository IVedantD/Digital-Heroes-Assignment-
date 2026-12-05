import type { ReactNode } from "react";
import type { Division } from "@/lib/catalog";

const tone = {
  primary: "bg-primary text-primary-foreground",
  accent: "bg-accent text-accent-foreground",
  sage: "bg-sage text-primary-foreground",
  ink: "bg-ink text-ink-foreground",
} as const;

// Stylised product mock for each division, drawn in tokens so it follows the palette.
export function DivisionArt({ d, className = "" }: { d: Division; className?: string }) {
  return (
    <div className={`relative overflow-hidden ${tone[d.hue]} ${className}`}>
      <div className="blueprint absolute inset-0 opacity-40" />
      <div className="relative grid h-full place-items-center p-6">{shapes[d.slug] ?? null}</div>
    </div>
  );
}

const shapes: Record<string, ReactNode> = {
  labels: (
    <div className="relative size-28">
      <div className="absolute inset-0 rotate-[-8deg] rounded-full border-2 border-dashed border-current/50" />
      <div className="absolute inset-3 grid place-items-center rounded-full bg-background text-center text-foreground shadow-soft">
        <span className="font-serif text-2xl italic leading-none">Kavya<br /><span className="font-mono text-[0.55rem] not-italic tracking-[0.2em]">ORGANIC</span></span>
      </div>
    </div>
  ),
  "race-numbers": (
    <div className="w-40 rotate-[3deg] rounded-md bg-background p-3 text-center text-foreground shadow-soft">
      <div className="flex justify-between"><span className="size-2 rounded-full bg-muted-foreground/40" /><span className="size-2 rounded-full bg-muted-foreground/40" /></div>
      <div className="font-display text-5xl font-bold tracking-tighter">0427</div>
      <div className="mt-1 font-mono text-[0.55rem] tracking-[0.2em] text-accent">MONSOON HALF · 21K</div>
    </div>
  ),
  "mtb-boards": (
    <div className="grid h-28 w-36 place-items-center rounded-[1.4rem] border-4 border-accent bg-background text-foreground shadow-soft">
      <span className="font-display text-5xl font-bold">88</span>
    </div>
  ),
  stamps: (
    <div className="flex flex-col items-center">
      <div className="h-10 w-12 rounded-t-xl bg-background/90" />
      <div className="grid h-14 w-32 place-items-center rounded-md border-2 border-background bg-background/10 font-mono text-[0.6rem] tracking-[0.2em]">MEHTA &amp; SONS<br />APPROVED</div>
    </div>
  ),
  trophies: (
    <div className="flex flex-col items-center">
      <div className="grid h-24 w-20 place-items-center rounded-t-full border-2 border-background/80 bg-background/20 font-serif text-xl italic">1st</div>
      <div className="h-4 w-24 rounded-sm bg-background/90" />
    </div>
  ),
  "laser-cut": (
    <svg viewBox="0 0 120 120" className="size-32" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="60" cy="60" r="50" strokeDasharray="4 3" />
      <path d="M60 15 L72 48 L105 48 L78 68 L88 100 L60 80 L32 100 L42 68 L15 48 L48 48 Z" />
      <circle cx="60" cy="60" r="10" />
    </svg>
  ),
};
