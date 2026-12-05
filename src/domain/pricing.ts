import { poundsToPence } from "./money";
import type { Configuration, Product, Quote } from "./types";

/**
 * Instant price, VAT-inclusive.
 *
 * unit = preset price, or (width × height × material area rate)
 *        + material addon + finish addon + extras
 * unit is raised to the product minimum
 * goods = unit × quantity
 * discount = goods × the highest volume break the quantity qualifies for
 * total = goods − discount + setup
 *
 * Setup is never discounted. The figure shown here is the checkout total.
 */

export type PriceResult =
  | { ok: true; quote: Quote }
  | { ok: false; error: string };

export function defaultConfiguration(product: Product): Configuration {
  const preset = product.size.presets[0];
  const widthMm = preset?.widthMm ?? product.size.minWidthMm;
  const heightMm = preset?.heightMm ?? product.size.minHeightMm;

  return {
    presetId: preset?.id ?? null,
    widthMm,
    heightMm,
    orientation: heightMm >= widthMm ? "portrait" : "landscape",
    materialId: product.materials[0]?.id ?? "",
    finishId: product.finishes[0]?.id ?? null,
    quantity: product.quantity.min,
    extras: Object.fromEntries(
      product.extras.map((extra) => [extra.id, extra.defaultValue]),
    ),
  };
}

export function priceConfiguration(
  product: Product,
  config: Configuration,
): PriceResult {
  const error = validate(product, config);
  if (error) return { ok: false, error };

  const material = product.materials.find((item) => item.id === config.materialId);
  if (!material) return { ok: false, error: "Choose a material." };

  const finish = product.finishes.find((item) => item.id === config.finishId);
  const finishAddon = finish?.unitAddon ?? 0;
  const extrasPounds = product.extras.reduce((sum, extra) => {
    return sum + (config.extras[extra.id] ?? 0) * extra.unitPrice;
  }, 0);

  const preset = product.size.presets.find((item) => item.id === config.presetId);
  const pounds =
    preset?.unitPrice != null
      ? preset.unitPrice + material.unitAddon + finishAddon + extrasPounds
      : material.unitAddon +
        config.widthMm * config.heightMm * material.areaRate +
        finishAddon +
        extrasPounds;

  const unitPence = Math.max(
    poundsToPence(product.pricing.minUnitPrice),
    poundsToPence(pounds),
  );
  const goodsPence = unitPence * config.quantity;
  const discountPercent = volumePercent(product, config.quantity);
  const discountPence = Math.round((goodsPence * discountPercent) / 100);
  const setupPence = poundsToPence(product.pricing.setupFee);
  const totalPence = goodsPence - discountPence + setupPence;
  const taxRate = product.pricing.taxRate;
  const taxPence = Math.round((totalPence * taxRate) / (1 + taxRate));

  return {
    ok: true,
    quote: {
      currency: product.pricing.currency,
      quantity: config.quantity,
      unitPence,
      goodsPence,
      discountPercent,
      discountPence,
      setupPence,
      totalPence,
      taxRate,
      taxPence,
      netPence: totalPence - taxPence,
      widthMm: config.widthMm,
      heightMm: config.heightMm,
    },
  };
}

function volumePercent(product: Product, quantity: number): number {
  let percent = 0;
  for (const tier of product.pricing.volumeBreaks) {
    if (quantity >= tier.minQty && tier.percent > percent) {
      percent = tier.percent;
    }
  }
  return percent;
}

function validate(product: Product, config: Configuration): string | null {
  const { quantity } = product;
  if (!Number.isInteger(config.quantity)) {
    return "Quantity must be a whole number.";
  }
  if (config.quantity < quantity.min || config.quantity > quantity.max) {
    return `Quantity must be between ${quantity.min} and ${quantity.max}.`;
  }
  if ((config.quantity - quantity.min) % quantity.step !== 0) {
    return `Quantity must move in steps of ${quantity.step}.`;
  }

  if (!product.materials.some((item) => item.id === config.materialId)) {
    return "Choose a material.";
  }

  if (product.finishes.length === 0) {
    if (config.finishId != null) return "This product has no finish options.";
  } else if (
    !product.finishes.some((item) => item.id === config.finishId)
  ) {
    return "Choose a finish.";
  }

  for (const extra of product.extras) {
    const value = config.extras[extra.id];
    if (!Number.isInteger(value) || value < extra.min || value > extra.max) {
      return `${extra.label} must be between ${extra.min} and ${extra.max}.`;
    }
  }

  if (
    config.widthMm < product.size.minWidthMm ||
    config.widthMm > product.size.maxWidthMm ||
    config.heightMm < product.size.minHeightMm ||
    config.heightMm > product.size.maxHeightMm
  ) {
    return `Size must stay within ${product.size.minWidthMm}–${product.size.maxWidthMm} mm by ${product.size.minHeightMm}–${product.size.maxHeightMm} mm.`;
  }

  const preset = product.size.presets.find((item) => item.id === config.presetId);
  if (config.presetId && !preset) return "That size is no longer available.";
  if (
    preset &&
    (preset.widthMm !== config.widthMm || preset.heightMm !== config.heightMm)
  ) {
    return "The selected size does not match its dimensions.";
  }
  if (!product.size.allowCustom && !preset) {
    return "Choose one of the listed sizes.";
  }

  return null;
}
