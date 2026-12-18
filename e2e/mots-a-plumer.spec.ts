import { expect, test } from "@playwright/test";
import { generateGrid } from "../src/game/grid";
import { clickCell, dragCells, trackErrors } from "./helpers";

const dragWord = dragCells;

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
