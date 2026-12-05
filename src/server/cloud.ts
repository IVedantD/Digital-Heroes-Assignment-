import { createClient } from "@supabase/supabase-js";
import { readFileSync, unlinkSync } from "fs";
import path from "path";
import { divisions, getDivision } from "@/lib/catalog";
import { STATUS_LABEL, type AccountView, type OrderStatus, type OrderView } from "@/lib/order-view";
import { quote } from "@/lib/pricing";
import { notify } from "./email";
import { HttpError } from "./http";
import { parseCsv, writeInvoice, writeProductionFiles } from "./print";
import { filesDir, type DesignElement, type Order, type StoredFile, type User } from "./store";
import { supabaseAdmin } from "./supabase";

const PIPE: OrderStatus[] = ["quote", "ordered", "artwork", "proof", "production", "completed"];

type Doc = { elements?: DesignElement[]; uploadName?: string; csvText?: string; w?: number; h?: number; materialId?: string; name?: string };
type Row = Record<string, any>;

export function enabled() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function db() {
  const client = supabaseAdmin();
  if (!client) throw new HttpError(500, "Supabase is not configured.");
  return client;
}

function fail(error: { message: string } | null, status = 500) {
  if (error) throw new HttpError(status, error.message);
}

function requiredId(data: { id: string } | null) {
  if (!data?.id) throw new HttpError(500, "Supabase did not return the new row.");
  return data.id;
}

function minor(value: number) {
  return Math.round(value * 100);
}

function adminEmail() {
  return (process.env.ADMIN_EMAIL || "admin@digitalheroes.test").toLowerCase();
}

function isAdminEmail(email: string) {
  return email.toLowerCase() === adminEmail();
}

let ready: Promise<void> | null = null;

function ensureReady() {
  if (!ready) {
    ready = prepare().catch((error) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

async function prepare() {
  const products = await db().from("products").select("id", { count: "exact", head: true });
  fail(products.error);
  if ((products.count ?? 0) === 0) await seedCatalog();
  const profiles = await db().from("profiles").select("id", { count: "exact", head: true });
  fail(profiles.error);
  if ((profiles.count ?? 0) < 2) await seedUsers();
}

async function seedCatalog() {
  for (const [index, division] of divisions.entries()) {
    const existing = await db().from("divisions").select("id").eq("slug", division.slug).maybeSingle();
    fail(existing.error);
    let divisionId = existing.data?.id as string | undefined;
    if (!divisionId) {
      const inserted = await db()
        .from("divisions")
        .insert({ slug: division.slug, name: division.name, summary: division.tagline, sort_order: index })
        .select("id")
        .single();
      fail(inserted.error);
      divisionId = requiredId(inserted.data as { id: string } | null);
    }
    const product = await db().from("products").select("id").eq("slug", division.slug).maybeSingle();
    fail(product.error);
    if (!product.data) {
      const inserted = await db().from("products").insert({
        division_id: divisionId,
        slug: division.slug,
        name: division.name,
        summary: division.tagline,
        supports_variable_data: division.slug === "race-numbers",
        definition: division,
      });
      fail(inserted.error);
    }
  }
}

async function findAuthByEmail(email: string) {
  const listed = await db().auth.admin.listUsers({ page: 1, perPage: 200 });
  if (listed.error) throw new HttpError(500, listed.error.message);
  return listed.data.users.find((user) => user.email?.toLowerCase() === email.toLowerCase()) ?? null;
}

async function seedUsers() {
  const seeds = [
    { email: "customer@digitalheroes.test", password: "customer-test", fullName: "Aarav", company: "Trailblaze Events" },
    { email: "admin@digitalheroes.test", password: "admin-test", fullName: "Production desk", company: "Digital Heroes" },
  ];
  for (const seed of seeds) {
    let user = await findAuthByEmail(seed.email);
    if (!user) {
      const created = await db().auth.admin.createUser({
        email: seed.email,
        password: seed.password,
        email_confirm: true,
        user_metadata: { full_name: seed.fullName },
      });
      if (created.error || !created.data.user) {
        user = await findAuthByEmail(seed.email);
        if (!user) throw new HttpError(500, created.error?.message || "Could not create the test account.");
      } else {
        user = created.data.user;
      }
    }
    const profile = await db()
      .from("profiles")
      .update({ full_name: seed.fullName, company_name: seed.company })
      .eq("id", user.id);
    fail(profile.error);
    if (isAdminEmail(seed.email)) {
      await db().from("profiles").update({ role: "admin" }).eq("id", user.id);
    }
  }
}

async function userFromId(id: string): Promise<User | null> {
  const profile = await db().from("profiles").select("full_name, company_name, phone, role, created_at").eq("id", id).maybeSingle();
  fail(profile.error);
  if (!profile.data) return null;
  const auth = await db().auth.admin.getUserById(id);
  const email = auth.data.user?.email ?? "";
  const row = profile.data as Row;
  return {
    id,
    email,
    passwordHash: "supabase",
    fullName: row.full_name || email,
    companyName: row.company_name ?? "",
    phone: row.phone ?? "",
    role: isAdminEmail(email) || row.role === "admin" ? "admin" : "customer",
    createdAt: row.created_at,
  };
}

export async function cloudLogin(email: string, password: string) {
  await ensureReady();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const client = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const signed = await client.auth.signInWithPassword({ email, password });
  if (signed.error || !signed.data.user) throw new HttpError(401, "Email or password is wrong.");
  const user = await userFromId(signed.data.user.id);
  if (!user) throw new HttpError(401, "Email or password is wrong.");
  return user;
}

export async function cloudRegister(input: { email: string; password: string; fullName: string }) {
  await ensureReady();
  const email = input.email.toLowerCase();
  const created = await db().auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: input.fullName.trim() },
  });
  if (created.error || !created.data.user) {
    const message = created.error?.message ?? "Could not create the account.";
    throw new HttpError(/already|exists/i.test(message) ? 409 : 400, /already|exists/i.test(message) ? "An account with that email already exists." : message);
  }
  const profile = await db().from("profiles").update({ full_name: input.fullName.trim() }).eq("id", created.data.user.id);
  fail(profile.error);
  if (isAdminEmail(email)) await db().from("profiles").update({ role: "admin" }).eq("id", created.data.user.id);
  const user = await userFromId(created.data.user.id);
  if (!user) throw new HttpError(500, "The account was created without a profile.");
  return user;
}

