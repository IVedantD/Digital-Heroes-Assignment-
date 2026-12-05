"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/catalog";
import type { OrderView } from "@/lib/order-view";

export function OrderDesk({ refCode, justPaid }: { refCode: string; justPaid: boolean }) {
  const [order, setOrder] = useState<OrderView | null>(null);
  const [stripe, setStripe] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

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
    const response = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ref: refCode }),
    });
    const data = await response.json();
    setBusy(false);
    if (!response.ok) {
      toast.error(data.error || "Payment did not start.");
      return;
    }
    if (data.url) {
      window.location.href = data.url;
      return;
    }
    setOrder(data.order);
    toast.success("Test payment recorded. No card was charged.");
  }

  async function proof(action: "approve" | "changes") {
    setBusy(true);
    const response = await fetch(`/api/orders/${refCode}/proof`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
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
        {order && (
          <div className="mt-8 space-y-6 rounded-3xl border border-border bg-card p-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs tracking-[0.18em] text-muted-foreground">{order.statusLabel.toUpperCase()} · PROOF v{order.proofVersion || "—"}</p>
                <h2 className="mt-2 text-2xl font-semibold">{order.productName}</h2>
                <p className="mt-1 text-muted-foreground">{order.qty.toLocaleString("en-IN")} units · {order.date}</p>
              </div>
              <p className="font-display text-4xl font-bold">{formatINR(order.total)}</p>
            </div>
            {justPaid && <p className="rounded-xl bg-sage/15 px-4 py-3 text-sm text-primary">Payment received. Approve the proof and production can run the file.</p>}
            {order.status === "quote" && (
              <div className="space-y-3 border-t border-border pt-6">
                <p className="text-sm text-muted-foreground">{stripe ? "Stripe is in test mode. Use a Stripe test card." : "Test checkout is on. No card is charged until Stripe test keys are added."}</p>
                <Button disabled={busy} className="bg-accent text-accent-foreground shadow-accent hover:bg-accent/90" onClick={pay}>{busy ? "Please wait…" : stripe ? "Pay with Stripe" : "Place test payment"}</Button>
              </div>
            )}
            {order.status !== "quote" && !order.approved && (
              <div className="flex flex-wrap gap-3 border-t border-border pt-6">
                <Button disabled={busy} className="bg-accent text-accent-foreground shadow-accent hover:bg-accent/90" onClick={() => proof("approve")}><Check className="size-4" /> Approve proof v{order.proofVersion}</Button>
                <Button disabled={busy} variant="outline" onClick={() => proof("changes")}><MessageSquare className="size-4" /> Request changes</Button>
              </div>
            )}
            {order.approved && <p className="border-t border-border pt-6 text-sm text-primary">Approved. Print files are unlocked for the production desk. Customers keep the invoice only.</p>}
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
