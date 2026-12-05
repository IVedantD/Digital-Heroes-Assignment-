import { randomUUID } from "crypto";
import { getDivision } from "@/lib/catalog";
import { STATUS_LABEL, type AccountView, type OrderStatus, type OrderView } from "@/lib/order-view";
import { quote } from "@/lib/pricing";
import { notify } from "./email";
import { HttpError } from "./http";
import { parseCsv, writeInvoice, writeProductionFiles } from "./print";
import {
  cloudAccount,
  cloudAdmin,
  cloudAdvance,
  cloudArchive,
  cloudCreateQuote,
  cloudDesign,
  cloudFile,
  cloudCapturePayment,
  cloudFinalizePayment,
  cloudMarkPaid,
  cloudOrderForUser,
  cloudOrderView,
  cloudRegister,
  cloudReorder,
  cloudRespond,
  cloudSaveDesign,
  cloudUpdateProfile,
  cloudUpsert,
  cloudUser,
  enabled,
} from "./cloud";
import { findUser, update, type DesignElement, type Order, type User } from "./store";

const PIPE: OrderStatus[] = ["quote", "ordered", "artwork", "proof", "production", "completed"];

function minor(value: number) {
  return Math.round(value * 100);
}

function view(order: Order, customer: string): OrderView {
  const division = getDivision(order.productSlug);
  const proof = order.proofs[order.proofs.length - 1];
  const output = [...order.files].reverse().find((file) => file.unlocked && file.kind !== "invoice");
  const invoice = order.files.find((file) => file.kind === "invoice");
  return {
    ref: order.publicRef,
    productSlug: order.productSlug,
    productName: division?.name ?? order.productSlug,
    qty: order.configuration.qty,
    total: order.totalMinor / 100,
    status: order.status,
    statusLabel: STATUS_LABEL[order.status],
    date: order.createdAt.slice(0, 10),
    proofVersion: proof?.version ?? 0,
    proofStatus: proof?.status ?? "none",
    approved: proof?.status === "approved",
    customer,
    csvRows: order.files.some((file) => file.kind === "csv_merge") ? parseCount(order) : 0,
    outputFileId: output?.id ?? null,
    invoiceFileId: invoice?.id ?? null,
    archived: Boolean(order.archivedAt),
    proofs: order.proofs.map((item) => ({ version: item.version, status: item.status, note: item.note })),
  };
}

function parseCount(order: Order) {
  const designRows = order.files.filter((file) => file.kind === "csv_merge").length;
  return designRows > 0 ? designRows : 0;
}

