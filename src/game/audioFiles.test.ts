import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { type AmbienceId } from "./content";
import { THEMES } from "./grid";

const AUDIO_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../public/audio");
const AMBIENCES: AmbienceId[] = ["campagne", "maison", "mer", "pluie"];
const MIN_SIZE = 50 * 1024;
const MAX_SIZE = 450 * 1024;
const MAX_TOTAL = 1.5 * 1024 * 1024;

describe("ambiances locales", () => {
  it("fournit quatre MP3 sous 1,5 Mo au total sans fichier orphelin", () => {
    expect(existsSync(AUDIO_DIR)).toBe(true);
    const files = readdirSync(AUDIO_DIR).sort();
    expect(files).toEqual(AMBIENCES.map((id) => `${id}.mp3`).sort());
    let total = 0;
    for (const id of AMBIENCES) {
      const file = path.join(AUDIO_DIR, `${id}.mp3`);
      const size = statSync(file).size;
      expect(size, id).toBeGreaterThanOrEqual(MIN_SIZE);
      expect(size, id).toBeLessThanOrEqual(MAX_SIZE);
      total += size;
      const buffer = readFileSync(file);
      const hasId3 = buffer.toString("ascii", 0, 3) === "ID3";
      expect(hasId3 || buffer[0] === 0xff, `${id} en-tete MPEG`).toBe(true);
    }
    expect(total).toBeLessThan(MAX_TOTAL);
  });

  it("utilise chaque ambiance dans au moins un theme", () => {
    for (const id of AMBIENCES) {
      expect(THEMES.some((theme) => theme.ambience === id), id).toBe(true);
    }
  });
});
