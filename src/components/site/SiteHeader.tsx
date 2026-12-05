"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";

const nav = [
  { href: "/products", label: "Products" },
  { href: "/designer", label: "Designer" },
  { href: "/gallery", label: "Gallery" },
  { href: "/dashboard", label: "My account" },
  { href: "/admin", label: "Production" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [me, setMe] = useState<{ fullName: string; role: string } | null>(null);
  const path = usePathname();
  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  const links = nav.filter((item) => item.href !== "/admin" || me?.role === "admin");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetch("/api/auth/session").then((response) => response.json()).then((data) => setMe(data.user ?? null));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex">
          {links.map((n) => {
            const href = !me && (n.href === "/designer" || n.href === "/dashboard" || n.href === "/admin") ? `/login?next=${encodeURIComponent(n.href)}` : n.href;
            return (
            <Link
              key={n.href}
              href={href}
              className={`rounded-md px-3 py-2 text-sm font-medium transition-colors hover:text-foreground ${active(n.href) ? "bg-secondary text-foreground" : "text-muted-foreground"}`}
            >
              {n.label}
            </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-2">
          {me ? (
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex" onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); setMe(null); window.location.href = "/"; }}>Sign out</Button>
          ) : (
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><Link href="/login">Sign in</Link></Button>
          )}
          <Button asChild size="sm" className="bg-accent text-accent-foreground shadow-accent hover:bg-accent/90">
            <Link href={me ? "/products" : "/login?next=/products"}><ShoppingBag className="size-4" /> Start an order</Link>
          </Button>
          <button className="rounded-md p-2 md:hidden" aria-label="Open menu" onClick={() => setOpen(!open)}><Menu className="size-5" /></button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-border px-4 py-3 md:hidden">
          {links.map((n) => {
            const href = !me && (n.href === "/designer" || n.href === "/dashboard" || n.href === "/admin") ? `/login?next=${encodeURIComponent(n.href)}` : n.href;
            return <Link key={n.href} href={href} onClick={() => setOpen(false)} className="block rounded-md px-3 py-2.5 font-medium">{n.label}</Link>;
          })}
          {me ? (
            <button type="button" className="block w-full rounded-md px-3 py-2.5 text-left font-medium" onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); window.location.href = "/"; }}>Sign out</button>
          ) : (
            <Link href="/login" onClick={() => setOpen(false)} className="block rounded-md px-3 py-2.5 font-medium">Sign in</Link>
          )}
        </nav>
      )}
    </header>
  );
}
