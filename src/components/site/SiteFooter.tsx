import Link from "next/link";
import { divisions } from "@/lib/catalog";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="bg-ink text-ink-foreground">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo inverted />
          <p className="mt-4 max-w-sm text-sm opacity-70">Six print divisions, one owned platform. Configure, design, proof and order — then reorder in one click.</p>
        </div>
        <div>
          <p className="font-mono text-xs tracking-[0.2em] opacity-60">DIVISIONS</p>
          <ul className="mt-4 space-y-2 text-sm">
            {divisions.map((d) => (
              <li key={d.slug}><Link href={`/products/${d.slug}`} className="opacity-80 hover:text-accent hover:opacity-100">{d.name}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-mono text-xs tracking-[0.2em] opacity-60">PLATFORM</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/designer" className="opacity-80 hover:text-accent">Online designer</Link></li>
            <li><Link href="/gallery" className="opacity-80 hover:text-accent">Work gallery</Link></li>
            <li><Link href="/dashboard" className="opacity-80 hover:text-accent">My account</Link></li>
            <li><Link href="/admin" className="opacity-80 hover:text-accent">Production console</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-sidebar-border">
        <div className="mx-auto flex max-w-7xl justify-between px-4 py-5 font-mono text-[0.65rem] tracking-[0.2em] opacity-60 sm:px-6">
          <span>DIGITAL HEROES · 2026</span><span>VAT-INCLUSIVE PRICING</span>
        </div>
      </div>
    </footer>
  );
}
