import { describe, expect, it } from "vitest";
import { copyText, formatShareText, type ShareResultInput } from "./share";

const BASE: ShareResultInput = {
  mode: "daily",
  themeTitle: "Le potager",
  difficulty: "medium",
  stars: 3,
  timeMs: 83_000,
  hintsUsed: 0,
  mistakes: 0,
  streak: 3,
  training: false,
};

describe("formatShareText", () => {
  it("formate une grille du jour terminee avec la serie", () => {
    const text = formatShareText(BASE);
    expect(text).toBe(
      [
        "Mots à Plumer",
        "Grille du jour : Le potager (Moyen)",
        "3 étoiles sur 3",
        "Temps 1:23",
        "Indices 0",
        "Erreurs 0",
        "Série : 3 jours",
      ].join("\n"),
    );
  });

  it("formate une partie libre sans ligne de serie", () => {
    const text = formatShareText({
      ...BASE,
      mode: "free",
      themeTitle: "La forêt",
      difficulty: "hard",
      stars: 2,
      timeMs: 125_000,
      hintsUsed: 1,
      mistakes: 2,
      streak: null,
    });
    expect(text).toContain("Mots à Plumer");
    expect(text).toContain("Partie libre : La forêt (Difficile)");
    expect(text).toContain("2 étoiles sur 3");
    expect(text).toContain("Temps 2:05");
    expect(text).toContain("Indices 1");
    expect(text).toContain("Erreurs 2");
    expect(text).not.toContain("Série");
  });

  it("signale un entraînement", () => {
    const text = formatShareText({ ...BASE, training: true, streak: null });
    expect(text).toContain("Entraînement");
    expect(text).not.toContain("Série");
  });

  it("ne contient ni tiret cadratin, ni tiret demi-cadratin, ni URL", () => {
    const texts = [
      formatShareText(BASE),
      formatShareText({ ...BASE, mode: "free", streak: null }),
      formatShareText({ ...BASE, training: true }),
    ];
    for (const text of texts) {
      expect(text).not.toContain("\u2014");
      expect(text).not.toContain("\u2013");
      expect(text.toLowerCase()).not.toContain("http");
      expect(text.toLowerCase()).not.toContain("www.");
    }
  });
});

describe("copyText", () => {
  it("renvoie true quand le clipboard simulé résout", async () => {
    const calls: string[] = [];
    const ok = await copyText("bonjour", {
      writeText: async (value: string) => {
        calls.push(value);
      },
    });
    expect(ok).toBe(true);
    expect(calls).toEqual(["bonjour"]);
  });

  it("utilise le repli quand le clipboard rejette", async () => {
    const commands: string[] = [];
    const doc = makeFakeDocument(commands, true);
    const ok = await copyText(
      "bonjour",
      {
        writeText: async () => {
          throw new Error("refus");
        },
      },
      doc,
    );
    expect(ok).toBe(true);
    expect(commands).toEqual(["copy"]);
  });

  it("renvoie false sans document ni clipboard", async () => {
    const ok = await copyText("bonjour", null, null);
    expect(ok).toBe(false);
  });

  it("renvoie false quand le repli echoue", async () => {
    const commands: string[] = [];
    const doc = makeFakeDocument(commands, false);
    const ok = await copyText("bonjour", null, doc);
    expect(ok).toBe(false);
    expect(commands).toEqual(["copy"]);
  });
});

function makeFakeDocument(commands: string[], result: boolean): Document {
  const textarea = {
    value: "",
    style: {} as Record<string, string>,
    setAttribute: () => {},
    focus: () => {},
    select: () => {},
    setSelectionRange: () => {},
  };
  const appended: unknown[] = [];
  const fake = {
    createElement: () => textarea,
    body: {
      appendChild: (node: unknown) => {
        appended.push(node);
      },
      removeChild: (node: unknown) => {
        const index = appended.indexOf(node);
        if (index >= 0) appended.splice(index, 1);
      },
    },
    execCommand: (command: string) => {
      commands.push(command);
      return result;
    },
    getSelection: () => null,
    activeElement: null,
  };
  return fake as unknown as Document;
}
