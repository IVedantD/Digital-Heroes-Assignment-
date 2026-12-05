import { randomUUID } from "crypto";
import { mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import type { OrderStatus } from "@/lib/order-view";
import { hashPassword } from "./passwords";

export type Role = "customer" | "admin";

export type DesignFont = "display" | "sans" | "serif" | "mono";
export type DesignAlign = "left" | "center" | "right";

export type DesignElement = {
  id: number;
  text: string;
  x: number;
  y: number;
  size: number;
  rot: number;
  color: string;
  bold: boolean;
  font?: DesignFont;
  align?: DesignAlign;
  width?: number;
};

export type User = {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  companyName: string;
  phone?: string;
  role: Role;
  createdAt: string;
};

export type Design = {
  id: string;
  customerId: string;
  productSlug: string;
  name: string;
  source: "editor" | "upload";
  elements: DesignElement[];
  w?: number;
  h?: number;
  materialId?: string;
  uploadName?: string;
  csvText?: string;
  createdAt: string;
  updatedAt: string;
};

export type Proof = {
  id: string;
  version: number;
  status: "pending" | "changes_requested" | "approved";
  note: string;
  createdAt: string;
  approvedAt?: string;
};

export type StoredFile = {
  id: string;
  orderId: string;
  kind: "pdf" | "png" | "csv_merge" | "invoice";
  filename: string;
  relativePath: string;
  unlocked: boolean;
  bucket?: string;
};

export type Order = {
  id: string;
  publicRef: string;
  customerId: string;
  productSlug: string;
  designId: string;
  status: OrderStatus;
  archivedAt?: string;
  currency: "INR";
  taxRate: number;
  goodsMinor: number;
  discountMinor: number;
  setupMinor: number;
  taxMinor: number;
  totalMinor: number;
  configuration: { w: number; h: number; materialId: string; qty: number };
  proofs: Proof[];
  files: StoredFile[];
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  xeroPayload?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export type Notice = {
  id: string;
  userId: string;
  orderRef: string;
  template: string;
  createdAt: string;
  sentAt?: string;
};

type Database = {
  nextRef: number;
  users: User[];
  designs: Design[];
  orders: Order[];
  notices: Notice[];
};

/* Vercel’s deploy filesystem is read-only; keep scratch files under /tmp there. */
const root = process.env.VERCEL
  ? path.join("/tmp", "digital-heroes-data")
  : path.join(process.cwd(), ".data");
const file = path.join(root, "store.json");


function blank(): Database {
  const now = new Date().toISOString();
  return {
    nextRef: 24100,
    users: [
      {
        id: randomUUID(),
        email: "customer@digitalheroes.test",
        passwordHash: hashPassword("customer-test"),
        fullName: "Aarav",
        companyName: "Trailblaze Events",
        role: "customer",
        createdAt: now,
      },
      {
        id: randomUUID(),
        email: "admin@digitalheroes.test",
        passwordHash: hashPassword("admin-test"),
        fullName: "Production desk",
        companyName: "Digital Heroes",
        role: "admin",
        createdAt: now,
      },
    ],
    designs: [],
    orders: [],
    notices: [],
  };
}

function read(): Database {
  mkdirSync(root, { recursive: true });
  try {
    return JSON.parse(readFileSync(file, "utf8")) as Database;
  } catch {
    const db = blank();
    writeFileSync(file, JSON.stringify(db, null, 2));
    return db;
  }
}

function write(db: Database) {
  mkdirSync(root, { recursive: true });
  writeFileSync(file, JSON.stringify(db, null, 2));
}

let chain: Promise<unknown> = Promise.resolve();

export function update<T>(fn: (db: Database) => T): Promise<T> {
  const run = chain.then(() => {
    const db = read();
    const result = fn(db);
    write(db);
    return result;
  });
  chain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function filesDir() {
  const dir = path.join(root, "files");
  mkdirSync(dir, { recursive: true });
  return dir;
}

export function findUser(db: Database, id: string) {
  return db.users.find((user) => user.id === id) ?? null;
}

export function findUserByEmail(db: Database, email: string) {
  return db.users.find((user) => user.email.toLowerCase() === email.toLowerCase()) ?? null;
}
