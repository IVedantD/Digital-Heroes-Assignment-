"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Download, FileCheck2, Package, RefreshCw, Sparkles, UserRound } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/site/PageShell";
import { DivisionArt } from "@/components/site/DivisionArt";
import { Button } from "@/components/ui/button";
import { formatINR, getDivision, PIPELINE } from "@/lib/catalog";
import { proofLabel, STATUS_LABEL, type AccountView, type OrderStatus } from "@/lib/order-view";

function StagePill({ stage }: { stage: string }) {
  const done = stage === "Completed";
  return <span className={`rounded-full px-2.5 py-1 font-mono text-[0.65rem] uppercase tracking-wider ${done ? "bg-sage/25 text-primary" : stage === "Proof" ? "bg-accent/15 text-accent" : "bg-secondary text-secondary-foreground"}`}>{stage}</span>;
}

export function Dashboard() {
  const router = useRouter();
  const [account, setAccount] = useState<AccountView | null>(null);
  const [profile, setProfile] = useState({ fullName: "", companyName: "", phone: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetch("/api/account").then(async (response) => {
        if (response.status === 401) {
          router.push("/login?next=/dashboard");
          return;
        }
        const data = await response.json();
        setAccount(data);
        setProfile({ fullName: data.user.fullName, companyName: data.user.companyName, phone: data.user.phone ?? "" });
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [router]);

  async function reorder(ref: string) {
    const response = await fetch(`/api/orders/${ref}/reorder`, { method: "POST" });
    const data = await response.json();
    if (!response.ok) {
      toast.error(data.error || "Could not reorder.");
      return;
    }
    router.push(`/orders/${data.ref}`);
  }

  if (!account) {
    return <PageShell><div className="p-20 text-center text-muted-foreground">Loading your account…</div></PageShell>;
  }

  const proofs = account.orders.filter((order) => order.status === "proof" && !order.approved);
  const inProduction = account.orders.filter((order) => order.status === "production").length;

  return (
    <PageShell>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="eyebrow">§ My account</p>
            <h1 className="mt-2 text-4xl font-bold">Hello, <span className="font-serif font-normal italic tracking-normal text-sage">{account.user.fullName.split(" ")[0]}.</span></h1>
          </div>
          <Button asChild className="bg-accent text-accent-foreground shadow-accent hover:bg-accent/90"><Link href="/products"><Sparkles className="size-4" /> New order</Link></Button>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { i: UserRound, l: "Profile", v: account.user.role === "admin" ? "Staff" : "Customer", s: account.user.companyName || account.user.email },
            { i: FileCheck2, l: "Proofs waiting", v: String(account.proofsWaiting), s: "Needs your approval" },
            { i: Package, l: "Orders", v: String(account.orders.length), s: `${inProduction} in production` },
            { i: RefreshCw, l: "Saved designs", v: String(account.designs.length), s: "Ready to reorder" },
          ].map(({ i: Icon, l, v, s }) => (
            <div key={l} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">{l}</span><Icon className="size-4 text-primary" /></div>
              <p className="mt-3 font-display text-3xl font-bold">{v}</p>
              <p className="mt-1 text-xs text-muted-foreground">{s}</p>
            </div>
          ))}
        </div>

        <form className="mt-6 grid gap-3 rounded-2xl border border-border bg-card p-5 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end" onSubmit={async (event) => {
          event.preventDefault();
          setSaving(true);
          const response = await fetch("/api/account", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile) });
          const data = await response.json();
          setSaving(false);
          if (!response.ok) { toast.error(data.error || "Could not update your profile."); return; }
          setAccount(data);
          toast.success("Profile saved.");
        }}>
          <label className="text-sm">Name<input value={profile.fullName} onChange={(event) => setProfile({ ...profile, fullName: event.target.value })} className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2" required /></label>
          <label className="text-sm">Company<input value={profile.companyName} onChange={(event) => setProfile({ ...profile, companyName: event.target.value })} className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2" /></label>
          <label className="text-sm">Phone<input value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2" /></label>
          <Button disabled={saving} className="bg-accent text-accent-foreground shadow-accent hover:bg-accent/90">{saving ? "Saving…" : "Save profile"}</Button>
        </form>

        {proofs.map((proof) => (
          <div key={proof.ref} className="mt-6 grid items-center gap-4 rounded-2xl border-2 border-accent/40 bg-accent/5 p-5 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="min-w-0">
              <p className="font-mono text-xs text-accent">ACTIVE PROOF · {proof.ref} · v{proof.proofVersion}</p>
              <p className="mt-1 font-medium">{proof.productName} × {proof.qty.toLocaleString("en-IN")}</p>
            </div>
            <Button asChild variant="outline"><Link href={`/orders/${proof.ref}`}>Review proof</Link></Button>
          </div>
        ))}

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <section>
            <h2 className="text-2xl font-semibold">Order history</h2>
            <div className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
              {account.orders.length === 0 && <p className="p-8 text-sm text-muted-foreground">No orders yet. Configure a product and continue to checkout.</p>}
              {account.orders.map((order) => {
                const idx = PIPELINE.indexOf(STATUS_LABEL[order.status as OrderStatus] as (typeof PIPELINE)[number]);
                return (
                  <div key={order.ref} className="grid gap-3 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2"><Link href={`/orders/${order.ref}`} className="font-mono text-sm font-medium hover:underline">{order.ref}</Link><StagePill stage={order.statusLabel} />{order.proofVersion > 0 && <span className="font-mono text-[0.65rem] uppercase tracking-wider text-muted-foreground">Proof v{order.proofVersion} · {proofLabel(order.proofStatus)}</span>}</div>
                      <p className="mt-1 truncate text-sm text-muted-foreground">{order.productName} · {order.qty.toLocaleString("en-IN")} units · {order.date}</p>
                      <div className="mt-3 flex gap-1">{PIPELINE.map((stage, index) => <span key={stage} title={stage} className={`h-1.5 flex-1 rounded-full ${index <= idx ? "bg-sage" : "bg-muted"}`} />)}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="mr-2 font-mono text-sm font-semibold">{formatINR(order.total)}</span>
                      {order.invoiceFileId && <Button asChild size="sm" variant="ghost"><a href={`/api/files/${order.invoiceFileId}`} aria-label={`Invoice ${order.ref}`}><Download className="size-4" /></a></Button>}
                      <Button size="sm" variant="outline" onClick={() => reorder(order.ref)}><RefreshCw className="size-3.5" /> Reorder</Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
          <section>
            <h2 className="text-2xl font-semibold">Saved designs</h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {account.designs.length === 0 && <p className="col-span-2 text-sm text-muted-foreground">Save a design from the designer. It stays here without an order.</p>}
              {account.designs.map((design) => {
                const division = getDivision(design.productSlug);
                if (!division) return null;
                return (
                  <div key={design.id} className="group overflow-hidden rounded-xl border border-border bg-card">
                    <DivisionArt d={division} className="aspect-square scale-90" />
                    <div className="flex items-center justify-between p-3">
                      <span className="truncate text-sm font-medium">{design.name}</span>
                      <Link href={`/designer?design=${design.id}`} className="text-xs font-medium text-accent hover:underline">Open</Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </PageShell>
  );
}
