import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getProduct } from "../src/domain/catalogue";
import {
  defaultConfiguration,
  priceConfiguration,
} from "../src/domain/pricing";

const stickers = getProduct("die-cut-stickers");
const stamp = getProduct("self-inking-stamps");

if (!stickers || !stamp) {
  throw new Error("Catalogue fixtures missing");
}

describe("priceConfiguration", () => {
  it("prices a sticker by area and adds setup", () => {
    const config = defaultConfiguration(stickers);
    config.presetId = "50x50";
    config.widthMm = 50;
    config.heightMm = 50;
    config.materialId = "paper";
    config.finishId = "matt";
    config.quantity = 25;

    const result = priceConfiguration(stickers, config);
    assert.equal(result.ok, true);
    if (!result.ok) return;

    // 50×50 × £0.000045 = £0.1125 → 11p, above the 8p minimum.
    assert.equal(result.quote.unitPence, 11);
    assert.equal(result.quote.goodsPence, 275);
    assert.equal(result.quote.discountPence, 0);
    assert.equal(result.quote.setupPence, 1800);
    assert.equal(result.quote.totalPence, 2075);
    assert.equal(
      result.quote.taxPence + result.quote.netPence,
      result.quote.totalPence,
    );
  });

  it("applies the highest volume break and leaves setup intact", () => {
    const config = defaultConfiguration(stickers);
    config.widthMm = 50;
    config.heightMm = 50;
    config.presetId = "50x50";
    config.materialId = "paper";
    config.finishId = "matt";
    config.quantity = 1000;

    const result = priceConfiguration(stickers, config);
    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.equal(result.quote.discountPercent, 30);
    assert.equal(result.quote.goodsPence, 11000);
    assert.equal(result.quote.discountPence, 3300);
    assert.equal(result.quote.setupPence, 1800);
    assert.equal(result.quote.totalPence, 9500);
  });

  it("uses a stamp preset price instead of area", () => {
    const config = defaultConfiguration(stamp);
    config.presetId = "m";
    config.widthMm = 47;
    config.heightMm = 18;
    config.quantity = 1;

    const result = priceConfiguration(stamp, config);
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.quote.unitPence, 1800);
    assert.equal(result.quote.totalPence, 1800);
    assert.equal(result.quote.taxPence, 300);
  });

  it("rejects a quantity below the floor", () => {
    const config = defaultConfiguration(stickers);
    config.quantity = 10;
    const result = priceConfiguration(stickers, config);
    assert.equal(result.ok, false);
  });

  it("rejects an unknown material", () => {
    const config = defaultConfiguration(stickers);
    config.materialId = "foil";
    const result = priceConfiguration(stickers, config);
    assert.equal(result.ok, false);
  });

  it("rejects a custom size when the product is preset-only", () => {
    const config = defaultConfiguration(stamp);
    config.presetId = null;
    config.widthMm = 40;
    config.heightMm = 16;
    const result = priceConfiguration(stamp, config);
    assert.equal(result.ok, false);
  });
});
