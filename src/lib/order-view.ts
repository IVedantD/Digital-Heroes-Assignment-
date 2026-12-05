export type OrderStatus = "quote" | "ordered" | "artwork" | "proof" | "production" | "completed";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  quote: "Quote",
  ordered: "Order",
  artwork: "Artwork",
  proof: "Proof",
  production: "Production",
  completed: "Completed",
};

export type OrderView = {
  ref: string;
  productSlug: string;
  productName: string;
  qty: number;
  total: number;
  status: OrderStatus;
  statusLabel: string;
  date: string;
  proofVersion: number;
  proofStatus: string;
  approved: boolean;
  customer: string;
  csvRows: number;
  outputFileId: string | null;
  invoiceFileId: string | null;
  archived: boolean;
  preview?: ArtworkPreview[];
  plate?: { w: number; h: number };
  approvedAt?: string;
  proofs?: ProofStep[];
};

export type ProofStep = {
  version: number;
  status: "pending" | "changes_requested" | "approved";
  note: string;
};

export function proofLabel(status: string) {
  if (status === "changes_requested") return "Changes requested";
  if (status === "approved") return "Approved";
  if (status === "pending") return "Pending";
  if (status === "completed") return "Complete";
  return "Waiting";
}

export type ArtworkPreview = {
  id: number;
  text: string;
  x: number;
  y: number;
  size: number;
  color: string;
  bold: boolean;
  font?: string;
  align?: "left" | "center" | "right";
  width?: number;
};

export type DesignView = {
  id: string;
  productSlug: string;
  name: string;
};

export type AccountView = {
  user: { fullName: string; email: string; companyName: string; phone: string; role: "customer" | "admin" };
  orders: OrderView[];
  designs: DesignView[];
  proofsWaiting: number;
};
