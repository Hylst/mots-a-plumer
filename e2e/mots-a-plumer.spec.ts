import { expect, test } from "@playwright/test";
import { dailyPuzzleId, dailyThemeIndex, generateGrid } from "../src/game/grid";
import { clickCell, dragCells, trackErrors } from "./helpers";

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
  await expect(page.getByText("Graphismes générés par IA")).toBeVisible();
  await page.getByRole("button", { name: "Partie libre" }).click();
  await expect(page.getByTestId("found-count")).toContainText("0 / 6");
  const grid = generateGrid(0, "free-0");
  const first = grid.placements[0];
  await dragWord(page, first.cells);
  await expect(page.getByTestId("found-count")).toContainText("1 / 6");
  await expect(page.locator(`.mp-word[data-word="${first.word}"]`)).toHaveAttribute("data-found", "true");
  await page.getByRole("button", { name: "Indice" }).click();
  await expect(page.locator(".mp-message")).toContainText("Indice");
  const second = grid.placements[1];
  await dragWord(page, second.cells);
  await expect(page.getByTestId("found-count")).toContainText("2 / 6");
  await page.getByRole("button", { name: "Menu" }).first().click();
  await expect(page.getByRole("button", { name: "Reprendre la grille" })).toBeVisible();
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("trouve un mot au clic sur la premiere puis la derniere case", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await page.getByRole("button", { name: "Partie libre" }).click();
  const grid = generateGrid(0, "free-0");
  const placement = grid.placements[0];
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
  await page.getByRole("button", { name: "Partie libre" }).click();
  const grid = generateGrid(0, "free-0");
  for (const placement of grid.placements) {
    await dragWord(page, placement.cells);
    await page.waitForTimeout(80);
  }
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
  await page.getByRole("button", { name: "Partie libre" }).click();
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
  const grid = generateGrid(0, "free-0");
  const placement = grid.placements[0];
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
  await dialog.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByText("Grilles terminées : 1")).toBeVisible();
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
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("reprend une grille libre rouverte apres rechargement", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await page.getByRole("button", { name: "Partie libre" }).click();
  const lettersBefore = await page.locator(".mp-cell").evaluateAll((cells) => cells.map((cell) => cell.getAttribute("data-letter")).join(""));
  await page.getByRole("button", { name: "Menu" }).first().click();
  await page.reload();
  const resume = page.getByRole("button", { name: "Reprendre la grille" });
  await expect(resume).toBeVisible();
  await resume.click();
  const lettersAfter = await page.locator(".mp-cell").evaluateAll((cells) => cells.map((cell) => cell.getAttribute("data-letter")).join(""));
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
  await page.getByRole("button", { name: "Partie libre" }).tap();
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
