import { mkdirSync, writeFileSync } from "fs";
import path from "path";
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { PNG } from "pngjs";
import JSZip from "jszip";
import { getDivision } from "@/lib/catalog";
import { filesDir, type DesignElement, type StoredFile } from "./store";

const mm = (value: number) => value * 2.83465;

export type CsvRow = { heading: string; fields: string[] };

export function parseCsv(text: string): CsvRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 151);
  if (lines.length < 2) return [];
  const cells = (line: string) => {
    const out: string[] = [];
    let current = "";
    let quoted = false;
    for (const char of line) {
      if (char === '"') quoted = !quoted;
      else if (char === "," && !quoted) {
        out.push(current.trim());
        current = "";
      } else current += char;
    }
    out.push(current.trim());
    return out;
  };
  const header = cells(lines[0]!).join(" · ");
  return lines.slice(1, 101).map((line) => ({ heading: header, fields: cells(line) }));
}

function pageText(elements: DesignElement[], row?: CsvRow) {
  if (row) {
    const bib = row.fields[0] || "—";
    const name = row.fields[1] || "";
    return `${bib}${name ? `  ${name}` : ""}`;
  }
  return elements.map((element) => element.text).filter(Boolean).join("\n") || "Artwork";
}

async function renderArtwork(
  input: { ref: string; w: number; h: number; elements: DesignElement[] },
  pages: (CsvRow | null)[],
  spec: { bleedMm: number; dpi: number },
) {
  const pdf = await PDFDocument.create();
  const faces = {
    display: await pdf.embedFont(StandardFonts.HelveticaBold),
    sans: await pdf.embedFont(StandardFonts.Helvetica),
    serif: await pdf.embedFont(StandardFonts.TimesRoman),
    mono: await pdf.embedFont(StandardFonts.Courier),
    displayBold: await pdf.embedFont(StandardFonts.HelveticaBold),
    sansBold: await pdf.embedFont(StandardFonts.HelveticaBold),
    serifBold: await pdf.embedFont(StandardFonts.TimesRomanBold),
    monoBold: await pdf.embedFont(StandardFonts.CourierBold),
  };
  const bleed = mm(spec.bleedMm);
  const pad = bleed;
  for (const row of pages) {
    const page = pdf.addPage([mm(input.w) + pad * 2, mm(input.h) + pad * 2]);
    page.drawRectangle({ x: 0, y: 0, width: page.getWidth(), height: page.getHeight(), borderColor: rgb(0.75, 0.42, 0.16), borderWidth: spec.bleedMm > 0 ? 1 : 0.4 });
    if (bleed > 0) {
      page.drawRectangle({
        x: bleed,
        y: bleed,
        width: page.getWidth() - bleed * 2,
        height: page.getHeight() - bleed * 2,
        borderColor: rgb(0.29, 0.45, 0.36),
        borderWidth: 0.6,
      });
    }
    const contentWidth = page.getWidth() - pad * 2;
    const contentHeight = page.getHeight() - pad * 2;
    if (row) {
      const line = pageText(input.elements, row).slice(0, 80);
      const size = Math.max(10, Math.min(42, 320 / Math.max(8, line.length)));
      page.drawText(line, { x: pad + 10, y: page.getHeight() / 2, size, font: faces.display, color: rgb(0.12, 0.14, 0.12) });
    } else {
      const items = input.elements.filter((element) => element.text.trim());
      const drawn = items.length > 0 ? items : [{ id: 0, text: "Artwork", x: 50, y: 50, size: 28, rot: 0, color: "foreground", bold: true, font: "display" as const, align: "center" as const, width: 70 }];
      for (const element of drawn) {
        const family = element.font ?? "display";
        const face: PDFFont = element.bold
          ? family === "serif" ? faces.serifBold : family === "mono" ? faces.monoBold : family === "sans" ? faces.sansBold : faces.displayBold
          : faces[family];
        const size = Math.max(8, Math.min(64, element.size * 0.45));
        const line = element.text.replace(/\n/g, " ").slice(0, 80);
        const textWidth = face.widthOfTextAtSize(line, size);
        const box = ((element.width ?? 60) / 100) * contentWidth;
        const anchor = pad + (element.x / 100) * contentWidth;
        const align = element.align ?? "center";
        const rawX = align === "left" ? anchor - box / 2 : align === "right" ? anchor + box / 2 - textWidth : anchor - textWidth / 2;
        const x = Math.max(pad, Math.min(rawX, page.getWidth() - pad - textWidth));
        const y = Math.max(pad + 12, page.getHeight() - pad - (element.y / 100) * contentHeight);
        page.drawText(line, { x, y, size, font: face, color: rgb(0.12, 0.14, 0.12) });
      }
    }
    page.drawText(`${input.ref} · ${input.w}×${input.h} cm · ${spec.bleedMm}mm bleed · ${spec.dpi} dpi`, {
      x: pad + 8,
      y: 8,
      size: 7,
      font: faces.sans,
      color: rgb(0.35, 0.35, 0.35),
    });
  }
  return pdf.save();
}

