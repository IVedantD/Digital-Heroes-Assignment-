import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ChevronRight, Clock, ShieldCheck, Truck } from "lucide-react";
import { PageShell } from "@/components/site/PageShell";
import { DivisionArt } from "@/components/site/DivisionArt";
import { PriceCalculator } from "@/components/site/PriceCalculator";
import { divisions, getDivision } from "@/lib/catalog";

export function generateStaticParams() {
  return divisions.map((division) => ({ slug: division.slug }));
}

export async function generateMetadata(props: PageProps<"/products/[slug]">) {
  const { slug } = await props.params;
  const division = getDivision(slug);
  if (!division) return { title: "Product not found — Digital Heroes" };
  return {
    title: `${division.name} — Digital Heroes`,
    description: division.tagline,
  };
}

export default function ProductRoute(props: PageProps<"/products/[slug]">) {
  return (
    <Suspense fallback={<div className="p-20 text-center text-muted-foreground">Loading product…</div>}>
      <ProductPage params={props.params} />
    </Suspense>
  );
}

async function ProductPage({ params }: { params: PageProps<"/products/[slug]">["params"] }) {
  const { slug } = await params;
  const d = getDivision(slug);
  if (!d) notFound();

  return (
    <PageShell>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <nav className="flex items-center gap-1 text-sm text-muted-foreground">
          <Link href="/products" className="hover:text-foreground">Products</Link><ChevronRight className="size-4" /><span className="text-foreground">{d.name}</span>
        </nav>
        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <DivisionArt d={d} className="aspect-square rounded-3xl shadow-soft" />
            <div className="mt-4 grid grid-cols-3 gap-3">
              {[{ i: Clock, t: "Proof in 24h" }, { i: ShieldCheck, t: "Approve before print" }, { i: Truck, t: "Ships in 3–5 days" }].map(({ i: I, t }) => (
                <div key={t} className="rounded-xl border border-border bg-card p-3 text-center text-xs"><I className="mx-auto mb-1.5 size-5 text-primary" />{t}</div>
              ))}
            </div>
          </div>
          <div>
            <p className="eyebrow">§ Configure</p>
            <h1 className="mt-3 text-5xl font-bold">{d.name}</h1>
            <p className="mt-3 text-lg text-muted-foreground">{d.tagline}</p>
            <div className="mt-8"><PriceCalculator fixed={d} /></div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
