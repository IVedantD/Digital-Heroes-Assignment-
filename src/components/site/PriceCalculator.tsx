"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BadgePercent } from "lucide-react";
import { divisions, formatINR, type Division } from "@/lib/catalog";
import { quote, TIERS } from "@/lib/pricing";
import { Button } from "@/components/ui/button";

export function PriceCalculator({ fixed }: { fixed?: Division }) {
  const [slug, setSlug] = useState(fixed?.slug ?? divisions[0]!.slug);
  const d = fixed ?? divisions.find((x) => x.slug === slug) ?? divisions[0]!;
  const [sizeIdx, setSizeIdx] = useState(0);
  const [mat, setMat] = useState(d.materials[0]!.id);
  const [qty, setQty] = useState(250);
  const [orientation, setOrientation] = useState<"landscape" | "portrait">("landscape");
  const [signedIn, setSignedIn] = useState(false);
  const size = d.sizes[sizeIdx] ?? d.sizes[0]!;
  const wide = Math.max(size.w, size.h);
  const narrow = Math.min(size.w, size.h);
  const plate = orientation === "portrait" ? { w: narrow, h: wide } : { w: wide, h: narrow };
  const q = useMemo(() => quote(d, { w: plate.w, h: plate.h, materialId: mat, qty }), [d, plate, mat, qty]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetch("/api/auth/session").then((response) => response.json()).then((data) => setSignedIn(Boolean(data.user)));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const pick = (s: string) => {
    const nd = divisions.find((x) => x.slug === s)!;
    setSlug(s); setSizeIdx(0); setMat(nd.materials[0]!.id);
  };

  const chip = (active: boolean) =>
    `rounded-lg border px-3 py-2 text-sm font-medium transition-all ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/50"}`;

  return (
    <div className={`grid overflow-hidden rounded-2xl border border-border bg-card shadow-soft ${fixed ? "" : "lg:grid-cols-[1.5fr_1fr]"}`}>
      <div className="space-y-6 p-6 sm:p-8">
        {!fixed && (
          <fieldset>
            <legend className="eyebrow mb-3">01 · Product</legend>
            <div className="flex flex-wrap gap-2">
              {divisions.map((x) => <button key={x.slug} type="button" className={chip(x.slug === d.slug)} onClick={() => pick(x.slug)}>{x.short}</button>)}
            </div>
          </fieldset>
        )}
        <fieldset>
          <legend className="eyebrow mb-3">{fixed ? "01" : "02"} · Size (cm)</legend>
          <div className="flex flex-wrap gap-2">
            {d.sizes.map((s, i) => <button key={i} type="button" className={chip(i === sizeIdx)} onClick={() => setSizeIdx(i)}>{s.w} × {s.h}</button>)}
          </div>
        </fieldset>
        <fieldset>
          <legend className="eyebrow mb-3">{fixed ? "02" : "03"} · Orientation</legend>
          <div className="flex flex-wrap gap-2">
            {(["landscape", "portrait"] as const).map((value) => (
              <button key={value} type="button" className={chip(orientation === value)} onClick={() => setOrientation(value)}>{value === "landscape" ? "Landscape" : "Portrait"} · {value === "landscape" ? `${wide} × ${narrow}` : `${narrow} × ${wide}`}</button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="eyebrow mb-3">{fixed ? "03" : "04"} · Material</legend>
          <div className="flex flex-wrap gap-2">
            {d.materials.map((m) => <button key={m.id} type="button" className={chip(m.id === mat)} onClick={() => setMat(m.id)}>{m.name}</button>)}
          </div>
        </fieldset>
        <fieldset>
          <legend className="eyebrow mb-3">{fixed ? "04" : "05"} · Quantity</legend>
          <div className="flex items-center gap-4">
            <input type="range" min={1} max={2000} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Quantity slider" />
            <input type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} className="w-24 rounded-lg border border-input bg-background px-3 py-2 text-right font-mono" aria-label="Quantity" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {[...TIERS].reverse().map((t) => (
              <span key={t.min} className={`rounded-full px-2.5 py-1 font-mono text-[0.68rem] ${qty >= t.min ? "bg-sage/20 text-primary" : "bg-muted text-muted-foreground"}`}>{t.min}+ · −{t.discount * 100}%</span>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="flex flex-col justify-between bg-ink p-6 text-ink-foreground sm:p-8">
        <div>
          <p className="font-mono text-xs tracking-[0.2em] opacity-60">INSTANT PRICE · {d.name.toUpperCase()}</p>
          <p className="mt-4 font-display text-5xl font-bold tabular-nums" aria-live="polite">{formatINR(q.total)}</p>
          <p className="mt-1 text-sm opacity-70">incl. 18% GST · {formatINR(q.unit)} per unit</p>
          <dl className="mt-6 space-y-2 border-t border-sidebar-border pt-4 font-mono text-sm">
            <div className="flex justify-between"><dt className="opacity-60">Net</dt><dd>{formatINR(q.net)}</dd></div>
            <div className="flex justify-between"><dt className="opacity-60">GST</dt><dd>{formatINR(q.vat)}</dd></div>
            {q.discount > 0 && (
              <div className="flex justify-between text-accent"><dt className="flex items-center gap-1"><BadgePercent className="size-4" /> Volume −{q.discount * 100}%</dt><dd>−{formatINR(q.saved)}</dd></div>
            )}
          </dl>
        </div>
        <Button asChild size="lg" className="mt-8 bg-accent text-accent-foreground shadow-accent hover:bg-accent/90">
          <Link href={signedIn ? `/designer?product=${d.slug}&w=${plate.w}&h=${plate.h}&material=${mat}&qty=${qty}` : `/login?next=${encodeURIComponent(`/designer?product=${d.slug}&w=${plate.w}&h=${plate.h}&material=${mat}&qty=${qty}`)}`}>Design this <ArrowRight className="size-4" /></Link>
        </Button>
      </div>
    </div>
  );
}
