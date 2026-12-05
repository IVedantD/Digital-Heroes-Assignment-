import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, FileCheck2, Layers, PenTool, RefreshCw, Zap } from "lucide-react";
import { PageShell, SectionTitle } from "@/components/site/PageShell";
import { DivisionArt } from "@/components/site/DivisionArt";
import { PriceCalculator } from "@/components/site/PriceCalculator";
import { Button } from "@/components/ui/button";
import { divisions, PIPELINE } from "@/lib/catalog";

export const metadata = {
  title: "Digital Heroes — Print, proofed and produced",
  description: "Labels, race numbers, MTB boards, stamps, trophies and laser-cut work. Instant pricing, online designer, versioned proofs.",
};

const steps = [
  { icon: Layers, t: "Configure", d: "Pick size, material and quantity. Price updates as you go." },
  { icon: PenTool, t: "Design", d: "Edit inside the printable area, or upload finished artwork." },
  { icon: FileCheck2, t: "Approve proof", d: "Every revision is versioned. Nothing prints until you approve." },
  { icon: RefreshCw, t: "Reorder", d: "Saved designs come back in one click, months later." },
];

export default function HomePage() {
  return (
    <PageShell>
      <section className="relative overflow-hidden">
        <div className="blueprint absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:pt-24">
          <div className="fade-up">
            <p className="eyebrow">§ Web-to-print · Six divisions</p>
            <h1 className="mt-5 text-5xl font-bold leading-[0.95] sm:text-7xl">
              Print that&apos;s <span className="font-serif font-normal italic tracking-normal text-sage">proofed,</span><br />priced and produced.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">
              From a sheet of labels to 3,500 race bibs merged from a spreadsheet — configure it, design it, approve the proof and we run it. No quote forms. No waiting.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-accent text-accent-foreground shadow-accent hover:bg-accent/90"><Link href="/products">Browse products <ArrowRight className="size-4" /></Link></Button>
              <Button asChild size="lg" variant="outline"><a href="#price">Get an instant price</a></Button>
            </div>
            <dl className="mt-12 grid max-w-md grid-cols-3 gap-4">
              {[["6", "divisions"], ["24h", "proof turnaround"], ["1-click", "reorder"]].map(([n, l]) => (
                <div key={l} className="rounded-xl border border-border bg-card p-4">
                  <dt className="font-display text-2xl font-bold text-primary">{n}</dt>
                  <dd className="mt-1 font-mono text-[0.62rem] uppercase tracking-[0.15em] text-muted-foreground">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="fade-up grid grid-cols-2 gap-3 [animation-delay:150ms]">
            {divisions.slice(0, 4).map((d, i) => (
              <Link key={d.slug} href={`/products/${d.slug}`} className={`group overflow-hidden rounded-2xl shadow-soft transition-transform hover:-translate-y-1 ${i % 2 ? "translate-y-8" : ""}`}>
                <DivisionArt d={d} className="aspect-square" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="overflow-hidden border-y border-border bg-primary py-4 text-primary-foreground">
        <div className="marquee flex w-max gap-12 whitespace-nowrap font-display text-xl font-semibold">
          {[...divisions, ...divisions].map((d, i) => (
            <span key={i} className="flex items-center gap-12">{d.name}<span className="text-accent">✦</span></span>
          ))}
        </div>
      </div>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionTitle eyebrow="§ 01 · Product hub" title="Six divisions." italic="One counter.">
            Each range is one flexible product — sizes and materials are options, not a wall of near-identical listings.
          </SectionTitle>
          <Link href="/products" className="flex items-center gap-1 font-medium text-primary hover:underline">All products <ArrowUpRight className="size-4" /></Link>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {divisions.map((d, i) => (
            <Link key={d.slug} href={`/products/${d.slug}`} className="group overflow-hidden rounded-2xl border border-border bg-card transition-all hover:-translate-y-1 hover:shadow-soft">
              <DivisionArt d={d} className="aspect-[4/3] transition-transform duration-500 group-hover:scale-[1.03]" />
              <div className="flex items-start justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className="font-mono text-[0.65rem] tracking-[0.2em] text-muted-foreground">0{i + 1}</p>
                  <h3 className="mt-1 text-xl font-semibold">{d.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{d.tagline}</p>
                </div>
                <span className="grid size-9 shrink-0 place-items-center rounded-full border border-border transition-colors group-hover:border-accent group-hover:bg-accent group-hover:text-accent-foreground"><ArrowUpRight className="size-4" /></span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section id="price" className="scroll-mt-20 bg-secondary/60 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionTitle eyebrow="§ 02 · Instant price" title="Know the price" italic="before you design.">
            Volume discounts kick in automatically from 100 units. GST included, no surprises at checkout.
          </SectionTitle>
          <div className="mt-12"><PriceCalculator /></div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <SectionTitle eyebrow="§ 03 · The flow" title="Four steps," italic="zero guesswork." />
        <ol className="mt-12 grid gap-4 md:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.t} className="relative rounded-2xl border border-border bg-card p-6">
              <span className="absolute right-5 top-4 font-serif text-5xl italic text-secondary">{i + 1}</span>
              <s.icon className="size-6 text-accent" />
              <h3 className="mt-6 text-lg font-semibold">{s.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-ink py-24 text-ink-foreground">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="font-mono text-xs tracking-[0.22em] text-accent">§ 04 · BEHIND THE COUNTER</p>
            <h2 className="mt-3 text-4xl font-bold sm:text-5xl">Built for the <span className="font-serif font-normal italic tracking-normal text-sage">production floor.</span></h2>
            <p className="mt-4 text-lg opacity-70">Approved designs become print-ready PDFs with bleed and resolution set per product. Spreadsheets become one file per runner.</p>
            <ul className="mt-8 space-y-3">
              {["Print-ready PDF & PNG generated per order", "CSV merge — one bib per row, text auto-fits", "Files unlock only after proof approval", "Every revision logged: who approved, and when"].map((t) => (
                <li key={t} className="flex items-center gap-3"><span className="grid size-6 place-items-center rounded-full bg-accent text-accent-foreground"><Check className="size-3.5" /></span>{t}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-sidebar-border bg-sidebar-accent p-6">
            <p className="font-mono text-xs tracking-[0.2em] opacity-60">LIVE PIPELINE</p>
            <div className="mt-6 space-y-3">
              {PIPELINE.map((s, i) => (
                <div key={s} className="flex items-center gap-4">
                  <span className={`grid size-8 shrink-0 place-items-center rounded-full font-mono text-xs ${i < 4 ? "bg-accent text-accent-foreground" : "border border-sidebar-border"}`}>{i + 1}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-sidebar-border"><div className="h-full rounded-full bg-sage" style={{ width: `${[100, 100, 100, 70, 0, 0][i]}%` }} /></div>
                  <span className="w-24 text-right text-sm">{s}</span>
                </div>
              ))}
            </div>
            <div className="mt-6 flex items-center gap-2 rounded-lg bg-ink p-3 font-mono text-xs"><Zap className="size-4 text-accent" /> DH-24081_RaceNumbers_2026-12-03_Output.zip</div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-accent p-10 text-accent-foreground sm:p-16">
          <div className="blueprint absolute inset-0 opacity-30" />
          <div className="relative flex flex-wrap items-end justify-between gap-8">
            <h2 className="max-w-xl text-4xl font-bold sm:text-5xl">Your next print run starts <span className="font-serif font-normal italic tracking-normal">here.</span></h2>
            <Button asChild size="lg" className="bg-ink text-ink-foreground hover:bg-ink/90"><Link href="/login">Create free account <ArrowRight className="size-4" /></Link></Button>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