export async function registerUser(input: { email: string; password: string; fullName: string; passwordHash: string }) {
  if (enabled()) return cloudRegister(input);
  return update((db) => {
    if (db.users.some((user) => user.email.toLowerCase() === input.email.toLowerCase())) {
      throw new HttpError(409, "An account with that email already exists.");
    }
    const adminEmail = (process.env.ADMIN_EMAIL || "admin@digitalheroes.test").toLowerCase();
    const user: User = {
      id: randomUUID(),
      email: input.email.toLowerCase(),
      passwordHash: input.passwordHash,
      fullName: input.fullName.trim(),
      companyName: "",
      role: input.email.toLowerCase() === adminEmail ? "admin" : "customer",
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    return user;
  });
}

export async function loginUser(email: string) {
  return update((db) => db.users.find((item) => item.email.toLowerCase() === email.toLowerCase()) ?? null);
}

export async function userById(id: string) {
  if (enabled()) return cloudUser(id);
  return update((db) => findUser(db, id));
}

export async function upsertOAuthUser(email: string, fullName: string, authUserId?: string) {
  if (enabled()) return cloudUpsert(email, fullName, authUserId);
  return update((db) => {
    const existing = db.users.find((user) => user.email.toLowerCase() === email.toLowerCase());
    if (existing) return existing;
    const user: User = {
      id: randomUUID(),
      email: email.toLowerCase(),
      passwordHash: "oauth:google",
      fullName: fullName || email,
      companyName: "",
      role: "customer",
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    return user;
  });
}

export async function createQuote(input: {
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
  if (enabled()) return cloudCreateQuote(input);
  const division = getDivision(input.productSlug);
  if (!division) throw new HttpError(400, "Unknown product.");
  const material = division.materials.find((item) => item.id === input.materialId) ?? division.materials[0]!;
  const size = { w: input.w || division.sizes[0]!.w, h: input.h || division.sizes[0]!.h };
  const priced = quote(division, { ...size, materialId: material.id, qty: input.qty });
  const rows = input.csvText ? parseCsv(input.csvText) : [];

  return update((db) => {
    const user = findUser(db, input.userId);
    if (!user) throw new HttpError(401, "Sign in required.");
    const now = new Date().toISOString();
    const design = {
      id: randomUUID(),
      customerId: user.id,
      productSlug: division.slug,
      name: input.name?.trim() || `${division.short} ${size.w}×${size.h}`,
      source: input.uploadName ? "upload" as const : "editor" as const,
      elements: input.elements,
      w: size.w,
      h: size.h,
      materialId: material.id,
      uploadName: input.uploadName,
      csvText: input.csvText,
      createdAt: now,
      updatedAt: now,
    };
    db.designs.push(design);
    const ref = `DH-${db.nextRef++}`;
    const order: Order = {
      id: randomUUID(),
      publicRef: ref,
      customerId: user.id,
      productSlug: division.slug,
      designId: design.id,
      status: "quote",
      currency: "INR",
      taxRate: 0.18,
      goodsMinor: minor(priced.net),
      discountMinor: minor(priced.saved),
      setupMinor: 0,
      taxMinor: minor(priced.vat),
      totalMinor: minor(priced.total),
      configuration: { ...size, materialId: material.id, qty: priced.qty },
      proofs: [],
      files: [],
      xeroPayload: {
        Type: "ACCREC",
        Contact: { Name: user.companyName || user.fullName },
        CurrencyCode: "INR",
        Status: "AUTHORISED",
        LineItems: [
          {
            Description: `${division.name} ${size.w}×${size.h} cm`,
            Quantity: priced.qty,
            UnitAmount: Number((priced.net / priced.qty).toFixed(2)),
            TaxType: "OUTPUT",
            AccountCode: "200",
          },
        ],
      },
      createdAt: now,
      updatedAt: now,
    };
    db.orders.push(order);
    return { order, user, rows, elements: input.elements };
  });
}

export async function saveDesign(input: {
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
  if (enabled()) return cloudSaveDesign(input);
  const division = getDivision(input.productSlug);
  if (!division) throw new HttpError(400, "Unknown product.");
  const size = { w: input.w || division.sizes[0]!.w, h: input.h || division.sizes[0]!.h };
  const material = division.materials.find((item) => item.id === input.materialId) ?? division.materials[0]!;
  return update((db) => {
    const user = findUser(db, input.userId);
    if (!user) throw new HttpError(401, "Sign in required.");
    const now = new Date().toISOString();
    const design = {
      id: randomUUID(),
      customerId: user.id,
      productSlug: division.slug,
      name: input.name?.trim() || `${division.short} ${size.w}×${size.h}`,
      source: input.uploadName ? "upload" as const : "editor" as const,
      elements: input.elements,
      w: size.w,
      h: size.h,
      materialId: material.id,
      uploadName: input.uploadName,
      csvText: input.csvText,
      createdAt: now,
      updatedAt: now,
    };
    db.designs.push(design);
    return { id: design.id, name: design.name };
  });
}

export async function designFor(userId: string, id: string) {
  if (enabled()) return cloudDesign(userId, id);
  return update((db) => {
    const design = db.designs.find((item) => item.id === id && item.customerId === userId);
    if (!design) throw new HttpError(404, "Design not found.");
    return {
      id: design.id,
      name: design.name,
      productSlug: design.productSlug,
      w: design.w,
      h: design.h,
      materialId: design.materialId,
      elements: design.elements,
      csvText: design.csvText,
      uploadName: design.uploadName,
    };
  });
}

export async function updateProfile(userId: string, input: { fullName: string; companyName: string; phone: string }) {
  if (enabled()) return cloudUpdateProfile(userId, input);
  return update((db) => {
    const user = findUser(db, userId);
    if (!user) throw new HttpError(401, "Sign in required.");
    user.fullName = input.fullName;
    user.companyName = input.companyName;
    user.phone = input.phone;
    return user;
  });
}

export async function capturePayment(ref: string, stripeSessionId: string, paymentIntentId?: string) {
  if (enabled()) return cloudCapturePayment(ref, stripeSessionId, paymentIntentId);
  await update((db) => {
    const order = db.orders.find((item) => item.publicRef === ref);
    if (!order) throw new HttpError(404, "Order not found.");
    if (order.status !== "quote") return;
    order.status = "proof";
    order.stripeSessionId = stripeSessionId;
    order.stripePaymentIntentId = paymentIntentId;
    order.updatedAt = new Date().toISOString();
    order.proofs.push({
      id: randomUUID(),
      version: 1,
      status: "pending",
      note: "",
      createdAt: order.updatedAt,
    });
  });
  return getOrderView(ref);
}

export async function finalizePayment(ref: string) {
  if (enabled()) return cloudFinalizePayment(ref);
  const pending = await update((db) => {
    const order = db.orders.find((item) => item.publicRef === ref);
    if (!order || order.status === "quote") return null;
    if (order.files.some((file) => file.kind === "invoice")) return null;
    const user = findUser(db, order.customerId);
    if (!user) throw new HttpError(404, "Customer not found.");
    return { order, user };
  });
  if (!pending) return getOrderView(ref);
  const invoice = await writeInvoice({
    orderId: pending.order.id,
    ref: pending.order.publicRef,
    customer: pending.user.companyName || pending.user.fullName,
    description: `${getDivision(pending.order.productSlug)?.name ?? "Print"} × ${pending.order.configuration.qty}`,
    total: pending.order.totalMinor / 100,
    tax: pending.order.taxMinor / 100,
  });
  await update((db) => {
    const order = db.orders.find((item) => item.id === pending.order.id);
    order?.files.push(invoice);
  });
  await notify({
    userId: pending.user.id,
    email: pending.user.email,
    orderRef: ref,
    template: "order-paid",
    subject: `${ref} is paid`,
    text: `Payment received for ${ref}. Approve the proof before we print.`,
  });
  return getOrderView(ref);
}

export async function markPaid(ref: string, stripeSessionId: string, paymentIntentId?: string) {
  if (enabled()) return cloudMarkPaid(ref, stripeSessionId, paymentIntentId);
  await capturePayment(ref, stripeSessionId, paymentIntentId);
  try {
    await finalizePayment(ref);
  } catch (error) {
    console.error("finalizePayment", error);
  }
  return getOrderView(ref);
}

export async function respondToProof(userId: string, role: string, ref: string, action: "approve" | "changes", note: string) {
  if (enabled()) return cloudRespond(userId, role, ref, action, note);
  const pending = await update((db) => {
    const order = db.orders.find((item) => item.publicRef === ref);
    if (!order) throw new HttpError(404, "Order not found.");
    if (role !== "admin" && order.customerId !== userId) throw new HttpError(403, "Not your order.");
    if (order.status === "quote") throw new HttpError(400, "Pay for this order before approving a proof.");
    const proof = order.proofs[order.proofs.length - 1];
    if (!proof) throw new HttpError(400, "No proof on this order.");
    const user = findUser(db, order.customerId);
    const design = db.designs.find((item) => item.id === order.designId);
    if (action === "changes") {
      proof.status = "changes_requested";
      proof.note = note;
      order.proofs.push({
        id: randomUUID(),
        version: proof.version + 1,
        status: "pending",
        note: "",
        createdAt: new Date().toISOString(),
      });
      order.status = "proof";
      order.updatedAt = new Date().toISOString();
      return { kind: "changes" as const, order, user };
    }
    proof.status = "approved";
    proof.approvedAt = new Date().toISOString();
    proof.note = note;
    order.status = "production";
    order.updatedAt = proof.approvedAt;
    return { kind: "approve" as const, order, user, design };
  });

  if (pending.kind === "approve" && pending.user && pending.design) {
    const rows = pending.design.csvText ? parseCsv(pending.design.csvText) : [];
    const files = await writeProductionFiles({
      orderId: pending.order.id,
      ref: pending.order.publicRef,
      slug: pending.order.productSlug,
      w: pending.order.configuration.w,
      h: pending.order.configuration.h,
      elements: pending.design.elements,
      rows,
    });
    await update((db) => {
      const order = db.orders.find((item) => item.id === pending.order.id);
      if (!order) return;
      order.files.push(...files);
      if (rows.length > 1) {
        const marker = order.files.find((file) => file.kind === "csv_merge");
        if (marker) marker.filename = marker.filename;
      }
    });
    await notify({
      userId: pending.user.id,
      email: pending.user.email,
      orderRef: ref,
      template: "proof-approved",
      subject: `${ref} proof approved`,
      text: `Proof approved for ${ref}. Print files are unlocked for production.`,
    });
  }
  return getOrderView(ref);
}

export async function advanceOrder(ref: string) {
  if (enabled()) return cloudAdvance(ref);
  return update((db) => {
    const order = db.orders.find((item) => item.publicRef === ref);
    if (!order) throw new HttpError(404, "Order not found.");
    const index = PIPE.indexOf(order.status);
    const next = PIPE[Math.min(index + 1, PIPE.length - 1)]!;
    if (next === "production" || next === "completed") {
      const approved = order.proofs.some((proof) => proof.status === "approved");
      if (!approved) throw new HttpError(400, "Print files stay locked until the customer approves the proof.");
    }
    order.status = next;
    order.updatedAt = new Date().toISOString();
    if (next === "completed") order.archivedAt = order.archivedAt;
    const user = findUser(db, order.customerId);
    return view(order, user?.companyName || user?.fullName || "Customer");
  });
}

export async function archiveOrder(ref: string) {
  if (enabled()) return cloudArchive(ref);
  return update((db) => {
    const order = db.orders.find((item) => item.publicRef === ref);
    if (!order) throw new HttpError(404, "Order not found.");
    order.archivedAt = new Date().toISOString();
    order.updatedAt = order.archivedAt;
    const user = findUser(db, order.customerId);
    return view(order, user?.companyName || user?.fullName || "Customer");
  });
}

export async function reorder(userId: string, ref: string) {
  if (enabled()) return cloudReorder(userId, ref);
  return update((db) => {
    const source = db.orders.find((item) => item.publicRef === ref && item.customerId === userId);
    if (!source) throw new HttpError(404, "Order not found.");
    const design = db.designs.find((item) => item.id === source.designId);
    if (!design) throw new HttpError(404, "Saved design not found.");
    const now = new Date().toISOString();
    const copy = { ...design, id: randomUUID(), createdAt: now, updatedAt: now };
    db.designs.push(copy);
    const order: Order = {
      ...source,
      id: randomUUID(),
      publicRef: `DH-${db.nextRef++}`,
      designId: copy.id,
      status: "quote",
      archivedAt: undefined,
      proofs: [],
      files: [],
      stripeSessionId: undefined,
      stripePaymentIntentId: undefined,
      createdAt: now,
      updatedAt: now,
    };
    db.orders.push(order);
    return order.publicRef;
  });
}

export async function accountFor(userId: string): Promise<AccountView> {
  if (enabled()) return cloudAccount(userId);
  return update((db) => {
    const user = findUser(db, userId);
    if (!user) throw new HttpError(401, "Sign in required.");
    const orders = db.orders
      .filter((order) => order.customerId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((order) => view(order, user.companyName || user.fullName));
    const designs = db.designs
      .filter((design) => design.customerId === user.id)
      .map((design) => ({ id: design.id, productSlug: design.productSlug, name: design.name }));
    return {
      user: { fullName: user.fullName, email: user.email, companyName: user.companyName, phone: user.phone ?? "", role: user.role },
      orders,
      designs,
      proofsWaiting: orders.filter((order) => order.status === "proof" && !order.approved).length,
    };
  });
}

export async function adminBoard() {
  if (enabled()) return cloudAdmin();
  return update((db) => {
    const orders = db.orders
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((order) => {
        const user = findUser(db, order.customerId);
        const row = view(order, user?.companyName || user?.fullName || "Customer");
        const design = db.designs.find((item) => item.id === order.designId);
        const rows = design?.csvText ? parseCsv(design.csvText).length : 0;
        return { ...row, csvRows: rows };
      });
    const customers = db.users
      .filter((user) => user.role === "customer")
      .map((user) => ({
        id: user.id,
        name: user.fullName,
        email: user.email,
        company: user.companyName,
        orders: db.orders.filter((order) => order.customerId === user.id).length,
      }));
    return { orders, customers };
  });
}

export async function getOrderView(ref: string) {
  if (enabled()) return cloudOrderView(ref);
  return update((db) => {
    const order = db.orders.find((item) => item.publicRef === ref);
    if (!order) throw new HttpError(404, "Order not found.");
    const user = findUser(db, order.customerId);
    const design = db.designs.find((item) => item.id === order.designId);
    const approved = [...order.proofs].reverse().find((item) => item.status === "approved" && item.approvedAt);
    return {
      ...view(order, user?.companyName || user?.fullName || "Customer"),
      preview: design?.elements ?? [],
      plate: { w: order.configuration.w, h: order.configuration.h },
      approvedAt: approved?.approvedAt?.slice(0, 16).replace("T", " "),
    };
  });
}

export async function orderForUser(ref: string, userId: string, role: string) {
  if (enabled()) return cloudOrderForUser(ref, userId, role);
  return update((db) => {
    const order = db.orders.find((item) => item.publicRef === ref);
    if (!order) throw new HttpError(404, "Order not found.");
    if (role !== "admin" && order.customerId !== userId) throw new HttpError(403, "Not your order.");
    const user = findUser(db, order.customerId);
    return { order, user };
  });
}

export async function fileForDownload(fileId: string, userId: string, role: string) {
  if (enabled()) return cloudFile(fileId, userId, role);
  return update((db) => {
    const order = db.orders.find((item) => item.files.some((file) => file.id === fileId));
    if (!order) throw new HttpError(404, "File not found.");
    const file = order.files.find((item) => item.id === fileId)!;
    if (file.kind === "invoice") {
      if (role !== "admin" && order.customerId !== userId) throw new HttpError(403, "Not your invoice.");
      return file;
    }
    if (role !== "admin") throw new HttpError(403, "Print files are for production staff.");
    if (!file.unlocked) throw new HttpError(403, "Print files unlock after proof approval.");
    return file;
  });
}
