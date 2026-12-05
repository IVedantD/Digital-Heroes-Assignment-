import { CURRENCY, TAX_RATE, type Division, type Product } from "./types";

/**
 * Six divisions, one parameter-driven product each.
 * Sizes are configuration, not separate SKUs.
 * Every money figure in here is VAT-inclusive GBP.
 */

const labels: Product = {
  slug: "die-cut-stickers",
  name: "Die-cut stickers",
  summary:
    "Paper or vinyl, any size inside the press limit. Price follows the area, not a size list.",
  supportsVariableData: false,
  print: { dpi: 300, bleedMm: 2, safeInsetMm: 2 },
  size: {
    minWidthMm: 15,
    maxWidthMm: 300,
    minHeightMm: 15,
    maxHeightMm: 300,
    allowCustom: true,
    presets: [
      { id: "50x50", label: "50 × 50", widthMm: 50, heightMm: 50 },
      { id: "70x30", label: "70 × 30", widthMm: 70, heightMm: 30 },
      { id: "100x100", label: "100 × 100", widthMm: 100, heightMm: 100 },
    ],
  },
  materials: [
    { id: "paper", label: "Paper", unitAddon: 0, areaRate: 0.000045 },
    { id: "vinyl-white", label: "White vinyl", unitAddon: 0.02, areaRate: 0.00007 },
    { id: "vinyl-clear", label: "Clear vinyl", unitAddon: 0.04, areaRate: 0.00009 },
  ],
  finishes: [
    { id: "matt", label: "Matt", unitAddon: 0 },
    { id: "gloss", label: "Gloss", unitAddon: 0.01 },
    { id: "laminate", label: "Laminate", unitAddon: 0.03 },
  ],
  extras: [],
  quantity: { min: 25, max: 10000, step: 1 },
  pricing: {
    currency: CURRENCY,
    taxRate: TAX_RATE,
    taxInclusive: true,
    setupFee: 18,
    minUnitPrice: 0.08,
    volumeBreaks: [
      { minQty: 100, percent: 8 },
      { minQty: 250, percent: 15 },
      { minQty: 500, percent: 22 },
      { minQty: 1000, percent: 30 },
    ],
  },
};

const raceNumbers: Product = {
  slug: "event-numbers",
  name: "Event numbers",
  summary:
    "Tyvek or waterproof poly bibs. A CSV of names and numbers is merged on the server, one artwork per row.",
  supportsVariableData: true,
  print: { dpi: 300, bleedMm: 3, safeInsetMm: 5 },
  size: {
    minWidthMm: 90,
    maxWidthMm: 250,
    minHeightMm: 120,
    maxHeightMm: 320,
    allowCustom: true,
    presets: [
      { id: "a6", label: "A6", widthMm: 105, heightMm: 148, unitPrice: 0.9 },
      { id: "a5", label: "A5", widthMm: 148, heightMm: 210, unitPrice: 1.4 },
      { id: "a4", label: "A4", widthMm: 210, heightMm: 297, unitPrice: 2.2 },
    ],
  },
  materials: [
    { id: "tyvek", label: "Tyvek", unitAddon: 0, areaRate: 0.00004 },
    {
      id: "waterproof-poly",
      label: "Waterproof poly",
      unitAddon: 0.35,
      areaRate: 0.00004,
    },
  ],
  finishes: [],
  extras: [],
  quantity: { min: 10, max: 5000, step: 1 },
  pricing: {
    currency: CURRENCY,
    taxRate: TAX_RATE,
    taxInclusive: true,
    setupFee: 12,
    minUnitPrice: 0.7,
    volumeBreaks: [
      { minQty: 50, percent: 10 },
      { minQty: 100, percent: 18 },
      { minQty: 250, percent: 25 },
    ],
  },
};

