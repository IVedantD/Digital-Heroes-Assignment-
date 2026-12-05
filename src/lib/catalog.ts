// Parameter-driven catalogue: one product per division, variants come from parameters, not SKUs.
export type Division = {
  slug: string;
  name: string;
  short: string;
  tagline: string;
  basePerCm2: number; // INR per cm² at quantity 1
  minUnit: number; // floor price per unit
  materials: { id: string; name: string; multiplier: number }[];
  sizes: { w: number; h: number }[];
  print: { bleedMm: number; dpi: number };
  hue: "primary" | "accent" | "sage" | "ink";
};

export const divisions: Division[] = [
  { slug: "labels", name: "Labels & Stickers", short: "Labels", tagline: "Vinyl, paper & holographic cuts for brands that ship.", basePerCm2: 0.12, minUnit: 4, hue: "primary",
    materials: [{ id: "paper", name: "Gloss paper", multiplier: 1 }, { id: "vinyl", name: "Weatherproof vinyl", multiplier: 1.4 }, { id: "holo", name: "Holographic", multiplier: 2 }],
    sizes: [{ w: 5, h: 5 }, { w: 7.5, h: 7.5 }, { w: 10, h: 5 }, { w: 10, h: 10 }],
    print: { bleedMm: 2, dpi: 300 } },
  { slug: "race-numbers", name: "Race & Event Numbers", short: "Race bibs", tagline: "Tear-proof bibs, CSV-merged — one file per runner.", basePerCm2: 0.05, minUnit: 18, hue: "accent",
    materials: [{ id: "tyvek", name: "Tyvek tear-proof", multiplier: 1 }, { id: "synthetic", name: "Synthetic gloss", multiplier: 1.25 }],
    sizes: [{ w: 21, h: 15 }, { w: 24, h: 20 }, { w: 15, h: 10 }],
    print: { bleedMm: 3, dpi: 300 } },
  { slug: "mtb-boards", name: "MTB Boards", short: "MTB boards", tagline: "Rigid number boards that survive mud, rain and rock gardens.", basePerCm2: 0.32, minUnit: 120, hue: "ink",
    materials: [{ id: "pp", name: "Polypropylene 1mm", multiplier: 1 }, { id: "pvc", name: "Rigid PVC 2mm", multiplier: 1.35 }],
    sizes: [{ w: 18, h: 16 }, { w: 22, h: 18 }],
    print: { bleedMm: 5, dpi: 150 } },
  { slug: "stamps", name: "Stamps", short: "Stamps", tagline: "Self-inking and wooden stamps, laser-engraved to the line.", basePerCm2: 3.2, minUnit: 290, hue: "sage",
    materials: [{ id: "self", name: "Self-inking", multiplier: 1 }, { id: "wood", name: "Wooden handle", multiplier: 0.85 }, { id: "pocket", name: "Pocket stamp", multiplier: 1.2 }],
    sizes: [{ w: 4, h: 2 }, { w: 5, h: 3 }, { w: 6, h: 4 }],
    print: { bleedMm: 0, dpi: 600 } },
  { slug: "trophies", name: "Trophies", short: "Trophies", tagline: "Acrylic and wood awards, engraved with every winner's name.", basePerCm2: 2.4, minUnit: 650, hue: "accent",
    materials: [{ id: "acrylic", name: "Clear acrylic", multiplier: 1 }, { id: "walnut", name: "Walnut wood", multiplier: 1.5 }, { id: "metal", name: "Brushed metal", multiplier: 1.8 }],
    sizes: [{ w: 12, h: 18 }, { w: 15, h: 22 }, { w: 18, h: 26 }],
    print: { bleedMm: 0, dpi: 300 } },
  { slug: "laser-cut", name: "Laser-Cut Work", short: "Laser-cut", tagline: "Signage, inlays and parts cut to 0.1 mm tolerance.", basePerCm2: 0.9, minUnit: 220, hue: "primary",
    materials: [{ id: "mdf", name: "MDF 3mm", multiplier: 1 }, { id: "ply", name: "Birch ply 4mm", multiplier: 1.3 }, { id: "acry", name: "Acrylic 3mm", multiplier: 1.6 }],
    sizes: [{ w: 20, h: 20 }, { w: 30, h: 20 }, { w: 40, h: 30 }],
    print: { bleedMm: 0, dpi: 150 } },
];

export const getDivision = (slug: string) => divisions.find((d) => d.slug === slug);

export const PIPELINE = ["Quote", "Order", "Artwork", "Proof", "Production", "Completed"] as const;
export type Stage = (typeof PIPELINE)[number];

export type Job = {
  id: string; customer: string; division: string; qty: number; total: number; date: string;
  stage: Stage; proofVersion: number; approved: boolean; csvRows?: number;
};

export const jobs: Job[] = [
  { id: "DH-24081", customer: "Trailblaze Events", division: "race-numbers", qty: 1200, total: 31800, date: "2026-12-03", stage: "Production", proofVersion: 3, approved: true, csvRows: 1200 },
  { id: "DH-24080", customer: "Kavya Organics", division: "labels", qty: 5000, total: 18400, date: "2026-12-03", stage: "Proof", proofVersion: 2, approved: false },
  { id: "DH-24079", customer: "Ridge Riders MTB", division: "mtb-boards", qty: 150, total: 21600, date: "2026-12-02", stage: "Artwork", proofVersion: 1, approved: false },
  { id: "DH-24078", customer: "Mehta & Sons CA", division: "stamps", qty: 6, total: 1740, date: "2026-12-02", stage: "Completed", proofVersion: 1, approved: true },
  { id: "DH-24077", customer: "Pune Chess Club", division: "trophies", qty: 24, total: 22800, date: "2026-12-01", stage: "Order", proofVersion: 0, approved: false },
  { id: "DH-24076", customer: "Studio Kiln", division: "laser-cut", qty: 40, total: 13200, date: "2026-11-30", stage: "Quote", proofVersion: 0, approved: false },
  { id: "DH-24075", customer: "Brew Lab Co.", division: "labels", qty: 2000, total: 9600, date: "2026-11-29", stage: "Completed", proofVersion: 2, approved: true },
  { id: "DH-24074", customer: "Monsoon Half Marathon", division: "race-numbers", qty: 3500, total: 84000, date: "2026-11-28", stage: "Production", proofVersion: 4, approved: true, csvRows: 3500 },
];

export const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