export async function writeProductionFiles(input: {
  orderId: string;
  ref: string;
  slug: string;
  w: number;
  h: number;
  elements: DesignElement[];
  rows: CsvRow[];
}) {
  const date = new Date().toISOString().slice(0, 10);
  const stem = `${input.ref}_${input.slug}_${date}_Output`;
  const dir = filesDir();
  const files: StoredFile[] = [];

  const spec = getDivision(input.slug)?.print ?? { bleedMm: 3, dpi: 300 };
  const pages = input.rows.length > 0 ? input.rows : [null];
  mkdirSync(dir, { recursive: true });
  const pdfName = `${stem}.pdf`;
  writeFileSync(path.join(dir, pdfName), await renderArtwork(input, pages, spec));
  files.push({ id: crypto.randomUUID(), orderId: input.orderId, kind: "pdf", filename: pdfName, relativePath: pdfName, unlocked: true });

  const pxPerCm = spec.dpi / 2.54;
  const cap = 900;
  const rawW = Math.max(80, Math.round(input.w * pxPerCm));
  const rawH = Math.max(80, Math.round(input.h * pxPerCm));
  const scale = Math.min(1, cap / Math.max(rawW, rawH));
  const pngW = Math.max(80, Math.round(rawW * scale));
  const pngH = Math.max(80, Math.round(rawH * scale));
  const edgePx = spec.bleedMm === 0 ? 0 : Math.max(2, Math.round((spec.bleedMm / Math.max(input.w, 1)) * pngW));
  const png = new PNG({ width: pngW, height: pngH });
  for (let y = 0; y < png.height; y++) {
    for (let x = 0; x < png.width; x++) {
      const i = (png.width * y + x) << 2;
      const edge = edgePx > 0 && (x < edgePx || y < edgePx || x >= png.width - edgePx || y >= png.height - edgePx);
      png.data[i] = edge ? 196 : 245;
      png.data[i + 1] = edge ? 106 : 241;
      png.data[i + 2] = edge ? 42 : 230;
      png.data[i + 3] = 255;
    }
  }
  const pngName = `${stem}.png`;
  writeFileSync(path.join(dir, pngName), PNG.sync.write(png));
  files.push({ id: crypto.randomUUID(), orderId: input.orderId, kind: "png", filename: pngName, relativePath: pngName, unlocked: true });

  if (input.rows.length > 1) {
    const zip = new JSZip();
    for (let index = 0; index < input.rows.length; index++) {
      const bytes = await renderArtwork(input, [input.rows[index]!], spec);
      zip.file(`${stem}_${String(index + 1).padStart(3, "0")}.pdf`, bytes);
    }
    const zipName = `${stem}.zip`;
    writeFileSync(path.join(dir, zipName), await zip.generateAsync({ type: "nodebuffer" }));
    files.push({
      id: crypto.randomUUID(),
      orderId: input.orderId,
      kind: "csv_merge",
      filename: zipName,
      relativePath: zipName,
      unlocked: true,
    });
  }

  return files;
}

export async function writeInvoice(input: { orderId: string; ref: string; customer: string; description: string; total: number; tax: number }) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]);
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  const body = await pdf.embedFont(StandardFonts.Helvetica);
  page.drawText("Digital Heroes", { x: 48, y: 780, size: 22, font, color: rgb(0.1, 0.2, 0.16) });
  page.drawText(`Invoice ${input.ref}`, { x: 48, y: 748, size: 14, font: body });
  page.drawText(input.customer, { x: 48, y: 720, size: 12, font: body });
  page.drawText(input.description, { x: 48, y: 690, size: 12, font: body });
  page.drawText(`GST ${input.tax.toFixed(2)} INR`, { x: 48, y: 660, size: 12, font: body });
  page.drawText(`Total ${input.total.toFixed(2)} INR`, { x: 48, y: 636, size: 14, font });
  const filename = `${input.ref}_invoice.pdf`;
  writeFileSync(path.join(filesDir(), filename), await pdf.save());
  const file: StoredFile = {
    id: crypto.randomUUID(),
    orderId: input.orderId,
    kind: "invoice",
    filename,
    relativePath: filename,
    unlocked: true,
  };
  return file;
}
