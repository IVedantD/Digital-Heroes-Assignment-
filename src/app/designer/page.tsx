import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Designer } from "@/components/site/Designer";
import { readSession } from "@/server/session";

export const metadata = {
  title: "Online designer — Digital Heroes",
  description: "Design artwork inside the printable area with a live proof preview.",
};

export default function DesignerPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; w?: string; h?: string; material?: string; qty?: string; design?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-20 text-center text-muted-foreground">Loading the designer…</div>}>
      <DesignerGate searchParams={searchParams} />
    </Suspense>
  );
}

async function DesignerGate({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; w?: string; h?: string; material?: string; qty?: string; design?: string }>;
}) {
  const query = await searchParams;
  const session = await readSession();
  if (!session) {
    const params = new URLSearchParams();
    if (query.product) params.set("product", query.product);
    if (query.w) params.set("w", query.w);
    if (query.h) params.set("h", query.h);
    if (query.material) params.set("material", query.material);
    if (query.qty) params.set("qty", query.qty);
    if (query.design) params.set("design", query.design);
    const next = params.size ? `/designer?${params.toString()}` : "/designer";
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }
  return <Designer product={query.product} w={query.w} h={query.h} material={query.material} qty={query.qty} design={query.design} />;
}
