import { Suspense } from "react";
import { LoginForm } from "@/components/site/LoginForm";

export const metadata = {
  title: "Sign in — Digital Heroes",
  description: "Create an account to save designs, approve proofs and reorder.",
};

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-20 text-center text-muted-foreground">Loading…</div>}>
      <LoginGate searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginGate({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const query = await searchParams;
  return <LoginForm nextPath={query.next} googleError={query.error} />;
}
