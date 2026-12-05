import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageShell, SectionTitle } from "@/components/site/PageShell";
import { DivisionArt } from "@/components/site/DivisionArt";
import { divisions, formatINR } from "@/lib/catalog";

export const metadata = {
  title: "Products — Digital Heroes",
  description: "Browse six print divisions: labels, race numbers, MTB boards, stamps, trophies and laser-cut work.",
};

export default function ProductsPage() {
  return (
    <PageShell>
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionTitle eyebrow="§ Catalogue" title="Pick a division." italic="Configure the rest.">
          Every product is built from options — choose any size, material and quantity on the next screen.
        </SectionTitle>
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {divisions.map((d) => (
            <Link key={d.slug} href={`/products/${d.slug}`} className="group grid overflow-hidden rounded-2xl border border-border bg-card transition-all hover:-translate-y-1 hover:shadow-soft sm:grid-cols-[200px_1fr]">
              <DivisionArt d={d} className="aspect-square sm:aspect-auto" />
              <div className="flex flex-col justify-between p-6">
                <div>
                  <h2 className="text-2xl font-semibold">{d.name}</h2>
                  <p className="mt-2 text-muted-foreground">{d.tagline}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {d.materials.map((m) => <span key={m.id} className="rounded-full bg-secondary px-2.5 py-1 text-xs text-secondary-foreground">{m.name}</span>)}
                  </div>
                </div>
                <div className="mt-6 flex items-center justify-between">
                  <span className="font-mono text-sm text-muted-foreground">from <span className="font-semibold text-foreground">{formatINR(d.minUnit)}</span>/unit</span>
                  <span className="flex items-center gap-1 text-sm font-medium text-accent">Configure <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
