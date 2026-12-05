import { Suspense } from "react";
import { Designer } from "@/components/site/Designer";

export const metadata = {
  title: "Online designer — Digital Heroes",
  description: "Design artwork inside the printable area with a live proof preview.",
};

export default function DesignerPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; w?: string; h?: string; material?: string; qty?: string }>;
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
  searchParams: Promise<{ product?: string; w?: string; h?: string; material?: string; qty?: string }>;
}) {
  const query = await searchParams;
  return <Designer product={query.product} w={query.w} h={query.h} material={query.material} qty={query.qty} />;
}