const mtbBoards: Product = {
  slug: "number-boards",
  name: "Number boards",
  summary: "Coroplast or dibond race plates. Size is a plate standard, not a new SKU.",
  supportsVariableData: false,
  print: { dpi: 150, bleedMm: 5, safeInsetMm: 8 },
  size: {
    minWidthMm: 180,
    maxWidthMm: 260,
    minHeightMm: 220,
    maxHeightMm: 300,
    allowCustom: false,
    presets: [
      {
        id: "standard",
        label: "200 × 240",
        widthMm: 200,
        heightMm: 240,
        unitPrice: 7.5,
      },
      {
        id: "large",
        label: "230 × 280",
        widthMm: 230,
        heightMm: 280,
        unitPrice: 9.5,
      },
    ],
  },
  materials: [
    { id: "coroplast", label: "Coroplast", unitAddon: 0, areaRate: 0 },
    { id: "dibond", label: "Dibond", unitAddon: 8, areaRate: 0 },
  ],
  finishes: [],
  extras: [
    {
      id: "holes",
      label: "Fixing holes",
      unitPrice: 0,
      min: 0,
      max: 4,
      defaultValue: 4,
    },
  ],
  quantity: { min: 1, max: 200, step: 1 },
  pricing: {
    currency: CURRENCY,
    taxRate: TAX_RATE,
    taxInclusive: true,
    setupFee: 8,
    minUnitPrice: 6,
    volumeBreaks: [
      { minQty: 10, percent: 8 },
      { minQty: 25, percent: 15 },
    ],
  },
};

const stamps: Product = {
  slug: "self-inking-stamps",
  name: "Self-inking stamps",
  summary: "Four impression sizes. The mount is the product; the artwork fits the impression area.",
  supportsVariableData: false,
  print: { dpi: 600, bleedMm: 0, safeInsetMm: 1.5 },
  size: {
    minWidthMm: 38,
    maxWidthMm: 70,
    minHeightMm: 14,
    maxHeightMm: 25,
    allowCustom: false,
    presets: [
      { id: "s", label: "38 × 14", widthMm: 38, heightMm: 14, unitPrice: 14 },
      { id: "m", label: "47 × 18", widthMm: 47, heightMm: 18, unitPrice: 18 },
      { id: "l", label: "58 × 22", widthMm: 58, heightMm: 22, unitPrice: 24 },
      { id: "xl", label: "70 × 25", widthMm: 70, heightMm: 25, unitPrice: 32 },
    ],
  },
  materials: [
    { id: "black", label: "Black ink", unitAddon: 0, areaRate: 0 },
    { id: "blue", label: "Blue ink", unitAddon: 0, areaRate: 0 },
    { id: "red", label: "Red ink", unitAddon: 0, areaRate: 0 },
    { id: "green", label: "Green ink", unitAddon: 0, areaRate: 0 },
  ],
  finishes: [],
  extras: [],
  quantity: { min: 1, max: 50, step: 1 },
  pricing: {
    currency: CURRENCY,
    taxRate: TAX_RATE,
    taxInclusive: true,
    setupFee: 0,
    minUnitPrice: 14,
    volumeBreaks: [
      { minQty: 5, percent: 10 },
      { minQty: 10, percent: 15 },
    ],
  },
};

