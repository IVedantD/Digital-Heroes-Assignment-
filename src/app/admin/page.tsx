import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminConsole } from "@/components/site/AdminConsole";
import { readSession } from "@/server/session";

export const metadata = {
  title: "Production console — Digital Heroes",
  description: "Run every job from quote to completed.",
  robots: { index: false },
};

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="p-20 text-center text-muted-foreground">Loading the console…</div>}>
      <AdminGate />
    </Suspense>
  );
}

async function AdminGate() {
  const session = await readSession();
  if (!session) redirect("/login?next=/admin");
  if (session.role !== "admin") redirect("/dashboard");
  return <AdminConsole />;
}
