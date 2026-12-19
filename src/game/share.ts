import { DIFFICULTIES, type DifficultyId } from "./grid";
import { formatDuration, type Stars } from "./progress";

export interface ShareResultInput {
  mode: "daily" | "free";
  themeTitle: string;
  difficulty: DifficultyId;
  stars: Stars;
  timeMs: number;
  hintsUsed: number;
  mistakes: number;
  streak: number | null;
  training: boolean;
}

export interface ClipboardLike {
  writeText?: (value: string) => Promise<void>;
}

export function formatShareText(input: ShareResultInput): string {
  const label = DIFFICULTIES[input.difficulty].label;
  const lines: string[] = ["Mots à Plumer"];
  if (input.mode === "daily") {
    lines.push(`Grille du jour : ${input.themeTitle} (${label})`);
  } else {
    lines.push(`Partie libre : ${input.themeTitle} (${label})`);
  }
  lines.push(`${input.stars} étoile${input.stars > 1 ? "s" : ""} sur 3`);
  lines.push(`Temps ${formatDuration(input.timeMs)}`);
  lines.push(`Indices ${input.hintsUsed}`);
  lines.push(`Erreurs ${input.mistakes}`);
  if (input.training) lines.push("Entraînement");
  if (input.mode === "daily" && !input.training && input.streak !== null && input.streak > 0) {
    lines.push(`Série : ${input.streak} jour${input.streak > 1 ? "s" : ""}`);
  }
  return lines.join("\n");
}

function fallbackCopy(text: string, documentLike: Document | null): boolean {
  if (!documentLike || !documentLike.body) return false;
  const previous = documentLike.activeElement as HTMLElement | null;
  const textarea = documentLike.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "-9999px";
  textarea.style.opacity = "0";
  documentLike.body.appendChild(textarea);
  let copied = false;
  try {
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange?.(0, text.length);
    copied = documentLike.execCommand("copy");
  } catch {
    copied = false;
  }
  try {
    documentLike.body.removeChild(textarea);
    previous?.focus?.();
  } catch {
    /* nettoyage sans conséquence */
  }
  return copied;
}

export async function copyText(
  text: string,
  clipboard?: ClipboardLike | null,
  documentLike?: Document | null,
): Promise<boolean> {
  const clip = clipboard === undefined ? (typeof navigator !== "undefined" ? navigator.clipboard : undefined) : clipboard;
  if (clip?.writeText) {
    try {
      await clip.writeText(text);
      return true;
    } catch {
      /* repli ci-dessous */
    }
  }
  const doc = documentLike === undefined ? (typeof document !== "undefined" ? document : null) : documentLike;
  return fallbackCopy(text, doc);
}
