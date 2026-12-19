import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { THEMES as CONTENT_THEMES, assetUrl, definitionOf, illustrationThumbUrl, illustrationUrl } from "./content";
import { THEMES } from "./grid";

const EXPECTED: { id: string; title: string; ambience: string; accent: string }[] = [
  { id: "potager", title: "Le potager", ambience: "campagne", accent: "#47653c" },
  { id: "poulailler", title: "Le poulailler", ambience: "campagne", accent: "#8a531c" },
  { id: "brocante", title: "La brocante", ambience: "maison", accent: "#8a4638" },
  { id: "bord-de-mer", title: "Le bord de mer", ambience: "mer", accent: "#2f6f78" },
  { id: "foret", title: "La forêt", ambience: "campagne", accent: "#2f5d34" },
  { id: "cuisine", title: "La cuisine", ambience: "maison", accent: "#a8452f" },
  { id: "grenier", title: "Le grenier", ambience: "maison", accent: "#74552f" },
  { id: "montagne", title: "La montagne", ambience: "campagne", accent: "#485a78" },
  { id: "marche", title: "Le marché", ambience: "campagne", accent: "#7d530f" },
  { id: "pluie", title: "La pluie", ambience: "pluie", accent: "#3d5b86" },
  { id: "verger", title: "Le verger", ambience: "campagne", accent: "#963b4c" },
  { id: "musique", title: "La musique", ambience: "maison", accent: "#653b7a" },
];

const NEW_WORDS: Record<string, string[]> = {
  verger: ["POMME", "POIRE", "CERISE", "PRUNE", "FRAISE", "MELON", "RAISIN", "PECHE", "ABRICOT", "KIWI"],
  musique: ["VIOLON", "GUITARE", "PIANO", "FLUTE", "TAMBOUR", "NOTE", "ACCORD", "SCENE", "CHANSON", "CONCERT"],
};

