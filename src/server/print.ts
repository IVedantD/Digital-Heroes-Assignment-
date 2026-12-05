import { mkdirSync, writeFileSync } from "fs";
import path from "path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { PNG } from "pngjs";
import JSZip from "jszip";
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

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  const body = await pdf.embedFont(StandardFonts.Helvetica);
  const pages = input.rows.length > 0 ? input.rows : [null];
  for (const row of pages) {
    const page = pdf.addPage([mm(input.w + 6), mm(input.h + 6)]);
    const bleed = mm(3);
    page.drawRectangle({
      x: 0,
      y: 0,
      width: page.getWidth(),
      height: page.getHeight(),
      borderColor: rgb(0.75, 0.42, 0.16),
      borderWidth: 1,
    });
    page.drawRectangle({
      x: bleed,
      y: bleed,
      width: page.getWidth() - bleed * 2,
      height: page.getHeight() - bleed * 2,
      borderColor: rgb(0.29, 0.45, 0.36),
      borderWidth: 0.6,
    });
    const lines = pageText(input.elements, row ?? undefined).split("\n").slice(0, 8);
    let y = page.getHeight() / 2 + lines.length * 8;
    for (const line of lines) {
      const size = Math.max(10, Math.min(42, 320 / Math.max(8, line.length)));
      page.drawText(line.slice(0, 80), { x: bleed + 10, y, size, font, color: rgb(0.12, 0.14, 0.12) });
      y -= size + 6;
    }
    page.drawText(`${input.ref} · ${input.w}×${input.h} cm · 3mm bleed`, {
      x: bleed + 8,
      y: 8,
      size: 7,
      font: body,
      color: rgb(0.35, 0.35, 0.35),
    });
  }
  const pdfName = `${stem}.pdf`;
  writeFileSync(path.join(dir, pdfName), await pdf.save());
  files.push({ id: crypto.randomUUID(), orderId: input.orderId, kind: "pdf", filename: pdfName, relativePath: pdfName, unlocked: true });

  const png = new PNG({ width: 800, height: 520 });
  for (let y = 0; y < png.height; y++) {
    for (let x = 0; x < png.width; x++) {
      const i = (png.width * y + x) << 2;
      const edge = x < 12 || y < 12 || x > png.width - 13 || y > png.height - 13;
      png.data[i] = edge ? 196 : 245;
      png.data[i + 1] = edge ? 106 : 241;
      png.data[i + 2] = edge ? 42 : 230;
      png.data[i + 3] = 255;
    }
  }
  const pngName = `${stem}.png`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, pngName), PNG.sync.write(png));
  files.push({ id: crypto.randomUUID(), orderId: input.orderId, kind: "png", filename: pngName, relativePath: pngName, unlocked: true });

  if (input.rows.length > 1) {
    const zip = new JSZip();
    const bytes = await pdf.save();
    input.rows.forEach((row, index) => {
      zip.file(`${stem}_row${String(index + 1).padStart(3, "0")}.txt`, row.fields.join(","));
    });
    zip.file(pdfName, bytes);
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
