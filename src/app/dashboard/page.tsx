import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Dashboard } from "@/components/site/Dashboard";
import { readSession } from "@/server/session";

export const metadata = {
  title: "My account — Digital Heroes",
  description: "Proofs, orders, saved designs and invoices.",
  robots: { index: false },
};

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-20 text-center text-muted-foreground">Loading your account…</div>}>
      <DashboardGate />
    </Suspense>
  );
}

async function DashboardGate() {
  const session = await readSession();
  if (!session) redirect("/login?next=/dashboard");
  return <Dashboard />;
}