export async function cloudUser(id: string) {
  if (!enabled()) return null;
  await ensureReady();
  return userFromId(id);
}

export async function cloudUpsert(email: string, fullName: string, authUserId?: string) {
  await ensureReady();
  let id = authUserId;
  if (!id) {
    const found = await findAuthByEmail(email);
    if (!found) throw new HttpError(401, "Google account was not created.");
    id = found.id;
  }
  const profile = await db().from("profiles").update({ full_name: fullName || email }).eq("id", id);
  fail(profile.error);
  const user = await userFromId(id);
  if (!user) throw new HttpError(500, "Google account has no profile.");
  return user;
}

async function nextRef() {
  const listed = await db().from("orders").select("public_ref").order("created_at", { ascending: false }).limit(100);
  fail(listed.error);
  let max = 24099;
  for (const row of (listed.data ?? []) as Row[]) {
    const n = Number(String(row.public_ref).replace(/\D/g, ""));
    if (n > max) max = n;
  }
  return `DH-${max + 1}`;
}

async function recordEvent(orderId: string, from: OrderStatus | null, to: OrderStatus, actorId: string | null, note?: string) {
  const inserted = await db().from("order_events").insert({
    order_id: orderId,
    from_status: from,
    to_status: to,
    actor_id: actorId,
    note: note || null,
  });
  fail(inserted.error);
}

function customerLabel(profile: Row | null) {
  return profile?.company_name || profile?.full_name || "Customer";
}

function toView(order: Row, profile: Row | null, product: Row | null, proofs: Row[], files: Row[], invoice: Row | null, doc: Doc | null, artwork = true): OrderView {
  const sorted = [...proofs].sort((a, b) => a.version - b.version);
  const proof = sorted[sorted.length - 1];
  const output = [...files].reverse().find((file) => file.unlocked && file.kind !== "invoice");
  const csvRows = doc?.csvText ? parseCsv(doc.csvText).length : files.some((file) => file.kind === "csv_merge") ? files.filter((file) => file.kind === "csv_merge").length : 0;
  const status = order.status as OrderStatus;
  return {
    ref: order.public_ref,
    productSlug: product?.slug ?? "",
    productName: product?.name ?? product?.slug ?? "Print",
    qty: Number(order.configuration?.qty ?? 0),
    total: Number(order.total_pence) / 100,
    status,
    statusLabel: STATUS_LABEL[status],
    date: String(order.created_at).slice(0, 10),
    proofVersion: proof?.version ?? 0,
    proofStatus: proof?.status ?? "none",
    approved: sorted.some((item) => item.status === "approved"),
    customer: customerLabel(profile),
    csvRows,
    outputFileId: output?.id ?? null,
    invoiceFileId: invoice?.id ?? null,
    archived: Boolean(order.archived_at),
    proofs: sorted.map((item) => ({
      version: Number(item.version),
      status: item.status,
      note: item.note ?? "",
    })),
    preview: artwork ? (doc?.elements ?? []).map((element) => ({
      id: element.id,
      text: element.text,
      x: element.x,
      y: element.y,
      size: element.size,
      color: element.color,
      bold: element.bold,
      font: element.font,
      align: element.align,
      width: element.width,
    })) : undefined,
    plate: { w: Number(order.configuration?.w ?? 0), h: Number(order.configuration?.h ?? 0) },
    approvedAt: approvedProof(sorted),
  };
}

