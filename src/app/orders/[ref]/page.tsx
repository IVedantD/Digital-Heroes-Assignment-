import { Suspense } from "react";
import { OrderDesk } from "@/components/site/OrderDesk";

export const metadata = {
  title: "Order — Digital Heroes",
  robots: { index: false },
};

export default function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ ref: string }>;
  searchParams: Promise<{ paid?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-20 text-center text-muted-foreground">Loading the order…</div>}>
      <OrderGate params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function OrderGate({
  params,
  searchParams,
}: {
  params: Promise<{ ref: string }>;
  searchParams: Promise<{ paid?: string }>;
}) {
  const [{ ref }, query] = await Promise.all([params, searchParams]);
  return <OrderDesk refCode={ref} justPaid={query.paid === "1"} />;
}
