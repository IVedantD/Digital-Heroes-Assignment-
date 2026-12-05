import Link from "next/link";

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="Digital Heroes home">
      <span className={`grid size-9 place-items-center rounded-lg ${inverted ? "bg-background text-primary" : "bg-primary text-primary-foreground"} font-display text-lg font-bold`}>
        d
      </span>
      <span className="leading-none">
        <span className="block font-display text-lg font-bold tracking-tight">digital<span className="text-accent">.</span></span>
        <span className="block font-mono text-[0.6rem] tracking-[0.3em] opacity-70">HEROES</span>
      </span>
    </Link>
  );
}