function approvedProof(proofs: Row[]) {
  const approved = [...proofs].reverse().find((item) => item.status === "approved" && item.approved_at);
  return approved?.approved_at ? String(approved.approved_at).slice(0, 16).replace("T", " ") : undefined;
}

async function bundle(ref: string) {
  const order = await db().from("orders").select("*").eq("public_ref", ref).maybeSingle();
  fail(order.error);
  if (!order.data) throw new HttpError(404, "Order not found.");
  return bundleFrom(order.data as Row);
}

async function bundleFrom(order: Row) {
  const [product, design, proofs, files, invoice, profile] = await Promise.all([
    db().from("products").select("id, slug, name").eq("id", order.product_id).maybeSingle(),
    order.design_id
      ? db().from("designs").select("id, name, document").eq("id", order.design_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    db().from("proofs").select("*").eq("order_id", order.id).order("version"),
    db().from("print_files").select("*").eq("order_id", order.id),
    db().from("invoices").select("id, pdf_path, xero_payload").eq("order_id", order.id).maybeSingle(),
    db().from("profiles").select("full_name, company_name, role").eq("id", order.customer_id).maybeSingle(),
  ]);
  fail(product.error);
  fail(design.error);
  fail(proofs.error);
  fail(files.error);
  fail(invoice.error);
  fail(profile.error);
  return {
    order,
    product: (product.data as Row | null) ?? null,
    design: (design.data as Row | null) ?? null,
    proofs: (proofs.data ?? []) as Row[],
    files: (files.data ?? []) as Row[],
    invoice: (invoice.data as Row | null) ?? null,
    profile: (profile.data as Row | null) ?? null,
  };
}

function viewOf(packed: Awaited<ReturnType<typeof bundleFrom>>) {
  const doc = (packed.design?.document ?? null) as Doc | null;
  return toView(packed.order, packed.profile, packed.product, packed.proofs, packed.files, packed.invoice, doc);
}

function asOrder(packed: Awaited<ReturnType<typeof bundleFrom>>): Order {
  const proofs = [...packed.proofs].sort((a, b) => a.version - b.version);
  const files: StoredFile[] = packed.files.map((file) => ({
    id: file.id,
    orderId: packed.order.id,
    kind: file.kind,
    filename: file.filename,
    relativePath: file.storage_path,
    unlocked: Boolean(file.unlocked),
    bucket: "print-files",
  }));
  if (packed.invoice?.pdf_path) {
    files.push({
      id: packed.invoice.id,
      orderId: packed.order.id,
      kind: "invoice",
      filename: `${packed.order.public_ref}_invoice.pdf`,
      relativePath: packed.invoice.pdf_path,
      unlocked: true,
      bucket: "invoices",
    });
  }
  return {
    id: packed.order.id,
    publicRef: packed.order.public_ref,
    customerId: packed.order.customer_id,
    productSlug: packed.product?.slug ?? "",
    designId: packed.design?.id ?? "",
    status: packed.order.status,
    archivedAt: packed.order.archived_at ?? undefined,
    currency: "INR",
    taxRate: Number(packed.order.tax_rate),
    goodsMinor: packed.order.goods_pence,
    discountMinor: packed.order.discount_pence,
    setupMinor: packed.order.setup_pence,
    taxMinor: packed.order.tax_pence,
    totalMinor: packed.order.total_pence,
    configuration: packed.order.configuration,
    proofs: proofs.map((proof) => ({
      id: proof.id,
      version: proof.version,
      status: proof.status,
      note: proof.note ?? "",
      createdAt: proof.created_at,
      approvedAt: proof.approved_at ?? undefined,
    })),
    files,
    stripeSessionId: packed.order.stripe_checkout_session_id ?? undefined,
    stripePaymentIntentId: packed.order.stripe_payment_intent_id ?? undefined,
    xeroPayload: packed.invoice?.xero_payload,
    createdAt: packed.order.created_at,
    updatedAt: packed.order.updated_at,
  };
}

async function productId(slug: string) {
  const product = await db().from("products").select("id").eq("slug", slug).maybeSingle();
  fail(product.error);
  if (!product.data) throw new HttpError(400, "Unknown product.");
  return product.data.id as string;
}

export async function cloudCreateQuote(input: {
  userId: string;
  productSlug: string;
  w: number;
  h: number;
  materialId: string;
  qty: number;
  elements: DesignElement[];
  uploadName?: string;
  uploadPath?: string;
  csvText?: string;
  name?: string;
}) {
  await ensureReady();
  const division = getDivision(input.productSlug);
  if (!division) throw new HttpError(400, "Unknown product.");
  const user = await userFromId(input.userId);
  if (!user) throw new HttpError(401, "Sign in required.");
  const material = division.materials.find((item) => item.id === input.materialId) ?? division.materials[0]!;
  const size = { w: input.w || division.sizes[0]!.w, h: input.h || division.sizes[0]!.h };
  const priced = quote(division, { ...size, materialId: material.id, qty: input.qty });
  const rows = input.csvText ? parseCsv(input.csvText) : [];
  const pid = await productId(division.slug);
  const design = await db()
    .from("designs")
    .insert({
      customer_id: user.id,
      product_id: pid,
      name: input.name?.trim() || `${division.short} ${size.w}×${size.h}`,
      source: input.uploadName ? "upload" : "editor",
      document: { elements: input.elements, uploadName: input.uploadName ?? null, csvText: input.csvText ?? null, w: size.w, h: size.h, materialId: material.id },
      upload_path: input.uploadPath ?? null,
    })
    .select("id")
    .single();
  fail(design.error);
  const designId = requiredId(design.data as { id: string } | null);
  const ref = await nextRef();
  const inserted = await db()
    .from("orders")
    .insert({
      public_ref: ref,
      customer_id: user.id,
      product_id: pid,
      design_id: designId,
      status: "quote",
      currency: "INR",
      tax_rate: 0.18,
      goods_pence: minor(priced.net),
      discount_pence: minor(priced.saved),
      setup_pence: 0,
      tax_pence: minor(priced.vat),
      total_pence: minor(priced.total),
      configuration: { ...size, materialId: material.id, qty: priced.qty },
      pricing_snapshot: priced,
    })
    .select("id")
    .single();
  fail(inserted.error);
  await recordEvent(requiredId(inserted.data as { id: string } | null), null, "quote", user.id);
  return { order: { publicRef: ref }, user, rows, elements: input.elements };
}

export async function cloudSaveDesign(input: {
  userId: string;
  productSlug: string;
  w: number;
  h: number;
  materialId: string;
  elements: DesignElement[];
  uploadName?: string;
  uploadPath?: string;
  csvText?: string;
  name?: string;
}) {
  await ensureReady();
  const division = getDivision(input.productSlug);
  if (!division) throw new HttpError(400, "Unknown product.");
  const user = await userFromId(input.userId);
  if (!user) throw new HttpError(401, "Sign in required.");
  const size = { w: input.w || division.sizes[0]!.w, h: input.h || division.sizes[0]!.h };
  const material = division.materials.find((item) => item.id === input.materialId) ?? division.materials[0]!;
  const pid = await productId(division.slug);
  const design = await db()
    .from("designs")
    .insert({
      customer_id: user.id,
      product_id: pid,
      name: input.name?.trim() || `${division.short} ${size.w}×${size.h}`,
      source: input.uploadName ? "upload" : "editor",
      document: { elements: input.elements, uploadName: input.uploadName ?? null, csvText: input.csvText ?? null, w: size.w, h: size.h, materialId: material.id },
      upload_path: input.uploadPath ?? null,
    })
    .select("id, name")
    .single();
  fail(design.error);
  const saved = design.data as { id: string; name: string };
  return { id: saved.id, name: saved.name };
}

export async function cloudDesign(userId: string, id: string) {
  await ensureReady();
  const design = await db().from("designs").select("id, name, document, product_id, customer_id").eq("id", id).maybeSingle();
  fail(design.error);
  const row = design.data as Row | null;
  if (!row || row.customer_id !== userId) throw new HttpError(404, "Design not found.");
  const product = await db().from("products").select("slug").eq("id", row.product_id).maybeSingle();
  fail(product.error);
  const doc = (row.document ?? {}) as Doc;
  return {
    id: row.id,
    name: row.name,
    productSlug: (product.data as Row | null)?.slug ?? "",
    w: doc.w,
    h: doc.h,
    materialId: doc.materialId,
    elements: doc.elements ?? [],
    csvText: doc.csvText ?? undefined,
    uploadName: doc.uploadName ?? undefined,
  };
}

export async function cloudUpdateProfile(userId: string, input: { fullName: string; companyName: string; phone: string }) {
  await ensureReady();
  const saved = await db()
    .from("profiles")
    .update({ full_name: input.fullName, company_name: input.companyName, phone: input.phone })
    .eq("id", userId);
  fail(saved.error);
  const user = await userFromId(userId);
  if (!user) throw new HttpError(401, "Sign in required.");
  return user;
}

const types: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  zip: "application/zip",
};

