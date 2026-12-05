import { update, type Notice } from "./store";

export async function notify(input: { userId: string; email: string; orderRef: string; template: string; subject: string; text: string }) {
  const notice: Notice = {
    id: crypto.randomUUID(),
    userId: input.userId,
    orderRef: input.orderRef,
    template: input.template,
    createdAt: new Date().toISOString(),
  };
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (key && from) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: input.email, subject: input.subject, text: input.text }),
    });
    if (response.ok) notice.sentAt = new Date().toISOString();
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && serviceKey) {
    const { createClient } = await import("@supabase/supabase-js");
    const client = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const order = await client.from("orders").select("id").eq("public_ref", input.orderRef).maybeSingle();
    await client.from("notifications").insert({
      user_id: input.userId,
      order_id: order.data?.id ?? null,
      template: input.template,
      payload: { subject: input.subject, text: input.text, email: input.email },
      sent_at: notice.sentAt ?? null,
    });
    return;
  }
  await update((db) => {
    db.notices.push(notice);
  });
}
