import { expect, test } from "@playwright/test";
import { dailyPuzzleId, dailyThemeIndex, generateGrid } from "../src/game/grid";
import {
  chooseThemeAndPlay,
  clickCell,
  completeGrid,
  dragCells,
  dragPlacement,
  findPlacementsInDom,
  openFreePicker,
  readGridLetters,
  startFree,
  trackErrors,
} from "./helpers";

const dragWord = dragCells;

async function finishGrid(page: import("@playwright/test").Page, placements: { cells: { r: number; c: number }[] }[]) {
  for (const placement of placements) {
    await dragWord(page, placement.cells);
    await page.waitForTimeout(60);
  }
}

test("menu, grille libre et mots trouves au glisser", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Mots à Plumer" })).toBeVisible();
  await expect(page.getByText("Geoffroy Streit (Hylst)")).toBeVisible();
  await expect(page.getByText("Graphismes et illustrations générés par IA")).toBeVisible();
  await page.getByRole("button", { name: "Partie libre" }).click();
  await expect(page.getByRole("heading", { name: "Choisir un thème" })).toBeVisible();
  await chooseThemeAndPlay(page, "Le potager", "Moyen");
  await expect(page.getByTestId("found-count")).toContainText("0 / 6");
  const placements = await findPlacementsInDom(page);
  const first = placements[0];
  await dragPlacement(page, first);
  await expect(page.getByTestId("found-count")).toContainText("1 / 6");
  await expect(page.locator(`.mp-word[data-word="${first.word}"]`)).toHaveAttribute("data-found", "true");
  await page.getByRole("button", { name: "Indice" }).click();
  await expect(page.locator(".mp-message")).toContainText("Indice");
  const second = placements[1];
  await dragPlacement(page, second);
  await expect(page.getByTestId("found-count")).toContainText("2 / 6");
  await page.getByRole("button", { name: "Menu" }).first().click();
  await expect(page.getByRole("button", { name: "Reprendre la grille" })).toBeVisible();
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("trouve un mot au clic sur la premiere puis la derniere case", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await startFree(page);
  const placements = await findPlacementsInDom(page);
  const placement = placements[0];
  await clickCell(page, placement.cells[0]);
  await expect(page.locator(`.mp-cell[data-row="${placement.cells[0].r}"][data-col="${placement.cells[0].c}"]`)).toHaveClass(/pending/);
  await clickCell(page, placement.cells[placement.cells.length - 1]);
  await expect(page.getByTestId("found-count")).toContainText("1 / 6");
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("termine une grille et propose la suivante", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await startFree(page);
  await completeGrid(page);
  await expect(page.getByTestId("found-count")).toContainText("6 / 6");
  await expect(page.getByRole("dialog", { name: "Grille terminée" })).toBeVisible();
  await page.getByRole("button", { name: "Grille suivante" }).click();
  await expect(page.locator(".mp-game-title p")).toContainText("poulailler");
  await expect(page.locator('.mp-cell[data-row="0"][data-col="0"]')).toBeFocused();
  await page.getByRole("button", { name: "Menu" }).first().click();
  await expect(page.getByText("Grilles terminées : 1")).toBeVisible();
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("navigue dans la grille aux fleches et annule avec Echap", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await startFree(page);
  const tabbable = await page.locator(".mp-cell").evaluateAll((cells) => cells.filter((cell) => cell.tabIndex === 0).length);
  expect(tabbable).toBe(1);
  const first = page.locator('.mp-cell[data-row="0"][data-col="0"]');
  await first.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator('.mp-cell[data-row="0"][data-col="1"]')).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator('.mp-cell[data-row="1"][data-col="1"]')).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator(".mp-cell.pending")).toHaveCount(0);
  await page.locator('.mp-cell[data-row="0"][data-col="0"]').focus();
  await page.keyboard.press("Enter");
  await expect(page.locator('.mp-cell[data-row="0"][data-col="0"]')).toHaveClass(/pending/);
  await page.keyboard.press("Escape");
  await expect(page.locator(".mp-cell.pending")).toHaveCount(0);
  const placements = await findPlacementsInDom(page);
  const placement = placements[0];
  await page.locator(`.mp-cell[data-row="${placement.cells[0].r}"][data-col="${placement.cells[0].c}"]`).focus();
  await page.keyboard.press("Enter");
  await page.locator(`.mp-cell[data-row="${placement.cells[placement.cells.length - 1].r}"][data-col="${placement.cells[placement.cells.length - 1].c}"]`).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("found-count")).toContainText("1 / 6");
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("la grille du jour n'est comptee qu'une seule fois", async ({ page }) => {
  const tracker = await trackErrors(page);
  const grid = generateGrid(dailyThemeIndex(), dailyPuzzleId());
  await page.goto("./");
  await page.getByRole("button", { name: "Grille du jour" }).click();
  await finishGrid(page, grid.placements);
  const dialog = page.getByRole("dialog", { name: "Grille terminée" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Total : 1 grille terminée");
  await expect(dialog).toContainText("Série : 1 jour");
  await dialog.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByText("Grilles terminées : 1")).toBeVisible();
  await expect(page.getByText("Série : 1 jour", { exact: true })).toBeVisible();
  await expect(page.locator('.mp-day[data-today="true"]')).toHaveAttribute("data-done", "true");
  await expect(page.locator('.mp-trophy[data-achievement="first-grid"]')).toHaveAttribute("data-unlocked", "true");
  await expect(page.locator(".mp-daily-note")).toContainText("rejouer en entraînement");
  await page.getByRole("button", { name: "Grille du jour" }).click();
  await expect(page.locator(".mp-training")).toContainText("Entraînement");
  await expect(page.locator(".mp-message")).toContainText("entraînement");
  await finishGrid(page, grid.placements);
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Entraînement");
  await dialog.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByText("Grilles terminées : 1")).toBeVisible();
  await expect(page.getByText("Mots trouvés : 6")).toBeVisible();
  await expect(page.getByText("Série : 1 jour", { exact: true })).toBeVisible();
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("propose une grille 8 par 8 en difficile avec un seul indice", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await startFree(page, "La forêt", "Difficile");
  await expect(page.locator(".mp-game-title p")).toContainText("La forêt");
  await expect(page.locator(".mp-game-title p")).toContainText("Difficile");
  await expect(page.locator(".mp-grid")).toHaveAttribute("data-size", "8");
  await expect(page.locator(".mp-cell")).toHaveCount(64);
  await expect(page.locator(".mp-word")).toHaveCount(8);
  await expect(page.getByTestId("found-count")).toContainText("0 / 8");
  const hint = page.getByRole("button", { name: "Indice (1)" });
  await expect(hint).toBeVisible();
  await expect(hint).toBeEnabled();
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("compte les indices jusqu'a zero et affiche la direction", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await startFree(page, "Le potager", "Moyen");
  const hintTwo = page.getByRole("button", { name: "Indice (2)" });
  await expect(hintTwo).toBeEnabled();
  await hintTwo.click();
  await expect(page.locator(".mp-message")).toContainText("Indice : le mot commence en ligne");
  await expect(page.locator(".mp-message")).toContainText(
    /vers (la droite|la gauche|le bas|le haut|le bas à droite|le bas à gauche|le haut à droite|le haut à gauche)/,
  );
  await expect(page.locator(".mp-cell.hint")).toHaveCount(1);
  const hintOne = page.getByRole("button", { name: "Indice (1)" });
  await expect(hintOne).toBeEnabled();
  await hintOne.click();
  const hintZero = page.getByRole("button", { name: "Indice (0)" });
  await expect(hintZero).toBeVisible();
  await expect(hintZero).toBeDisabled();
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("change la graine libre a chaque partie", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await startFree(page, "Le potager", "Moyen");
  const first = await readGridLetters(page);
  expect(first).toHaveLength(49);
  await page.getByRole("button", { name: "Menu" }).first().click();
  await startFree(page, "Le potager", "Moyen");
  const second = await readGridLetters(page);
  expect(second).toHaveLength(49);
  expect(second).not.toBe(first);
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("termine une grille facile avec trois etoiles et met a jour le menu", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await startFree(page, "Le potager", "Facile");
  await completeGrid(page);
  const dialog = page.getByRole("dialog", { name: "Grille terminée" });
  await expect(dialog).toBeVisible();
  const stars = dialog.locator(".mp-result-stars");
  await expect(stars).toHaveAttribute("aria-label", "3 étoiles sur 3");
  await expect(stars).toContainText("★★★");
  const stats = dialog.locator(".mp-result-stats");
  await expect(stats).toContainText(/Temps : \d+:\d{2}/);
  await expect(stats).toContainText("Indices : 0");
  await expect(stats).toContainText("Erreurs : 0");
  await expect(dialog.locator(".mp-result-trophies")).toContainText("Première plume");
  await dialog.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByText("Grilles terminées : 1")).toBeVisible();
  await expect(page.getByText("Mots trouvés : 6")).toBeVisible();
  await expect(page.locator('.mp-trophy[data-achievement="first-grid"]')).toHaveAttribute("data-unlocked", "true");
  await expect(page.locator('.mp-trophy[data-achievement="first-grid"]')).toContainText("Obtenu");
  await expect(page.locator(".mp-day")).toHaveCount(7);
  await expect(page.locator('.mp-day[data-today="true"]')).toHaveAttribute("data-done", "false");
  await expect(page.getByText("Série : 0 jour", { exact: true })).toBeVisible();
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("migre une sauvegarde version 1 dans le navigateur", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.addInitScript(() => {
    localStorage.setItem(
      "mots-a-plumer-v1",
      JSON.stringify({
        version: 1,
        soundEnabled: false,
        stats: { completed: 2, words: 9 },
        dailyDone: [],
        current: { id: "free-0", themeIndex: 0, found: ["RADIS"], mode: "free" },
      }),
    );
  });
  await page.goto("./");
  await expect(page.getByRole("button", { name: "Activer le son" })).toBeVisible();
  await expect(page.getByText("Grilles terminées : 2")).toBeVisible();
  await expect(page.getByText("Mots trouvés : 9")).toBeVisible();
  const resume = page.getByRole("button", { name: "Reprendre la grille" });
  await expect(resume).toBeVisible();
  await resume.click();
  await expect(page.locator(".mp-grid")).toBeVisible();
  await expect(page.locator(".mp-game-title p")).toContainText("Le potager");
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("reprend une partie avec sa difficulte, ses mots trouves et ses indices restants", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await startFree(page, "La forêt", "Facile");
  const placements = await findPlacementsInDom(page);
  await dragPlacement(page, placements[0]);
  await expect(page.getByTestId("found-count")).toContainText("1 / 6");
  await page.getByRole("button", { name: "Indice (3)" }).click();
  await expect(page.getByRole("button", { name: "Indice (2)" })).toBeVisible();
  await page.getByRole("button", { name: "Menu" }).first().click();
  await page.reload();
  await page.getByRole("button", { name: "Reprendre la grille" }).click();
  await expect(page.locator(".mp-game-title p")).toContainText("La forêt");
  await expect(page.locator(".mp-game-title p")).toContainText("Facile");
  await expect(page.getByTestId("found-count")).toContainText("1 / 6");
  await expect(page.locator(`.mp-word[data-word="${placements[0].word}"]`)).toHaveAttribute("data-found", "true");
  await expect(page.getByRole("button", { name: "Indice (2)" })).toBeVisible();
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("parcourt le choix des themes et des difficultes au clavier", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await page.getByRole("button", { name: "Partie libre", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Choisir un thème" })).toBeVisible();
  const firstTheme = page.locator(".mp-theme-card").nth(0);
  const secondTheme = page.locator(".mp-theme-card").nth(1);
  await expect(firstTheme).toBeFocused();
  await expect(firstTheme).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Tab");
  await expect(secondTheme).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(secondTheme).toHaveAttribute("aria-pressed", "true");
  await expect(firstTheme).toHaveAttribute("aria-pressed", "false");
  const easy = page.getByRole("button", { name: "Facile", exact: true });
  for (let step = 0; step < 12; step += 1) {
    if (await easy.evaluate((element) => element === document.activeElement)) break;
    await page.keyboard.press("Tab");
  }
  await expect(easy).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(easy).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Moyen", exact: true })).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Moyen", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Difficile", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Retour", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  const play = page.getByRole("button", { name: "Jouer", exact: true });
  await expect(play).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".mp-game-title p")).toContainText("Le poulailler");
  await expect(page.locator(".mp-game-title p")).toContainText("Facile");
  await expect(page.getByTestId("found-count")).toContainText("0 / 6");
  await completeGrid(page);
  await expect(page.getByRole("dialog", { name: "Grille terminée" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Mots à Plumer" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Grille du jour/ })).toBeFocused();
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("reprend une grille libre rouverte apres rechargement", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await startFree(page);
  const lettersBefore = await readGridLetters(page);
  await page.getByRole("button", { name: "Menu" }).first().click();
  await page.reload();
  const resume = page.getByRole("button", { name: "Reprendre la grille" });
  await expect(resume).toBeVisible();
  await resume.click();
  const lettersAfter = await readGridLetters(page);
  expect(lettersAfter).toBe(lettersBefore);
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("mobile 320 x 568 : pas de debordement et cases confortables", async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  const tracker = await trackErrors(page);
  await page.goto("./");
  const menu = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
  expect(menu.scroll).toBeLessThanOrEqual(menu.inner + 1);
  await page.getByRole("button", { name: "Partie libre", exact: true }).tap();
  await chooseThemeAndPlay(page, "Le potager", "Moyen");
  const layout = await page.evaluate(() => {
    const grid = document.querySelector(".mp-grid")!.getBoundingClientRect();
    const cell = document.querySelector(".mp-cell")!.getBoundingClientRect();
    return {
      scroll: document.documentElement.scrollWidth,
      inner: window.innerWidth,
      gridWidth: grid.width,
      cellWidth: cell.width,
      cellHeight: cell.height,
    };
  });
  expect(layout.scroll).toBeLessThanOrEqual(layout.inner + 1);
  expect(layout.cellWidth).toBeGreaterThanOrEqual(42);
  expect(layout.cellHeight).toBeGreaterThanOrEqual(42);
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
  await context.close();
});

const LAYOUT_VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 667, height: 375 },
  { width: 844, height: 390 },
  { width: 900, height: 500 },
  { width: 1280, height: 900 },
  { width: 1440, height: 900 },
  { width: 568, height: 320 },
  { width: 480, height: 320 },
  { width: 320, height: 240 },
];

for (const viewport of LAYOUT_VIEWPORTS) {
  test(`mise en page ${viewport.width} x ${viewport.height}`, async ({ browser }) => {
    const context = await browser.newContext({
      baseURL: test.info().project.use.baseURL,
      viewport,
      hasTouch: viewport.width <= 900,
    });
    const page = await context.newPage();
    const tracker = await trackErrors(page);
    await page.goto("./");
    const menu = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
    expect(menu.scroll).toBeLessThanOrEqual(menu.inner + 1);
    await page.getByRole("button", { name: "Partie libre" }).click();
    await chooseThemeAndPlay(page, "Le potager", "Moyen");
    const layout = await page.evaluate(() => {
      const grid = document.querySelector(".mp-grid")!.getBoundingClientRect();
      const side = document.querySelector(".mp-side")!.getBoundingClientRect();
      const message = document.querySelector(".mp-message")!.getBoundingClientRect();
      const cell = document.querySelector(".mp-cell")!.getBoundingClientRect();
      const game = document.querySelector(".mp-game") as HTMLElement;
      return {
        scroll: document.documentElement.scrollWidth,
        inner: window.innerWidth,
        innerHeight: window.innerHeight,
        gridTop: grid.top,
        gridBottom: grid.bottom,
        gridLeft: grid.left,
        gridRight: grid.right,
        gridWidth: grid.width,
        gridHeight: grid.height,
        sideLeft: side.left,
        sideRight: side.right,
        messageTop: message.top,
        messageBottom: message.bottom,
        cellWidth: cell.width,
        cellHeight: cell.height,
        gameOverflowY: getComputedStyle(game).overflowY,
      };
    });
    expect(layout.scroll).toBeLessThanOrEqual(layout.inner + 1);
    expect(layout.gridLeft).toBeGreaterThanOrEqual(-0.5);
    expect(layout.gridRight).toBeLessThanOrEqual(layout.inner + 0.5);
    expect(layout.sideLeft).toBeGreaterThanOrEqual(-0.5);
    expect(layout.sideRight).toBeLessThanOrEqual(layout.inner + 0.5);
    expect(Math.abs(layout.gridWidth - layout.gridHeight)).toBeLessThanOrEqual(1.5);
    if (viewport.width > viewport.height) {
      expect(layout.cellWidth).toBeGreaterThanOrEqual(44);
      expect(layout.cellHeight).toBeGreaterThanOrEqual(44);
    }
    if (viewport.height <= 360) {
      expect(layout.gridWidth).toBeGreaterThanOrEqual(308);
      expect(["auto", "scroll"]).toContain(layout.gameOverflowY);
      await page.locator(".mp-message").scrollIntoViewIfNeeded();
      const visible = await page.locator(".mp-message").evaluate((node) => {
        const rect = node.getBoundingClientRect();
        return rect.top >= 0 && rect.bottom <= window.innerHeight + 1;
      });
      expect(visible).toBe(true);
    } else {
      expect(layout.gridTop).toBeGreaterThanOrEqual(0);
      expect(layout.gridBottom).toBeLessThanOrEqual(layout.innerHeight + 1);
      expect(layout.messageTop).toBeGreaterThanOrEqual(0);
      expect(layout.messageBottom).toBeLessThanOrEqual(layout.innerHeight + 1);
    }
    expect(tracker.errors).toEqual([]);
    expect(tracker.external).toEqual([]);
    await context.close();
  });
}
