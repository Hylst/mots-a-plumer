import { test, type Page } from "@playwright/test";

export interface DomPlacement {
  word: string;
  cells: { r: number; c: number }[];
}

export async function trackErrors(page: Page) {
  const errors: string[] = [];
  const external: string[] = [];
  const baseURL = test.info().project.use.baseURL;
  const allowedOrigin = baseURL ? new URL(baseURL).origin : "http://127.0.0.1:4175";
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("request", (request) => {
    const url = request.url();
    if (!/^https?:/i.test(url)) return;
    try {
      if (new URL(url).origin !== allowedOrigin) external.push(url);
    } catch {
      external.push(url);
    }
  });
  return { errors, external };
}

export async function dragCells(page: Page, cells: { r: number; c: number }[]) {
  const first = page.locator(`.mp-cell[data-row="${cells[0].r}"][data-col="${cells[0].c}"]`);
  const last = page.locator(`.mp-cell[data-row="${cells[cells.length - 1].r}"][data-col="${cells[cells.length - 1].c}"]`);
  const a = await first.boundingBox();
  const b = await last.boundingBox();
  if (!a || !b) throw new Error("cases absentes");
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 });
  await page.mouse.up();
}

export async function clickCell(page: Page, cell: { r: number; c: number }) {
  await page.locator(`.mp-cell[data-row="${cell.r}"][data-col="${cell.c}"]`).click();
}

export async function openFreePicker(page: Page) {
  await page.getByRole("button", { name: "Partie libre", exact: true }).click();
}

export async function chooseThemeAndPlay(
  page: Page,
  themeTitle: string,
  difficultyLabel: "Facile" | "Moyen" | "Difficile" = "Moyen",
) {
  await page.locator(".mp-theme-card").filter({ hasText: themeTitle }).first().click();
  await page.getByRole("button", { name: difficultyLabel, exact: true }).click();
  await page.getByRole("button", { name: "Jouer", exact: true }).click();
}

export async function startFree(
  page: Page,
  themeTitle = "Le potager",
  difficultyLabel: "Facile" | "Moyen" | "Difficile" = "Moyen",
) {
  await openFreePicker(page);
  await chooseThemeAndPlay(page, themeTitle, difficultyLabel);
}

const DIRECTIONS = [
  { r: 0, c: 1 },
  { r: 0, c: -1 },
  { r: 1, c: 0 },
  { r: -1, c: 0 },
  { r: 1, c: 1 },
  { r: 1, c: -1 },
  { r: -1, c: 1 },
  { r: -1, c: -1 },
];

export async function readGridLetters(page: Page) {
  return page.locator(".mp-cell").evaluateAll((cells) => cells.map((cell) => cell.getAttribute("data-letter")).join(""));
}

export async function findPlacementsInDom(page: Page, words?: string[]): Promise<DomPlacement[]> {
  const dom = await page.evaluate(() => {
    const grid = document.querySelector(".mp-grid") as HTMLElement | null;
    if (!grid) throw new Error("grille absente");
    const size = Number(grid.dataset.size);
    const cells = Array.from(grid.querySelectorAll<HTMLElement>(".mp-cell"));
    const letters: string[][] = Array.from({ length: size }, () => Array.from({ length: size }, () => ""));
    for (const cell of cells) {
      const r = Number(cell.dataset.row);
      const c = Number(cell.dataset.col);
      letters[r][c] = cell.dataset.letter ?? "";
    }
    const domWords = Array.from(document.querySelectorAll<HTMLElement>(".mp-word[data-word]")).map(
      (node) => node.dataset.word ?? "",
    );
    return { size, letters, words: domWords };
  });
  const wanted = words ?? dom.words;
  const placements: DomPlacement[] = [];
  for (const word of wanted) {
    let found: DomPlacement | null = null;
    for (const dir of DIRECTIONS) {
      for (let r = 0; r < dom.size && !found; r += 1) {
        for (let c = 0; c < dom.size && !found; c += 1) {
          const cells: { r: number; c: number }[] = [];
          let ok = true;
          for (let i = 0; i < word.length; i += 1) {
            const rr = r + dir.r * i;
            const cc = c + dir.c * i;
            if (rr < 0 || rr >= dom.size || cc < 0 || cc >= dom.size || dom.letters[rr][cc] !== word[i]) {
              ok = false;
              break;
            }
            cells.push({ r: rr, c: cc });
          }
          if (ok && cells.length === word.length) found = { word, cells };
        }
      }
    }
    if (!found) throw new Error(`mot introuvable dans la grille : ${word}`);
    placements.push(found);
  }
  return placements;
}

export async function dragPlacement(page: Page, placement: DomPlacement) {
  await dragCells(page, placement.cells);
}

export async function clickPlacement(page: Page, placement: DomPlacement) {
  await clickCell(page, placement.cells[0]);
  await clickCell(page, placement.cells[placement.cells.length - 1]);
}

export async function completeGrid(page: Page) {
  const placements = await findPlacementsInDom(page);
  for (const placement of placements) {
    await dragPlacement(page, placement);
    await page.waitForTimeout(80);
  }
  return placements;
}
