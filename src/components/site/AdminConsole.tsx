"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useEffect } from "react";
import { Archive, BarChart3, ChevronRight, Download, Factory, Lock, Search, Unlock, Users } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { divisions, formatINR, getDivision } from "@/lib/catalog";
import type { OrderView } from "@/lib/order-view";

type Customer = { id: string; name: string; email: string; company: string; orders: number };
type Row = OrderView;

export function AdminConsole() {
  const [orders, setOrders] = useState<Row[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [q, setQ] = useState("");
  const [stage, setStage] = useState("all");
  const [div, setDiv] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [view, setView] = useState<"Pipeline" | "Customers" | "Reports" | "Archive">("Pipeline");

  async function load() {
    const response = await fetch("/api/admin/orders");
    const data = await response.json();
    if (!response.ok) {
      toast.error(data.error || "Could not load the pipeline.");
      return;
    }
    setOrders(data.orders);
    setCustomers(data.customers);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const visible = view === "Archive" ? orders.filter((order) => order.archived) : orders.filter((order) => !order.archived);
  const list = useMemo(() => visible.filter((order) =>
    (stage === "all" || order.statusLabel === stage) &&
    (div === "all" || order.productSlug === div) &&
    (from === "" || order.date >= from) &&
    (to === "" || order.date <= to) &&
    (q === "" || `${order.ref} ${order.customer}`.toLowerCase().includes(q.toLowerCase()))
  ), [visible, q, stage, div, from, to]);
  const paid = visible.filter((order) => order.status !== "quote");
  const revenue = paid.reduce((sum, order) => sum + order.total, 0);
  const byDiv = divisions.map((division) => ({ d: division, n: paid.filter((order) => order.productSlug === division.slug).reduce((sum, order) => sum + order.total, 0) }));
  const max = Math.max(...byDiv.map((item) => item.n), 1);

  async function act(ref: string, action: "advance" | "archive") {
    const response = await fetch(`/api/admin/orders/${ref}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await response.json();
    if (!response.ok) {
      toast.error(data.error || "Could not update the job.");
      return;
    }
    toast.success(action === "archive" ? `${ref} archived` : `${ref} moved to ${data.order.statusLabel}`);
    await load();
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[240px_1fr]">
      <aside className="hidden flex-col bg-sidebar p-5 text-sidebar-foreground lg:flex">
        <Logo inverted />
        <nav className="mt-10 space-y-1 text-sm">
          {([
            { i: Factory, l: "Pipeline" },
            { i: Users, l: "Customers" },
            { i: BarChart3, l: "Reports" },
            { i: Archive, l: "Archive" },
          ] as const).map(({ i: Icon, l }) => (
            <button key={l} type="button" onClick={() => setView(l)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 ${view === l ? "bg-sidebar-accent text-sidebar-primary" : "opacity-70 hover:bg-sidebar-accent hover:opacity-100"}`}><Icon className="size-4" />{l}</button>
          ))}
        </nav>
        <Link href="/" className="mt-auto text-xs opacity-60 hover:opacity-100">← Back to storefront</Link>
      </aside>

      <main className="min-w-0 p-4 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="eyebrow">§ Production console</p><h1 className="mt-2 text-3xl font-bold">{view === "Pipeline" ? <>Quote to <span className="font-serif font-normal italic tracking-normal text-sage">done.</span></> : view}</h1></div>
          <Link href="/" className="text-sm text-muted-foreground lg:hidden">← Storefront</Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[["Orders", String(visible.length)], ["Paid revenue", formatINR(revenue)], ["In production", String(visible.filter((order) => order.status === "production").length)], ["Ready to print", String(visible.filter((order) => order.approved && order.status !== "completed").length)]].map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-border bg-card p-5"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 font-display text-2xl font-bold tabular-nums">{value}</p></div>
          ))}
        </div>

        {view === "Customers" && (
          <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-left font-mono text-[0.65rem] uppercase tracking-widest text-muted-foreground"><tr><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Company</th><th className="p-3 text-right">Orders</th></tr></thead>
              <tbody className="divide-y divide-border">
                {customers.map((customer) => <tr key={customer.id}><td className="p-3">{customer.name}</td><td className="p-3">{customer.email}</td><td className="p-3">{customer.company || "—"}</td><td className="p-3 text-right font-mono">{customer.orders}</td></tr>)}
                {customers.length === 0 && <tr><td colSpan={4} className="p-10 text-center text-muted-foreground">No customers yet.</td></tr>}
              </tbody>
            </table>
          </section>
        )}

        {view !== "Customers" && (
          <>
            <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
              {["Quote", "Order", "Artwork", "Proof", "Production", "Completed"].map((label) => {
                const count = visible.filter((order) => order.statusLabel === label).length;
                return (
                  <button key={label} type="button" onClick={() => setStage(stage === label ? "all" : label)} className={`min-w-32 flex-1 rounded-xl border p-3 text-left transition-colors ${stage === label ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/50"}`}>
                    <p className="font-mono text-[0.65rem] uppercase tracking-widest opacity-70">{label}</p><p className="mt-1 font-display text-2xl font-bold">{count}</p>
                  </button>
                );
              })}
            </div>
            <div className="mt-6 grid gap-6 2xl:grid-cols-[1fr_320px]">
              <section className="overflow-hidden rounded-2xl border border-border bg-card">
                <div className="flex flex-wrap gap-3 border-b border-border p-4">
                  <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-input bg-background px-3"><Search className="size-4 text-muted-foreground" /><input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search job or customer" className="w-full bg-transparent py-2 text-sm outline-hidden" /></label>
                  <select value={div} onChange={(event) => setDiv(event.target.value)} className="rounded-lg border border-input bg-background px-3 py-2 text-sm" aria-label="Product type">
                    <option value="all">All products</option>{divisions.map((division) => <option key={division.slug} value={division.slug}>{division.name}</option>)}
                  </select>
                  <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} aria-label="From date" className="rounded-lg border border-input bg-background px-3 py-2 text-sm" />
                  <input type="date" value={to} onChange={(event) => setTo(event.target.value)} aria-label="To date" className="rounded-lg border border-input bg-background px-3 py-2 text-sm" />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-sm">
                    <thead className="bg-muted/60 text-left font-mono text-[0.65rem] uppercase tracking-widest text-muted-foreground">
                      <tr><th className="p-3">Job</th><th className="p-3">Customer</th><th className="p-3">Product</th><th className="p-3">Stage</th><th className="p-3">Files</th><th className="p-3 text-right">Total</th><th className="p-3" /></tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {list.map((order) => (
                        <tr key={order.ref} className="transition-colors hover:bg-muted/40">
                          <td className="p-3 font-mono font-medium">{order.ref}<div className="text-xs font-normal text-muted-foreground">{order.date}</div></td>
                          <td className="p-3">{order.customer}</td>
                          <td className="p-3">{getDivision(order.productSlug)?.short}{order.csvRows > 0 && <div className="font-mono text-xs text-muted-foreground">CSV · {order.csvRows} rows</div>}</td>
                          <td className="p-3"><span className="rounded-full bg-secondary px-2.5 py-1 font-mono text-[0.65rem] uppercase">{order.statusLabel}</span><div className="mt-1 text-xs text-muted-foreground">proof v{order.proofVersion}</div></td>
                          <td className="p-3">
                            {order.approved && order.outputFileId ? (
                              <a href={`/api/files/${order.outputFileId}`} className="flex items-center gap-1.5 text-primary hover:underline"><Unlock className="size-3.5" /><Download className="size-3.5" /> Print files</a>
                            ) : <span className="flex items-center gap-1.5 text-muted-foreground"><Lock className="size-3.5" /> Awaiting proof</span>}
                          </td>
                          <td className="p-3 text-right font-mono">{formatINR(order.total)}</td>
                          <td className="p-3 text-right space-x-2">
                            {order.status !== "completed" && <Button size="sm" variant="outline" onClick={() => act(order.ref, "advance")}>Advance <ChevronRight className="size-3.5" /></Button>}
                            {!order.archived && <Button size="sm" variant="ghost" onClick={() => act(order.ref, "archive")}>Archive</Button>}
                          </td>
                        </tr>
                      ))}
                      {list.length === 0 && <tr><td colSpan={7} className="p-10 text-center text-muted-foreground">No jobs match these filters.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </section>
              <section className="rounded-2xl border border-border bg-card p-5">
                <h2 className="font-semibold">Revenue by product family</h2>
                <div className="mt-5 space-y-4">
                  {byDiv.map(({ d, n }) => (
                    <div key={d.slug}>
                      <div className="flex justify-between text-sm"><span>{d.short}</span><span className="font-mono text-muted-foreground">{formatINR(n)}</span></div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(n / max) * 100}%` }} /></div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
