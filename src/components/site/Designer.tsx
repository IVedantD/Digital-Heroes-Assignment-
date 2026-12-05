"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useRouter } from "next/navigation";
import { AlignCenter, Bold, FileUp, Plus, RotateCw, Trash2, Type } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { divisions, getDivision } from "@/lib/catalog";

type El = { id: number; text: string; x: number; y: number; size: number; rot: number; color: "foreground" | "primary" | "accent"; bold: boolean };
const colorClass = { foreground: "text-foreground", primary: "text-primary", accent: "text-accent" };
const FONT_MIN = 10, FONT_MAX = 96;

export function Designer({ product, w, h, material, qty }: { product?: string; w?: string; h?: string; material?: string; qty?: string }) {
  const d = getDivision(product ?? "race-numbers") ?? divisions[1]!;
  const router = useRouter();
  const width = Number(w) || d.sizes[0]!.w;
  const height = Number(h) || d.sizes[0]!.h;
  const materialId = material || d.materials[0]!.id;
  const quantity = Number(qty) || 250;
  const [uploadName, setUploadName] = useState<string>();
  const [uploadPath, setUploadPath] = useState<string>();
  const [csvText, setCsvText] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [els, setEls] = useState<El[]>([
    { id: 1, text: "0427", x: 50, y: 48, size: 80, rot: 0, color: "foreground", bold: true },
    { id: 2, text: "MONSOON HALF · 21K", x: 50, y: 82, size: 14, rot: 0, color: "accent", bold: false },
  ]);
  const [sel, setSel] = useState(1);
  const area = useRef<HTMLDivElement>(null);
  const cur = els.find((e) => e.id === sel);
  const upd = (p: Partial<El>) => { setEls((a) => a.map((e) => (e.id === sel ? { ...e, ...p } : e))); };

  const onDrag = (id: number) => (ev: ReactPointerEvent<HTMLDivElement>) => {
    setSel(id);
    const r = area.current!.getBoundingClientRect();
    const move = (m: PointerEvent) => {
      const x = Math.min(92, Math.max(8, ((m.clientX - r.left) / r.width) * 100));
      const y = Math.min(92, Math.max(8, ((m.clientY - r.top) / r.height) * 100));
      setEls((a) => a.map((e) => (e.id === id ? { ...e, x, y } : e)));
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
    ev.preventDefault();
  };

  const tool = "grid size-10 place-items-center rounded-lg border border-border bg-card hover:border-primary";

  return (
    <PageShell>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">§ Designer · {d.name}</p>
            <h1 className="mt-2 text-4xl font-bold">Design <span className="font-serif font-normal italic tracking-normal text-sage">inside the lines.</span></h1>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="rounded-full bg-secondary px-3 py-1.5">SAFE ZONE</span>
            <span className="rounded-full bg-accent/15 px-3 py-1.5 text-accent">AWAITING PAYMENT</span>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[64px_1fr_300px]">
          <div className="flex gap-2 lg:flex-col">
            <button type="button" className={tool} aria-label="Add text" onClick={() => { const id = Date.now(); setEls((a) => [...a, { id, text: "New text", x: 50, y: 30, size: 24, rot: 0, color: "primary", bold: false }]); setSel(id); }}><Type className="size-4" /></button>
            <button type="button" className={tool} aria-label="Rotate" onClick={() => cur && upd({ rot: (cur.rot + 15) % 360 })}><RotateCw className="size-4" /></button>
            <button type="button" className={tool} aria-label="Bold" onClick={() => cur && upd({ bold: !cur.bold })}><Bold className="size-4" /></button>
            <button type="button" className={tool} aria-label="Centre" onClick={() => upd({ x: 50 })}><AlignCenter className="size-4" /></button>
            <button type="button" className={tool} aria-label="Delete" onClick={() => { setEls((a) => a.filter((e) => e.id !== sel)); }}><Trash2 className="size-4" /></button>
            <label className={`${tool} cursor-pointer`} aria-label="Upload artwork"><FileUp className="size-4" /><input type="file" accept=".pdf,.svg,.ai,.png,.csv" className="hidden" onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const body = new FormData();
              body.set("file", file);
              const response = await fetch("/api/uploads", { method: "POST", body });
              const data = await response.json();
              if (response.status === 401) {
                router.push(`/login?next=${encodeURIComponent(`/designer?product=${d.slug}&w=${width}&h=${height}&material=${materialId}&qty=${quantity}`)}`);
                return;
              }
              if (!response.ok) { toast.error(data.error || "Upload failed."); return; }
              setUploadName(data.name);
              setUploadPath(data.stored);
              if (data.csvText) setCsvText(data.csvText);
              toast.success(`${data.name} stored for this order`);
            }} /></label>
          </div>

          <div className="blueprint grid place-items-center rounded-2xl border border-border bg-muted p-6 sm:p-12">
            <div ref={area} className="relative aspect-[21/15] w-full max-w-2xl touch-none select-none rounded-md bg-card shadow-soft">
              <div className="pointer-events-none absolute inset-[8%] rounded border border-dashed border-sage" />
              <span className="pointer-events-none absolute left-2 top-1 font-mono text-[0.55rem] tracking-[0.2em] text-muted-foreground">SAFE ZONE · {width}×{height} CM · 3MM BLEED</span>
              {els.map((e) => (
                <div key={e.id} onPointerDown={onDrag(e.id)} style={{ left: `${e.x}%`, top: `${e.y}%`, fontSize: `clamp(8px, ${e.size / 8}vw, ${e.size}px)`, transform: `translate(-50%,-50%) rotate(${e.rot}deg)` }}
                  className={`absolute max-w-[84%] cursor-move whitespace-nowrap font-display leading-none ${colorClass[e.color]} ${e.bold ? "font-bold" : "font-medium"} ${e.id === sel ? "outline-2 outline-offset-4 outline-accent outline-dashed" : ""}`}>
                  {e.text}
                </div>
              ))}
            </div>
          </div>

          <aside className="space-y-5 rounded-2xl border border-border bg-card p-5">
            {cur ? (
              <>
                <div><label className="eyebrow" htmlFor="txt">Text</label>
                  <input id="txt" value={cur.text} onChange={(e) => upd({ text: e.target.value })} className="mt-2 w-full rounded-lg border border-input bg-background px-3 py-2" /></div>
                <div><label className="eyebrow" htmlFor="sz">Size · {cur.size}px</label>
                  <input id="sz" type="range" min={FONT_MIN} max={FONT_MAX} value={cur.size} onChange={(e) => upd({ size: Number(e.target.value) })} className="mt-2 w-full accent-[var(--accent)]" />
                  <p className="mt-1 font-mono text-[0.65rem] text-muted-foreground">MIN {FONT_MIN} · MAX {FONT_MAX} · SHRINK-TO-FIT ON</p></div>
                <div><p className="eyebrow">Colour</p>
                  <div className="mt-2 flex gap-2">
                    {(["foreground", "primary", "accent"] as const).map((c) => (
                      <button key={c} type="button" aria-label={c} onClick={() => upd({ color: c })} className={`size-9 rounded-full border-2 ${cur.color === c ? "border-ring" : "border-transparent"} ${{ foreground: "bg-foreground", primary: "bg-primary", accent: "bg-accent" }[c]}`} />
                    ))}
                  </div></div>
              </>
            ) : <p className="text-sm text-muted-foreground"><Plus className="mr-1 inline size-4" />Add or select an element.</p>}
            <div className="space-y-2 border-t border-border pt-5">
              {uploadName && <p className="text-xs text-muted-foreground">Artwork file: {uploadName}</p>}
              {csvText && <p className="text-xs text-muted-foreground">CSV attached. One page will be made per row after approval.</p>}
              <Button disabled={busy} className="w-full bg-accent text-accent-foreground shadow-accent hover:bg-accent/90" onClick={async () => {
                setBusy(true);
                const response = await fetch("/api/orders", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ productSlug: d.slug, w: width, h: height, materialId, qty: quantity, elements: els, uploadName, uploadPath, csvText }),
                });
                const data = await response.json();
                setBusy(false);
                if (response.status === 401) {
                  router.push(`/login?next=${encodeURIComponent(`/designer?product=${d.slug}&w=${width}&h=${height}&material=${materialId}&qty=${quantity}`)}`);
                  return;
                }
                if (!response.ok) { toast.error(data.error || "Could not save this order."); return; }
                router.push(`/orders/${data.ref}`);
              }}>{busy ? "Saving…" : "Continue to checkout"}</Button>
              <p className="text-xs text-muted-foreground">Text stays inside the dashed safe zone. Proof approval comes after payment.</p>
            </div>
          </aside>
        </div>
      </div>
    </PageShell>
  );
}
