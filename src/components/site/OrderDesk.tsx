"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { formatINR, PIPELINE } from "@/lib/catalog";
import { proofLabel, type OrderView } from "@/lib/order-view";

export function OrderDesk({ refCode, justPaid }: { refCode: string; justPaid: boolean }) {
  const [order, setOrder] = useState<OrderView | null>(null);
  const [stripe, setStripe] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function load() {
    const response = await fetch(`/api/orders/${refCode}`);
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Could not open this order.");
      return;
    }
    setOrder(data.order);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
      void fetch("/api/auth/providers").then((response) => response.json()).then((data) => setStripe(Boolean(data.stripe)));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refCode]);

  async function pay() {
    setBusy(true);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref: refCode }),
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.error || "Payment did not start.");
        setBusy(false);
        return;
      }
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      setOrder(data.order);
      toast.success("Test payment recorded. No card was charged.");
      setBusy(false);
    } catch {
      toast.error("Payment did not start.");
      setBusy(false);
    }
  }

  async function proof(action: "approve" | "changes") {
    setBusy(true);
    const response = await fetch(`/api/orders/${refCode}/proof`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, note }),
    });
    const data = await response.json();
    setBusy(false);
    if (!response.ok) {
      toast.error(data.error || "Could not update the proof.");
      return;
    }
    setOrder(data.order);
    toast.success(action === "approve" ? "Proof approved. Print files are unlocked." : "Change request saved as the next proof version.");
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <p className="eyebrow">§ Order</p>
        <h1 className="mt-2 text-4xl font-bold">{refCode}</h1>
        {error && <p className="mt-6 text-destructive">{error}</p>}
        {!order && !error && <p className="mt-8 text-sm text-muted-foreground">Loading order details…</p>}
        {order && (
          <div className="mt-8 space-y-6 rounded-3xl border border-border bg-card p-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs tracking-[0.18em] text-muted-foreground">{order.statusLabel.toUpperCase()} · PROOF v{order.proofVersion || "—"} · {order.proofVersion ? proofLabel(order.proofStatus).toUpperCase() : "WAITING"}</p>
                <h2 className="mt-2 text-2xl font-semibold">{order.productName}</h2>
                <p className="mt-1 text-muted-foreground">{order.qty.toLocaleString("en-IN")} units · {order.date}</p>
              </div>
              <p className="font-display text-4xl font-bold">{formatINR(order.total)}</p>
            </div>
            {order.plate && order.plate.w > 0 && (
              <div className="border-t border-border pt-6">
                <p className="eyebrow">Artwork on this proof · {order.plate.w}×{order.plate.h} cm</p>
                <div className="relative mx-auto mt-3 w-full max-w-md rounded-md border border-border bg-muted" style={{ aspectRatio: `${order.plate.w} / ${order.plate.h}` }}>
                  {(order.preview ?? []).map((element) => (
                    <div key={element.id} style={{ left: `${element.x}%`, top: `${element.y}%`, width: `${element.width ?? 60}%`, textAlign: element.align ?? "center", fontSize: 14 }} className={`absolute -translate-x-1/2 -translate-y-1/2 break-words leading-tight ${element.bold ? "font-bold" : ""} ${element.color === "accent" ? "text-accent" : element.color === "primary" ? "text-primary" : "text-foreground"}`}>{element.text}</div>
                  ))}
                  {(order.preview ?? []).length === 0 && <p className="grid h-full place-items-center text-sm text-muted-foreground">Uploaded file</p>}
                </div>
              </div>
            )}
            <div className="border-t border-border pt-6">
              <p className="eyebrow">Proof tracker</p>
              <div className="mt-3 flex gap-1">
                {PIPELINE.map((stage, index) => {
                  const current = PIPELINE.indexOf(order.statusLabel as (typeof PIPELINE)[number]);
                  return <span key={stage} title={stage} className={`h-1.5 flex-1 rounded-full ${index <= current ? "bg-sage" : "bg-muted"}`} />;
                })}
              </div>
              <p className="mt-2 font-mono text-[0.65rem] uppercase tracking-wider text-muted-foreground">{PIPELINE.join(" · ")}</p>
              <ol className="mt-4 space-y-2">
                {(order.proofs ?? []).map((step) => (
                  <li key={step.version} className="flex items-start justify-between gap-4 rounded-xl bg-muted px-3 py-2">
                    <span className="font-mono text-xs">Proof v{step.version}</span>
                    <span className="text-right text-sm">
                      {proofLabel(step.status)}
                      {step.note ? <span className="mt-1 block text-xs text-muted-foreground">{step.note}</span> : null}
                    </span>
                  </li>
                ))}
                {(order.proofs ?? []).length === 0 && <li className="rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground">No proof yet. Payment opens version 1 as pending.</li>}
                <li className="flex items-center justify-between rounded-xl bg-muted px-3 py-2">
                  <span className="font-mono text-xs">Order</span>
                  <span className="text-sm">{order.status === "completed" ? "Complete" : order.statusLabel}</span>
                </li>
              </ol>
            </div>
            {justPaid && <p className="rounded-xl bg-sage/15 px-4 py-3 text-sm text-primary">Payment received. Approve the proof and production can run the file.</p>}
            {order.status === "quote" && (
              <div className="space-y-3 border-t border-border pt-6">
                <p className="text-sm text-muted-foreground">{stripe ? "Stripe is in test mode. Use card 5555 5555 5555 4444, expiry 11/30, CVC 737. Nothing is charged." : "Test checkout is on. No card is charged until Stripe test keys are added."}</p>
                <Button disabled={busy} className="bg-accent text-accent-foreground shadow-accent hover:bg-accent/90" onClick={pay}>{busy ? "Please wait…" : stripe ? "Pay with Stripe" : "Place test payment"}</Button>
              </div>
            )}
            {order.status !== "quote" && !order.approved && (
              <div className="space-y-3 border-t border-border pt-6">
                <label className="text-sm" htmlFor="change-note">What should change?</label>
                <textarea id="change-note" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Tell production what to change on the next version." className="min-h-20 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
                <div className="flex flex-wrap gap-3">
                  <Button disabled={busy} className="bg-accent text-accent-foreground shadow-accent hover:bg-accent/90" onClick={() => proof("approve")}><Check className="size-4" /> Approve proof v{order.proofVersion}</Button>
                  <Button disabled={busy} variant="outline" onClick={() => proof("changes")}><MessageSquare className="size-4" /> Request changes</Button>
                </div>
              </div>
            )}
            {order.approved && <p className="border-t border-border pt-6 text-sm text-primary">Approved by {order.customer}{order.approvedAt ? ` · ${order.approvedAt}` : ""}. Print files are unlocked for the production desk. Customers keep the invoice only.</p>}
            <div className="flex flex-wrap gap-3">
              {order.invoiceFileId && <Button asChild variant="outline"><a href={`/api/files/${order.invoiceFileId}`}>Download invoice</a></Button>}
              <Button asChild variant="ghost"><Link href="/dashboard">Back to my account</Link></Button>
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
}