async function putFile(bucket: string, objectPath: string, filename: string) {
  const bytes = readFileSync(path.join(filesDir(), filename));
  const ext = filename.split(".").pop() ?? "pdf";
  const uploaded = await db().storage.from(bucket).upload(objectPath, bytes, {
    contentType: types[ext] ?? "application/octet-stream",
    upsert: true,
  });
  fail(uploaded.error);
  try {
    unlinkSync(path.join(filesDir(), filename));
  } catch {
    /* the bucket copy is the one that is served */
  }
}

/** Mark the order paid and open proof v1. Invoice/email can finish afterwards. */
export async function cloudCapturePayment(ref: string, stripeSessionId: string, paymentIntentId?: string) {
  await ensureReady();
  const packed = await bundle(ref);
  if (packed.order.status !== "quote") return viewOf(packed);
  const user = await userFromId(packed.order.customer_id);
  if (!user) throw new HttpError(404, "Customer not found.");
  const updated = await db()
    .from("orders")
    .update({
      status: "proof",
      stripe_checkout_session_id: stripeSessionId,
      stripe_payment_intent_id: paymentIntentId ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", packed.order.id);
  fail(updated.error);
  const proof = await db().from("proofs").insert({
    order_id: packed.order.id,
    version: 1,
    status: "pending",
    note: "",
    created_by: user.id,
  });
  fail(proof.error);
  await recordEvent(packed.order.id, "quote", "proof", user.id, "Payment received");
  return viewOf(await bundle(ref));
}

/** Build invoice PDF + Xero payload + paid notice. Safe to run after the redirect. */
export async function cloudFinalizePayment(ref: string) {
  await ensureReady();
  const packed = await bundle(ref);
  if (packed.order.status === "quote") return viewOf(packed);
  if (packed.invoice?.pdf_path) return viewOf(packed);
  const user = await userFromId(packed.order.customer_id);
  if (!user) throw new HttpError(404, "Customer not found.");
  const division = getDivision(packed.product?.slug ?? "");
  const invoiceFile = await writeInvoice({
    orderId: packed.order.id,
    ref,
    customer: user.companyName || user.fullName,
    description: `${division?.name ?? "Print"} × ${packed.order.configuration.qty}`,
    total: packed.order.total_pence / 100,
    tax: packed.order.tax_pence / 100,
  });
  const pdfPath = `${packed.order.id}/${invoiceFile.filename}`;
  await putFile("invoices", pdfPath, invoiceFile.filename);
  const qty = Number(packed.order.configuration.qty) || 1;
  const net = packed.order.goods_pence / 100;
  const saved = await db().from("invoices").insert({
    order_id: packed.order.id,
    number: ref,
    pdf_path: pdfPath,
    xero_payload: {
      Type: "ACCREC",
      Contact: { Name: user.companyName || user.fullName },
      CurrencyCode: "INR",
      Status: "AUTHORISED",
      LineItems: [
        {
          Description: `${division?.name ?? "Print"} ${packed.order.configuration.w}×${packed.order.configuration.h} cm`,
          Quantity: qty,
          UnitAmount: Number((net / qty).toFixed(2)),
          TaxType: "OUTPUT",
          AccountCode: "200",
        },
      ],
    },
  });
  fail(saved.error);
  await notify({
    userId: user.id,
    email: user.email,
    orderRef: ref,
    template: "order-paid",
    subject: `${ref} is paid`,
    text: `Payment received for ${ref}. Approve the proof before we print.`,
  });
  return viewOf(await bundle(ref));
}

export async function cloudMarkPaid(ref: string, stripeSessionId: string, paymentIntentId?: string) {
  const view = await cloudCapturePayment(ref, stripeSessionId, paymentIntentId);
  try {
    await cloudFinalizePayment(ref);
  } catch (error) {
    console.error("cloudFinalizePayment", error);
  }
  return view;
}

export async function cloudRespond(userId: string, role: string, ref: string, action: "approve" | "changes", note: string) {
  await ensureReady();
  const packed = await bundle(ref);
  if (role !== "admin" && packed.order.customer_id !== userId) throw new HttpError(403, "Not your order.");
  if (packed.order.status === "quote") throw new HttpError(400, "Pay for this order before approving a proof.");
  const proofs = [...packed.proofs].sort((a, b) => a.version - b.version);
  const current = proofs[proofs.length - 1];
  if (!current) throw new HttpError(400, "No proof on this order.");
  const user = await userFromId(packed.order.customer_id);
  if (action === "changes") {
    const text = note.trim() || "Changes requested";
    const removed = await db().from("proofs").delete().eq("id", current.id);
    fail(removed.error);
    const replaced = await db()
      .from("proofs")
      .insert({
        order_id: packed.order.id,
        version: current.version,
        status: "changes_requested",
        note: text,
        created_by: current.created_by ?? userId,
      })
      .select("id")
      .single();
    fail(replaced.error);
    const message = await db().from("proof_messages").insert({
      proof_id: (replaced.data as Row).id,
      author_id: userId,
      body: text,
    });
    fail(message.error);
    const next = await db().from("proofs").insert({
      order_id: packed.order.id,
      version: current.version + 1,
      status: "pending",
      note: "",
      created_by: userId,
    });
    fail(next.error);
    await recordEvent(packed.order.id, "proof", "proof", userId, `Changes requested on proof v${current.version}`);
    return viewOf(await bundle(ref));
  }
  const approved = await db().from("proofs").insert({
    order_id: packed.order.id,
    version: current.version + 1,
    status: "approved",
    note: note || "",
    created_by: userId,
    approved_by: userId,
    approved_at: new Date().toISOString(),
  });
  fail(approved.error);
  const status = await db().from("orders").update({ status: "production", updated_at: new Date().toISOString() }).eq("id", packed.order.id);
  fail(status.error);
  const doc = (packed.design?.document ?? {}) as Doc;
  const rows = doc.csvText ? parseCsv(doc.csvText) : [];
  const written = await writeProductionFiles({
    orderId: packed.order.id,
    ref,
    slug: packed.product?.slug ?? "print",
    w: Number(packed.order.configuration.w),
    h: Number(packed.order.configuration.h),
    elements: doc.elements ?? [],
    rows,
  });
  for (const file of written) {
    const storagePath = `${packed.order.id}/${file.filename}`;
    await putFile("print-files", storagePath, file.filename);
    const saved = await db().from("print_files").insert({
      order_id: packed.order.id,
      kind: file.kind === "invoice" ? "pdf" : file.kind,
      storage_path: storagePath,
      filename: file.filename,
      unlocked: true,
    });
    fail(saved.error);
  }
  await recordEvent(packed.order.id, packed.order.status, "production", userId, "Proof approved");
  if (user) {
    await notify({
      userId: user.id,
      email: user.email,
      orderRef: ref,
      template: "proof-approved",
      subject: `${ref} proof approved`,
      text: `Proof approved for ${ref}. Print files are unlocked for production.`,
    });
  }
  return viewOf(await bundle(ref));
}

export async function cloudAdvance(ref: string) {
  await ensureReady();
  const packed = await bundle(ref);
  const index = PIPE.indexOf(packed.order.status);
  const next = PIPE[Math.min(index + 1, PIPE.length - 1)]!;
  if ((next === "production" || next === "completed") && !packed.proofs.some((proof) => proof.status === "approved")) {
    throw new HttpError(400, "Print files stay locked until the customer approves the proof.");
  }
  if (next !== packed.order.status) {
    const updated = await db().from("orders").update({ status: next, updated_at: new Date().toISOString() }).eq("id", packed.order.id);
    fail(updated.error);
    await recordEvent(packed.order.id, packed.order.status, next, null);
  }
  return viewOf(await bundle(ref));
}

export async function cloudArchive(ref: string) {
  await ensureReady();
  const packed = await bundle(ref);
  const now = new Date().toISOString();
  const updated = await db().from("orders").update({ archived_at: now, updated_at: now }).eq("id", packed.order.id);
  fail(updated.error);
  return viewOf(await bundle(ref));
}

export async function cloudReorder(userId: string, ref: string) {
  await ensureReady();
  const packed = await bundle(ref);
  if (packed.order.customer_id !== userId) throw new HttpError(404, "Order not found.");
  if (!packed.design) throw new HttpError(404, "Saved design not found.");
  const copy = await db()
    .from("designs")
    .insert({
      customer_id: userId,
      product_id: packed.order.product_id,
      name: packed.design.name,
      source: "editor",
      document: packed.design.document,
      upload_path: null,
    })
    .select("id")
    .single();
  fail(copy.error);
  const designId = requiredId(copy.data as { id: string } | null);
  const next = await nextRef();
  const inserted = await db()
    .from("orders")
    .insert({
      public_ref: next,
      customer_id: userId,
      product_id: packed.order.product_id,
      design_id: designId,
      status: "quote",
      currency: "INR",
      tax_rate: packed.order.tax_rate,
      goods_pence: packed.order.goods_pence,
      discount_pence: packed.order.discount_pence,
      setup_pence: packed.order.setup_pence,
      tax_pence: packed.order.tax_pence,
      total_pence: packed.order.total_pence,
      configuration: packed.order.configuration,
      pricing_snapshot: packed.order.pricing_snapshot,
    })
    .select("id")
    .single();
  fail(inserted.error);
  await recordEvent(requiredId(inserted.data as { id: string } | null), null, "quote", userId, `Reorder of ${ref}`);
  return next;
}

async function ordersFor(customerId?: string) {
  let query = db().from("orders").select("*").order("created_at", { ascending: false });
  if (customerId) query = query.eq("customer_id", customerId);
  const listed = await query;
  fail(listed.error);
  const orders = (listed.data ?? []) as Row[];
  if (orders.length === 0) return [];
  const ids = orders.map((order) => order.id as string);
  const productIds = [...new Set(orders.map((order) => order.product_id as string))];
  const designIds = [...new Set(orders.map((order) => order.design_id).filter(Boolean))] as string[];
  const customerIds = [...new Set(orders.map((order) => order.customer_id as string))];
  const [products, designs, proofs, files, invoices, profiles] = await Promise.all([
    db().from("products").select("id, slug, name").in("id", productIds),
    designIds.length ? db().from("designs").select("id, document").in("id", designIds) : Promise.resolve({ data: [], error: null }),
    db().from("proofs").select("id, order_id, version, status, note, approved_at").in("order_id", ids),
    db().from("print_files").select("id, order_id, kind, unlocked").in("order_id", ids),
    db().from("invoices").select("id, order_id").in("order_id", ids),
    db().from("profiles").select("id, full_name, company_name").in("id", customerIds),
  ]);
  fail(products.error);
  fail(designs.error);
  fail(proofs.error);
  fail(files.error);
  fail(invoices.error);
  fail(profiles.error);
  const grouped = (rows: Row[] | null, key: string) => {
    const map = new Map<string, Row[]>();
    for (const row of rows ?? []) {
      const id = String(row[key]);
      const list = map.get(id);
      if (list) list.push(row);
      else map.set(id, [row]);
    }
    return map;
  };
  const proofMap = grouped((proofs.data ?? []) as Row[], "order_id");
  const fileMap = grouped((files.data ?? []) as Row[], "order_id");
  const invoiceMap = new Map(((invoices.data ?? []) as Row[]).map((row) => [String(row.order_id), row]));
  const productMap = new Map(((products.data ?? []) as Row[]).map((row) => [String(row.id), row]));
  const designMap = new Map(((designs.data ?? []) as Row[]).map((row) => [String(row.id), row]));
  const profileMap = new Map(((profiles.data ?? []) as Row[]).map((row) => [String(row.id), row]));
  return orders.map((order) => {
    const design = order.design_id ? designMap.get(String(order.design_id)) : null;
    return toView(
      order,
      profileMap.get(String(order.customer_id)) ?? null,
      productMap.get(String(order.product_id)) ?? null,
      proofMap.get(String(order.id)) ?? [],
      fileMap.get(String(order.id)) ?? [],
      invoiceMap.get(String(order.id)) ?? null,
      (design?.document ?? null) as Doc | null,
      false,
    );
  });
}

export async function cloudAccount(userId: string): Promise<AccountView> {
  await ensureReady();
  const user = await userFromId(userId);
  if (!user) throw new HttpError(401, "Sign in required.");
  const orders = await ordersFor(user.id);
  const designs = await db().from("designs").select("id, name, product_id").eq("customer_id", user.id);
  fail(designs.error);
  const productIds = [...new Set(((designs.data ?? []) as Row[]).map((design) => design.product_id))];
  const products = productIds.length
    ? await db().from("products").select("id, slug").in("id", productIds)
    : { data: [], error: null };
  fail(products.error);
  const slugs = new Map(((products.data ?? []) as Row[]).map((product) => [product.id, product.slug]));
  return {
    user: { fullName: user.fullName, email: user.email, companyName: user.companyName, phone: user.phone ?? "", role: user.role },
    orders,
    designs: ((designs.data ?? []) as Row[]).map((design) => ({
      id: design.id,
      productSlug: slugs.get(design.product_id) ?? "",
      name: design.name,
    })),
    proofsWaiting: orders.filter((order) => order.status === "proof" && !order.approved).length,
  };
}

export async function cloudAdmin() {
  await ensureReady();
  const orders = await ordersFor();
  const profiles = await db().from("profiles").select("id, full_name, company_name, role");
  fail(profiles.error);
  const listed = await db().auth.admin.listUsers({ page: 1, perPage: 200 });
  if (listed.error) throw new HttpError(500, listed.error.message);
  const emails = new Map(listed.data.users.map((user) => [user.id, user.email ?? ""]));
  const counts = await db().from("orders").select("customer_id");
  fail(counts.error);
  const tally = new Map<string, number>();
  for (const row of (counts.data ?? []) as Row[]) tally.set(row.customer_id, (tally.get(row.customer_id) ?? 0) + 1);
  const customers = ((profiles.data ?? []) as Row[])
    .filter((profile) => !isAdminEmail(emails.get(profile.id) ?? "") && profile.role !== "admin")
    .map((profile) => ({
      id: profile.id,
      name: profile.full_name,
      email: emails.get(profile.id) ?? "",
      company: profile.company_name ?? "",
      orders: tally.get(profile.id) ?? 0,
    }));
  return { orders, customers };
}

export async function cloudOrderView(ref: string) {
  await ensureReady();
  return viewOf(await bundle(ref));
}

export async function cloudOrderForUser(ref: string, userId: string, role: string) {
  await ensureReady();
  const packed = await bundle(ref);
  if (role !== "admin" && packed.order.customer_id !== userId) throw new HttpError(403, "Not your order.");
  const user = await userFromId(packed.order.customer_id);
  return { order: asOrder(packed), user };
}

export async function cloudFile(fileId: string, userId: string, role: string): Promise<StoredFile> {
  await ensureReady();
  const print = await db().from("print_files").select("*").eq("id", fileId).maybeSingle();
  fail(print.error);
  if (print.data) {
    const file = print.data as Row;
    if (role !== "admin") throw new HttpError(403, "Print files are for production staff.");
    if (!file.unlocked) throw new HttpError(403, "Print files unlock after proof approval.");
    return {
      id: file.id,
      orderId: file.order_id,
      kind: file.kind,
      filename: file.filename,
      relativePath: file.storage_path,
      unlocked: true,
      bucket: "print-files",
    };
  }
  const invoice = await db().from("invoices").select("id, order_id, pdf_path, number").eq("id", fileId).maybeSingle();
  fail(invoice.error);
  if (!invoice.data) throw new HttpError(404, "File not found.");
  const row = invoice.data as Row;
  const order = await db().from("orders").select("customer_id, public_ref").eq("id", row.order_id).maybeSingle();
  fail(order.error);
  if (!order.data) throw new HttpError(404, "File not found.");
  const owner = order.data as Row;
  if (role !== "admin" && owner.customer_id !== userId) throw new HttpError(403, "Not your invoice.");
  if (!row.pdf_path) throw new HttpError(404, "File not found.");
  return {
    id: row.id,
    orderId: row.order_id,
    kind: "invoice",
    filename: `${owner.public_ref}_invoice.pdf`,
    relativePath: row.pdf_path,
    unlocked: true,
    bucket: "invoices",
  };
}
