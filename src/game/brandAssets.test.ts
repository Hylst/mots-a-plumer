import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

function pngSize(buffer: Buffer): { width: number; height: number } {
  expect(buffer.subarray(1, 4).toString("ascii")).toBe("PNG");
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function webpSize(buffer: Buffer): { width: number; height: number } {
  expect(buffer.subarray(0, 4).toString("ascii")).toBe("RIFF");
  expect(buffer.subarray(8, 12).toString("ascii")).toBe("WEBP");
  const chunk = buffer.subarray(12, 16).toString("ascii");
  if (chunk === "VP8X") {
    const width = 1 + (buffer.readUIntLE(24, 3) & 0xffffff);
    const height = 1 + (buffer.readUIntLE(27, 3) & 0xffffff);
    return { width, height };
  }
  if (chunk === "VP8L") {
    const bits = buffer.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === "VP8 ") {
    const width = buffer.readUInt16LE(26) & 0x3fff;
    const height = buffer.readUInt16LE(28) & 0x3fff;
    return { width, height };
  }
  throw new Error(`format WebP inconnu : ${chunk}`);
}

function readAsset(name: string): Buffer {
  return readFileSync(resolve(process.cwd(), "public", name));
}

describe("images de marque", () => {
  it("l'image Open Graph fait 1200 x 630", () => {
    expect(pngSize(readAsset("og-image.png"))).toEqual({ width: 1200, height: 630 });
  });

  it("l'icone carree fait 128 x 128", () => {
    expect(webpSize(readAsset("icon.webp"))).toEqual({ width: 128, height: 128 });
  });

  it("l'icone Apple fait 180 x 180", () => {
    expect(pngSize(readAsset("apple-touch-icon.png"))).toEqual({ width: 180, height: 180 });
  });

  it("le favicon fait 32 x 32", () => {
    expect(pngSize(readAsset("favicon.png"))).toEqual({ width: 32, height: 32 });
  });
});
