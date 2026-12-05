"use client";

import { useState } from "react";
import { PageShell, SectionTitle } from "@/components/site/PageShell";
import { DivisionArt } from "@/components/site/DivisionArt";
import { divisions } from "@/lib/catalog";

const clients = ["Kavya Organics", "Monsoon Half", "Ridge Riders", "Mehta & Sons", "Pune Chess Club", "Studio Kiln", "Brew Lab", "Trailblaze"];

export function GalleryView() {
  const [f, setF] = useState("all");
  const items = Array.from({ length: 12 }, (_, i) => ({ d: divisions[i % 6]!, c: clients[i % clients.length]!, i })).filter((x) => f === "all" || x.d.slug === f);
  return (
    <PageShell>
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionTitle eyebrow="§ Gallery" title="Real work," italic="really printed." />
        <div className="mt-8 flex flex-wrap gap-2">
          {[{ slug: "all", short: "All work" }, ...divisions].map((d) => (
            <button key={d.slug} type="button" onClick={() => setF(d.slug)} className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${f === d.slug ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/50"}`}>{d.short}</button>
          ))}
        </div>
        <div className="mt-10 columns-1 gap-4 sm:columns-2 lg:columns-3">
          {items.map(({ d, c, i }) => (
            <figure key={i} className="group mb-4 break-inside-avoid overflow-hidden rounded-2xl border border-border bg-card">
              <DivisionArt d={d} className={`${["aspect-square", "aspect-[4/5]", "aspect-[4/3]"][i % 3]} transition-transform duration-500 group-hover:scale-[1.03]`} />
              <figcaption className="flex items-center justify-between p-4 text-sm"><span className="font-medium">{c}</span><span className="font-mono text-xs text-muted-foreground">{d.short}</span></figcaption>
            </figure>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
