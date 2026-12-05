"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useRouter } from "next/navigation";
import { AlignCenter, AlignLeft, AlignRight, Bold, FileUp, Plus, RotateCw, Trash2, Type } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { divisions, getDivision } from "@/lib/catalog";

type DesignFont = "display" | "sans" | "serif" | "mono";
type DesignAlign = "left" | "center" | "right";
type El = {
  id: number;
  text: string;
  x: number;
  y: number;
  size: number;
  rot: number;
  color: "foreground" | "primary" | "accent";
  bold: boolean;
  font: DesignFont;
  align: DesignAlign;
  width: number;
};
const colorClass = { foreground: "text-foreground", primary: "text-primary", accent: "text-accent" };
const fontStack: Record<DesignFont, string> = {
  display: "var(--font-display-next), sans-serif",
  sans: "var(--font-sans-next), sans-serif",
  serif: "var(--font-serif-next), serif",
  mono: "var(--font-mono-next), monospace",
};
const FONT_MIN = 10, FONT_MAX = 96;
const WIDTH_MIN = 24, WIDTH_MAX = 84;

export function Designer({ product, w, h, material, qty, design }: { product?: string; w?: string; h?: string; material?: string; qty?: string; design?: string }) {
  const [slug, setSlug] = useState(product ?? "race-numbers");
  const d = getDivision(slug) ?? divisions[1]!;
  const router = useRouter();
  const width = Number(w) || d.sizes[0]!.w;
  const height = Number(h) || d.sizes[0]!.h;
  const [plate, setPlate] = useState({ w: width, h: height });
  const [materialId, setMaterialId] = useState(material || d.materials[0]!.id);
  const quantity = Number(qty) || 250;
  const [designName, setDesignName] = useState("");
  const orientation = plate.w >= plate.h ? "landscape" : "portrait";
  const [uploadName, setUploadName] = useState<string>();
  const [uploadPath, setUploadPath] = useState<string>();
  const [csvText, setCsvText] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [els, setEls] = useState<El[]>([
    { id: 1, text: "0427", x: 50, y: 48, size: 80, rot: 0, color: "foreground", bold: true, font: "display", align: "center", width: 70 },
    { id: 2, text: "MONSOON HALF · 21K", x: 50, y: 82, size: 14, rot: 0, color: "accent", bold: false, font: "mono", align: "center", width: 70 },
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

  useEffect(() => {
    if (!design) return;
    const timer = window.setTimeout(() => {
      void fetch(`/api/designs/${design}`).then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        if (data.productSlug) setSlug(data.productSlug);
        if (data.w && data.h) setPlate({ w: Number(data.w), h: Number(data.h) });
        if (data.materialId) setMaterialId(data.materialId);
        if (Array.isArray(data.elements) && data.elements.length) {
          setEls(data.elements.map((element: Partial<El>) => ({
            id: element.id ?? Date.now(),
            text: element.text ?? "",
            x: element.x ?? 50,
            y: element.y ?? 50,
            size: element.size ?? 24,
            rot: element.rot ?? 0,
            color: element.color ?? "foreground",
            bold: Boolean(element.bold),
            font: element.font ?? "sans",
            align: element.align ?? "center",
            width: element.width ?? 60,
          })));
        }
        if (data.csvText) setCsvText(data.csvText);
        if (data.uploadName) setUploadName(data.uploadName);
        if (data.name) setDesignName(data.name);
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [design]);

  function setOrientation(next: "landscape" | "portrait") {
    setPlate((current) => {
      const wide = Math.max(current.w, current.h);
      const narrow = Math.min(current.w, current.h);
      return next === "portrait" ? { w: narrow, h: wide } : { w: wide, h: narrow };
    });
  }

  const nextUrl = `/designer?product=${d.slug}&w=${plate.w}&h=${plate.h}&material=${materialId}&qty=${quantity}`;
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
            <button type="button" className={tool} aria-label="Add text" onClick={() => { const id = Date.now(); setEls((a) => [...a, { id, text: "New text", x: 50, y: 30, size: 24, rot: 0, color: "primary", bold: false, font: "sans", align: "center", width: 50 }]); setSel(id); }}><Type className="size-4" /></button>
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
                router.push(`/login?next=${encodeURIComponent(nextUrl)}`);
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
            <div ref={area} style={{ aspectRatio: `${plate.w} / ${plate.h}` }} className="relative w-full max-w-2xl touch-none select-none rounded-md bg-card shadow-soft">
              <div className="pointer-events-none absolute inset-[8%] rounded border border-dashed border-sage" />
              <span className="pointer-events-none absolute left-2 top-1 font-mono text-[0.55rem] tracking-[0.2em] text-muted-foreground">SAFE ZONE · {plate.w}×{plate.h} CM · {d.print.bleedMm}MM BLEED</span>
              {els.map((e) => (
                <div key={e.id} onPointerDown={onDrag(e.id)} style={{ left: `${e.x}%`, top: `${e.y}%`, width: `${e.width}%`, fontSize: `clamp(8px, ${e.size / 8}vw, ${e.size}px)`, fontFamily: fontStack[e.font], textAlign: e.align, transform: `translate(-50%,-50%) rotate(${e.rot}deg)` }}
                  className={`absolute cursor-move break-words leading-none ${colorClass[e.color]} ${e.bold ? "font-bold" : "font-medium"} ${e.id === sel ? "outline-2 outline-offset-4 outline-accent outline-dashed" : ""}`}>
                  {e.text}
                </div>
              ))}
            </div>
          </div>

          <aside className="space-y-5 rounded-2xl border border-border bg-card p-5">
            <div>
              <p className="eyebrow">Orientation · {plate.w}×{plate.h} cm</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(["landscape", "portrait"] as const).map((value) => (
                  <button key={value} type="button" onClick={() => setOrientation(value)} className={`rounded-lg border px-3 py-2 text-sm ${orientation === value ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}>{value === "landscape" ? "Landscape" : "Portrait"}</button>
                ))}
              </div>
            </div>
            {cur ? (
              <>
                <div><label className="eyebrow" htmlFor="txt">Text</label>
                  <input id="txt" value={cur.text} onChange={(e) => upd({ text: e.target.value })} className="mt-2 w-full rounded-lg border border-input bg-background px-3 py-2" /></div>
                <div><label className="eyebrow" htmlFor="sz">Size · {cur.size}px</label>
                  <input id="sz" type="range" min={FONT_MIN} max={FONT_MAX} value={cur.size} onChange={(e) => upd({ size: Number(e.target.value) })} className="mt-2 w-full accent-[var(--accent)]" />
                  <p className="mt-1 font-mono text-[0.65rem] text-muted-foreground">MIN {FONT_MIN} · MAX {FONT_MAX} · SHRINK-TO-FIT ON</p></div>
                <div>
                  <label className="eyebrow" htmlFor="font">Font</label>
                  <select id="font" value={cur.font} onChange={(e) => upd({ font: e.target.value as DesignFont })} className="mt-2 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm">
                    <option value="display">Space Grotesk</option>
                    <option value="sans">Inter</option>
                    <option value="serif">Instrument Serif</option>
                    <option value="mono">JetBrains Mono</option>
                  </select>
                </div>
                <div>
                  <p className="eyebrow">Align</p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {([["left", AlignLeft, "Align left"], ["center", AlignCenter, "Align centre"], ["right", AlignRight, "Align right"]] as const).map(([value, Icon, label]) => (
                      <button key={value} type="button" aria-label={label} onClick={() => upd({ align: value })} className={`grid h-9 place-items-center rounded-lg border ${cur.align === value ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}><Icon className="size-4" /></button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="eyebrow" htmlFor="box">Width · {cur.width}%</label>
                  <input id="box" type="range" min={WIDTH_MIN} max={WIDTH_MAX} value={cur.width} onChange={(e) => upd({ width: Number(e.target.value) })} className="mt-2 w-full accent-[var(--accent)]" />
                </div>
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
              {csvText && <p className="text-xs text-muted-foreground">CSV attached. One print file will be made per row after approval.</p>}
              <label className="eyebrow" htmlFor="design-name">Design name</label>
              <input id="design-name" value={designName} onChange={(event) => setDesignName(event.target.value)} placeholder={`${d.short} ${plate.w}×${plate.h}`} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
              <Button disabled={busy} variant="outline" className="w-full" onClick={async () => {
                setBusy(true);
                const response = await fetch("/api/designs", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ name: designName, productSlug: d.slug, w: plate.w, h: plate.h, materialId, elements: els, uploadName, uploadPath, csvText }),
                });
                const data = await response.json();
                setBusy(false);
                if (response.status === 401) { router.push(`/login?next=${encodeURIComponent(nextUrl)}`); return; }
                if (!response.ok) { toast.error(data.error || "Could not save this design."); return; }
                toast.success("Design saved to your account.");
              }}>Save design</Button>
              <Button disabled={busy} className="w-full bg-accent text-accent-foreground shadow-accent hover:bg-accent/90" onClick={async () => {
                setBusy(true);
                const response = await fetch("/api/orders", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ productSlug: d.slug, w: plate.w, h: plate.h, materialId, qty: quantity, elements: els, uploadName, uploadPath, csvText, name: designName }),
                });
                const data = await response.json();
                setBusy(false);
                if (response.status === 401) {
                  router.push(`/login?next=${encodeURIComponent(nextUrl)}`);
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
