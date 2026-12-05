import type { Division } from "./catalog";

export const VAT_RATE = 0.18;
// Volume tiers apply automatically from a quantity floor of 100 units.
export const TIERS = [
  { min: 1000, discount: 0.3 },
  { min: 500, discount: 0.2 },
  { min: 250, discount: 0.12 },
  { min: 100, discount: 0.06 },
];

export function discountFor(qty: number) {
  return TIERS.find((t) => qty >= t.min)?.discount ?? 0;
}

export function quote(d: Division, opts: { w: number; h: number; materialId: string; qty: number }) {
  const qty = Math.max(1, Math.floor(opts.qty));
  const mat = d.materials.find((m) => m.id === opts.materialId) ?? d.materials[0]!;
  const raw = Math.max(d.minUnit, opts.w * opts.h * d.basePerCm2 * 10) * mat.multiplier;
  const discount = discountFor(qty);
  const unit = raw * (1 - discount);
  const net = unit * qty;
  const vat = net * VAT_RATE;
  return { qty, unit, discount, net, vat, total: net + vat, saved: (raw - unit) * qty };
}
