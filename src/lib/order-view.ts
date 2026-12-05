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
};

export type DesignView = {
  id: string;
  productSlug: string;
  name: string;
};

export type AccountView = {
  user: { fullName: string; email: string; companyName: string; role: "customer" | "admin" };
  orders: OrderView[];
  designs: DesignView[];
  proofsWaiting: number;
};