describe("contenu de Mots a Plumer", () => {
  it("propose douze themes de dix mots avec leurs metadonnees", () => {
    expect(CONTENT_THEMES).toHaveLength(12);
    expect(THEMES).toBe(CONTENT_THEMES);
    expect(CONTENT_THEMES.map((theme) => ({ id: theme.id, title: theme.title, ambience: theme.ambience, accent: theme.accent }))).toEqual(
      EXPECTED,
    );
    expect(new Set(CONTENT_THEMES.map((theme) => theme.intro)).size).toBe(12);
  });

  it("valide les mots, les definitions et les accents", () => {
    for (const theme of CONTENT_THEMES) {
      expect(theme.words).toHaveLength(10);
      expect(new Set(theme.words).size).toBe(10);
      expect(Object.keys(theme.definitions).sort()).toEqual([...theme.words].sort());
      expect(theme.words.filter((word) => word.length <= 7).length).toBeGreaterThanOrEqual(8);
      expect(theme.intro.trim()).toBe(theme.intro);
      expect(theme.intro.length).toBeGreaterThanOrEqual(30);
      expect(theme.intro.length).toBeLessThanOrEqual(140);
      expect(theme.intro).not.toMatch(/[\u2014\u2013\n]/);
      expect(theme.intro).toMatch(/^[A-ZÀ-ÖØ-Þ]/);
      expect(theme.intro).toMatch(/[.!?]$/);
      expect(theme.accent).toMatch(/^#[0-9a-f]{6}$/i);
      expect(theme.illustration).toBe(`themes/${theme.id}.webp`);
      for (const word of theme.words) {
        expect(word).toMatch(/^[A-Z]{3,7}$/);
        const definition = definitionOf(theme, word);
        expect(definition).toBe(theme.definitions[word]);
        expect(definition.length).toBeGreaterThanOrEqual(15);
        expect(definition.length).toBeLessThanOrEqual(100);
        expect(definition).not.toMatch(/[\u2014\u2013\n]/);
        expect(definition).toMatch(/^[A-ZÀ-ÖØ-Þ]/);
        expect(definition).toMatch(/\.$/);
        expect(definition.indexOf("  ")).toBe(-1);
        expect(definitionOf(theme, "INCONNU")).toBe("");
      }
    }
    expect(new Set(CONTENT_THEMES.map((theme) => theme.accent)).size).toBe(12);
  });

  it("couvre les quatre ambiances et les doublons inter-themes prevus", () => {
    expect(new Set(CONTENT_THEMES.map((theme) => theme.ambience))).toEqual(
      new Set(["campagne", "maison", "mer", "pluie"]),
    );
    const byId = new Map(CONTENT_THEMES.map((theme) => [theme.id, theme]));
    expect(byId.get("brocante")?.words).toContain("CADRE");
    expect(byId.get("grenier")?.words).toContain("CADRE");
    expect(byId.get("brocante")?.words).toContain("LAMPE");
    expect(byId.get("grenier")?.words).toContain("LAMPE");
    expect(byId.get("marche")?.words).toContain("POMME");
    expect(byId.get("verger")?.words).toContain("POMME");
    for (const id of ["brocante", "grenier"]) {
      const theme = byId.get(id)!;
      expect(definitionOf(theme, "CADRE").length).toBeGreaterThan(0);
      expect(definitionOf(theme, "LAMPE").length).toBeGreaterThan(0);
    }
    expect(definitionOf(byId.get("marche")!, "POMME").length).toBeGreaterThan(0);
    expect(definitionOf(byId.get("verger")!, "POMME").length).toBeGreaterThan(0);
  });

  it("construit les URL locales des illustrations", () => {
    for (const theme of CONTENT_THEMES) {
      const url = illustrationUrl(theme);
      expect(url.endsWith(`themes/${theme.id}.webp`)).toBe(true);
      expect(url).not.toContain("//");
      expect(url).toBe(assetUrl(theme.illustration));
      const thumbUrl = illustrationThumbUrl(theme);
      expect(thumbUrl.endsWith(`themes/thumbs/${theme.id}.webp`)).toBe(true);
      expect(thumbUrl).not.toContain("//");
    }
    expect(assetUrl("/themes/potager.webp")).toBe(assetUrl("themes/potager.webp"));
    expect(assetUrl("audio/pluie.mp3").endsWith("audio/pluie.mp3")).toBe(true);
    expect(assetUrl("")).not.toContain("//");
  });

  it("ajoute les themes Le verger et La musique avec les mots prevus", () => {
    expect(CONTENT_THEMES[10].id).toBe("verger");
    expect(CONTENT_THEMES[11].id).toBe("musique");
    expect(CONTENT_THEMES[10].words).toEqual(NEW_WORDS.verger);
    expect(CONTENT_THEMES[11].words).toEqual(NEW_WORDS.musique);
  });
});

const THEMES_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../public/themes");

function webpSize(buffer: Buffer): { width: number; height: number } {
  expect(buffer.toString("ascii", 0, 4)).toBe("RIFF");
  expect(buffer.toString("ascii", 8, 12)).toBe("WEBP");
  const chunk = buffer.toString("ascii", 12, 16);
  if (chunk === "VP8X") {
    return {
      width: 1 + (buffer[24] | (buffer[25] << 8) | (buffer[26] << 16)),
      height: 1 + (buffer[27] | (buffer[28] << 8) | (buffer[29] << 16)),
    };
  }
  if (chunk === "VP8L") {
    expect(buffer[20]).toBe(0x2f);
    const bits = buffer.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === "VP8 ") {
    expect(buffer.toString("hex", 23, 26)).toBe("9d012a");
    return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff };
  }
  throw new Error(`chunk WebP inconnu : ${chunk}`);
}

describe("illustrations des themes", () => {
  it("fournit douze WebP 512 x 512 sous 50 Ko sans fichier orphelin", () => {
    expect(existsSync(THEMES_DIR)).toBe(true);
    const files = readdirSync(THEMES_DIR)
      .filter((name) => name.endsWith(".webp"))
      .sort();
    expect(files).toEqual(CONTENT_THEMES.map((theme) => `${theme.id}.webp`).sort());
    for (const theme of CONTENT_THEMES) {
      expect(theme.illustration).toBe(`themes/${theme.id}.webp`);
      const buffer = readFileSync(path.join(THEMES_DIR, `${theme.id}.webp`));
      expect(buffer.length).toBeGreaterThan(2 * 1024);
      expect(buffer.length).toBeLessThan(50 * 1024);
      expect(webpSize(buffer)).toEqual({ width: 512, height: 512 });
    }
  });

  it("fournit douze vignettes 192 x 192 legeres pour les affichages compacts", () => {
    const thumbsDir = path.join(THEMES_DIR, "thumbs");
    expect(existsSync(thumbsDir)).toBe(true);
    const files = readdirSync(thumbsDir).sort();
    expect(files).toEqual(CONTENT_THEMES.map((theme) => `${theme.id}.webp`).sort());
    let total = 0;
    for (const theme of CONTENT_THEMES) {
      const buffer = readFileSync(path.join(thumbsDir, `${theme.id}.webp`));
      expect(buffer.length).toBeGreaterThan(1500);
      expect(buffer.length).toBeLessThan(8 * 1024);
      expect(webpSize(buffer)).toEqual({ width: 192, height: 192 });
      total += buffer.length;
    }
    expect(total).toBeLessThan(70 * 1024);
  });
});
