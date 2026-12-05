"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { checkEmail, checkName, checkNewPassword } from "@/lib/account-rules";
import { PageShell } from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function safeNext(value?: string) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/dashboard";
  return value;
}

export function LoginForm({ nextPath, googleError }: { nextPath?: string; googleError?: string }) {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [google, setGoogle] = useState(false);
  const [error, setError] = useState(googleError ? "Google sign-in did not finish. Use email, or check the Supabase Google provider." : "");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const next = safeNext(nextPath);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetch("/api/auth/session").then((response) => response.json()).then((data) => {
        if (!data.user) return;
        const destination = data.user.role === "admin" && next === "/dashboard" ? "/admin" : next;
        router.replace(destination);
      });
      void fetch("/api/auth/providers").then((response) => response.json()).then((data) => setGoogle(Boolean(data.google))).catch(() => setGoogle(false));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [next, router]);

  return (
    <PageShell>
      <div className="mx-auto grid max-w-5xl gap-0 overflow-hidden px-4 py-16 sm:px-6 md:grid-cols-2">
        <div className="hidden rounded-l-3xl bg-primary p-10 text-primary-foreground md:block">
          <p className="font-mono text-xs tracking-[0.22em] opacity-70">§ ACCOUNT</p>
          <h1 className="mt-4 text-4xl font-bold">Every design, <span className="font-serif font-normal italic tracking-normal text-accent">remembered.</span></h1>
          <p className="mt-4 opacity-80">Saved artwork, versioned proofs, invoices and one-click reorder — all in one place.</p>
        </div>
        <form
          className="rounded-3xl border border-border bg-card p-8 md:rounded-l-none md:p-10"
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            setError("");
            const form = new FormData(event.currentTarget);
            const email = String(form.get("email") ?? "");
            const password = String(form.get("password") ?? "");
            const fullName = String(form.get("name") ?? "");
            const problem = checkEmail(email) || (mode === "up" ? checkName(fullName) || checkNewPassword(password) : null);
            if (problem) {
              setBusy(false);
              setError(problem);
              return;
            }
            const response = await fetch(mode === "in" ? "/api/auth/login" : "/api/auth/signup", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                email,
                password,
                fullName,
              }),
            });
            const data = await response.json();
            setBusy(false);
            if (!response.ok) {
              setError(data.error || "Sign in failed.");
              return;
            }
            const destination = data.user?.role === "admin" && next === "/dashboard" ? "/admin" : next;
            router.push(destination);
            router.refresh();
          }}
        >
          <div className="flex rounded-lg bg-muted p-1">
            {(["in", "up"] as const).map((item) => (
              <button type="button" key={item} onClick={() => setMode(item)} className={`flex-1 rounded-md py-2 text-sm font-medium ${mode === item ? "bg-card shadow-soft" : "text-muted-foreground"}`}>{item === "in" ? "Sign in" : "Create account"}</button>
            ))}
          </div>
          <div className="mt-6 space-y-4">
            {mode === "up" && <div><Label htmlFor="name">Full name</Label><Input id="name" name="name" className="mt-1.5" required minLength={2} maxLength={80} autoComplete="name" /></div>}
            <div><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" className="mt-1.5" required maxLength={254} autoComplete="email" placeholder="name@company.com" />{mode === "up" && <p className="mt-1 text-xs text-muted-foreground">Lowercase only.</p>}</div>
            <div><Label htmlFor="pw">Password</Label><Input id="pw" name="password" type="password" className="mt-1.5" required minLength={mode === "up" ? 8 : 1} maxLength={72} autoComplete={mode === "up" ? "new-password" : "current-password"} />{mode === "up" && <p className="mt-1 text-xs text-muted-foreground">8 or more characters, with an uppercase letter, a lowercase letter, a number, and a symbol.</p>}</div>
          </div>
          {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={busy} className="mt-6 w-full bg-accent text-accent-foreground shadow-accent hover:bg-accent/90" size="lg">{busy ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}</Button>
          {google && (
            <Button type="button" variant="outline" className="mt-3 w-full" onClick={() => { window.location.href = `/api/auth/google?next=${encodeURIComponent(next)}`; }}>
              <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
                <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.51 5.51 0 0 1-2.39 3.62v3h3.86c2.26-2.08 3.58-5.15 3.58-8.65z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.86-3c-1.07.72-2.45 1.16-4.09 1.16-3.14 0-5.8-2.12-6.75-4.97H1.27v3.09A12 12 0 0 0 12 24z" />
                <path fill="#FBBC05" d="M5.25 14.28A7.21 7.21 0 0 1 4.87 12c0-.79.14-1.56.38-2.28V6.63H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.37l3.98-3.09z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.27 6.63l3.98 3.09C6.2 6.87 8.86 4.75 12 4.75z" />
              </svg>
              Continue with Google
            </Button>
          )}
          <p className="mt-4 text-center text-xs text-muted-foreground">Staff? <Link href="/admin" className="text-primary underline">Open production console</Link></p>
        </form>
      </div>
    </PageShell>
  );
}