const trophies: Product = {
  slug: "engraved-trophies",
  name: "Engraved trophies",
  summary: "Acrylic or wood plates. Engraving lines are a parameter, so wording never needs its own SKU.",
  supportsVariableData: false,
  print: { dpi: 300, bleedMm: 0, safeInsetMm: 4 },
  size: {
    minWidthMm: 80,
    maxWidthMm: 120,
    minHeightMm: 150,
    maxHeightMm: 260,
    allowCustom: false,
    presets: [
      { id: "small", label: "Small", widthMm: 80, heightMm: 150, unitPrice: 24 },
      { id: "medium", label: "Medium", widthMm: 100, heightMm: 200, unitPrice: 42 },
      { id: "large", label: "Large", widthMm: 120, heightMm: 260, unitPrice: 68 },
    ],
  },
  materials: [
    { id: "acrylic", label: "Acrylic", unitAddon: 0, areaRate: 0 },
    { id: "wood", label: "Wood", unitAddon: 6, areaRate: 0 },
  ],
  finishes: [],
  extras: [
    {
      id: "lines",
      label: "Engraving lines",
      unitPrice: 2,
      min: 1,
      max: 6,
      defaultValue: 1,
    },
  ],
  quantity: { min: 1, max: 100, step: 1 },
  pricing: {
    currency: CURRENCY,
    taxRate: TAX_RATE,
    taxInclusive: true,
    setupFee: 0,
    minUnitPrice: 20,
    volumeBreaks: [
      { minQty: 5, percent: 8 },
      { minQty: 10, percent: 14 },
    ],
  },
};

const laser: Product = {
  slug: "laser-cut-pieces",
  name: "Laser-cut pieces",
  summary:
    "Acrylic, MDF, or plywood. Width, height, and thickness drive the price, so a new shape is not a new product.",
  supportsVariableData: false,
  print: { dpi: 150, bleedMm: 0, safeInsetMm: 2 },
  size: {
    minWidthMm: 20,
    maxWidthMm: 600,
    minHeightMm: 20,
    maxHeightMm: 400,
    allowCustom: true,
    presets: [
      { id: "coaster", label: "Coaster 90 × 90", widthMm: 90, heightMm: 90 },
      { id: "plaque", label: "Plaque 150 × 100", widthMm: 150, heightMm: 100 },
      { id: "panel", label: "Panel 300 × 200", widthMm: 300, heightMm: 200 },
    ],
  },
  materials: [
    { id: "acrylic-3", label: "Acrylic 3 mm", unitAddon: 0, areaRate: 0.00035 },
    { id: "mdf-3", label: "MDF 3 mm", unitAddon: 0, areaRate: 0.00022 },
    { id: "ply-4", label: "Plywood 4 mm", unitAddon: 0, areaRate: 0.0004 },
  ],
  finishes: [],
  extras: [],
  quantity: { min: 1, max: 200, step: 1 },
  pricing: {
    currency: CURRENCY,
    taxRate: TAX_RATE,
    taxInclusive: true,
    setupFee: 16,
    minUnitPrice: 6,
    volumeBreaks: [
      { minQty: 10, percent: 10 },
      { minQty: 25, percent: 18 },
    ],
  },
};

export const divisions: Division[] = [
  {
    slug: "labels",
    index: "01",
    name: "Labels & stickers",
    summary: "Rolls, sheets, and die-cut shapes for products, packs, and mailers.",
    products: [labels],
  },
  {
    slug: "race-numbers",
    index: "02",
    name: "Race & event numbers",
    summary: "Bibs and numbers for races, with a row of data for every runner.",
    products: [raceNumbers],
  },
  {
    slug: "mtb-boards",
    index: "03",
    name: "MTB boards",
    summary: "Number plates that bolt to the bike and survive a course.",
    products: [mtbBoards],
  },
  {
    slug: "stamps",
    index: "04",
    name: "Stamps",
    summary: "Self-inking mounts with an impression area you can actually print.",
    products: [stamps],
  },
  {
    slug: "trophies",
    index: "05",
    name: "Trophies",
    summary: "Plates and awards, engraved with the lines you specify.",
    products: [trophies],
  },
  {
    slug: "laser-cut",
    index: "06",
    name: "Laser-cut work",
    summary: "Flat pieces cut to the size you set, in sheet materials we keep on the rack.",
    products: [laser],
  },
];

export function getDivision(slug: string): Division | undefined {
  return divisions.find((division) => division.slug === slug);
}

export function getProduct(slug: string): Product | undefined {
  for (const division of divisions) {
    const product = division.products.find((item) => item.slug === slug);
    if (product) return product;
  }
  return undefined;
}
