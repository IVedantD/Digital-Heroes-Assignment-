/**
 * Shared domain types.
 * Product definitions are parameter-driven: one product covers many sizes.
 * The same shape is stored later as products.definition (jsonb).
 */

export const CURRENCY = "GBP" as const;
export const TAX_RATE = 0.2;
export const TAX_LABEL = "VAT";

export type CurrencyCode = typeof CURRENCY;

export type PrintSpec = {
  dpi: number;
  bleedMm: number;
  safeInsetMm: number;
};

export type SizePreset = {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
  /** When set, this replaces area-rate pricing for the preset. */
  unitPrice?: number;
};

export type MaterialOption = {
  id: string;
  label: string;
  /** Flat amount added to each unit, in pounds, VAT-inclusive. */
  unitAddon: number;
  /** Pounds per square millimetre, used when the preset has no unitPrice. */
  areaRate: number;
};

export type FinishOption = {
  id: string;
  label: string;
  unitAddon: number;
};

export type ExtraOption = {
  id: string;
  label: string;
  /** Pounds added to each unit, per counted extra (for example per engraved line). */
  unitPrice: number;
  min: number;
  max: number;
  defaultValue: number;
};

export type VolumeBreak = {
  minQty: number;
  /** Percent off the goods total. Setup is not discounted. */
  percent: number;
};

export type Product = {
  slug: string;
  name: string;
  summary: string;
  supportsVariableData: boolean;
  print: PrintSpec;
  size: {
    minWidthMm: number;
    maxWidthMm: number;
    minHeightMm: number;
    maxHeightMm: number;
    allowCustom: boolean;
    presets: SizePreset[];
  };
  materials: MaterialOption[];
  finishes: FinishOption[];
  extras: ExtraOption[];
  quantity: { min: number; max: number; step: number };
  pricing: {
    currency: CurrencyCode;
    taxRate: number;
    taxInclusive: true;
    setupFee: number;
    minUnitPrice: number;
    volumeBreaks: VolumeBreak[];
  };
};

export type Division = {
  slug: string;
  name: string;
  /** Short label shown above the title, for example "01". */
  index: string;
  summary: string;
  products: Product[];
};

export type Orientation = "portrait" | "landscape";

export type Configuration = {
  presetId: string | null;
  widthMm: number;
  heightMm: number;
  orientation: Orientation;
  materialId: string;
  finishId: string | null;
  quantity: number;
  extras: Record<string, number>;
};

export type Quote = {
  currency: CurrencyCode;
  quantity: number;
  unitPence: number;
  goodsPence: number;
  discountPercent: number;
  discountPence: number;
  setupPence: number;
  totalPence: number;
  taxRate: number;
  /** VAT portion of the inclusive total. */
  taxPence: number;
  netPence: number;
  widthMm: number;
  heightMm: number;
};

/**
 * Shape we will post to Xero later. UnitAmount is tax-exclusive.
 * Nothing calls the Xero API yet; invoices persist this payload.
 */
export type XeroInvoicePayload = {
  Type: "ACCREC";
  Contact: { Name: string; EmailAddress: string };
  CurrencyCode: CurrencyCode;
  Status: "AUTHORISED";
  LineItems: Array<{
    Description: string;
    Quantity: number;
    UnitAmount: number;
    TaxType: "OUTPUT";
    AccountCode: string;
  }>;
};
