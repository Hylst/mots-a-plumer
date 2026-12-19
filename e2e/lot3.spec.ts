import { expect, test, type Page } from "@playwright/test";
import { completeGrid, dragPlacement, findPlacementsInDom, startFree, trackErrors } from "./helpers";

const COLORS = ["#47653c", "#c75b45", "#2f7d78", "#8f5f12", "#6d3f6f", "#3d5b86"];

async function rects(page: Page) {
  return page.evaluate(() => {
    const grid = document.querySelector(".mp-grid")!.getBoundingClientRect();
    const trace = document.querySelector(".mp-trace")!.getBoundingClientRect();
    return {
      grid: { x: grid.x, y: grid.y, width: grid.width, height: grid.height },
      trace: { x: trace.x, y: trace.y, width: trace.width, height: trace.height },
    };
  });
}

test("le calque de trace suit la selection et les mots trouves", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("./");
  await startFree(page, "Le potager", "Moyen");
  const placements = await findPlacementsInDom(page);
  const placement = placements[0];
  expect(placement.cells.length).toBeGreaterThanOrEqual(3);

  const svg = page.locator(".mp-board .mp-trace");
  await expect(svg).toHaveCount(1);
  await expect(svg).toHaveAttribute("aria-hidden", "true");
  await expect(svg).toHaveAttribute("viewBox", "0 0 7 7");
  const pointerEvents = await svg.evaluate((node) => getComputedStyle(node).pointerEvents);
  expect(pointerEvents).toBe("none");
  const before = await rects(page);
  expect(Math.abs(before.grid.x - before.trace.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(before.grid.y - before.trace.y)).toBeLessThanOrEqual(1);
  expect(Math.abs(before.grid.width - before.trace.width)).toBeLessThanOrEqual(1);
  expect(Math.abs(before.grid.height - before.trace.height)).toBeLessThanOrEqual(1);

  const first = placement.cells[0];
  const mid = placement.cells[2];
  const last = placement.cells[placement.cells.length - 1];
  const cellBox = async (cell: { r: number; c: number }) => {
    const box = await page.locator(`.mp-cell[data-row="${cell.r}"][data-col="${cell.c}"]`).boundingBox();
    if (!box) throw new Error("case absente");
    return box;
  };
  const a = await cellBox(first);
  const b = await cellBox(mid);
  const z = await cellBox(last);

  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 });

  const select = page.locator(".mp-trace-select");
  await expect(select).toHaveCount(1);
  const expectedPoints = placement.cells
    .slice(0, 3)
    .map((cell) => `${cell.c + 0.5},${cell.r + 0.5}`)
    .join(" ");
  await expect(select).toHaveAttribute("points", expectedPoints);
  const tip = page.locator(".mp-trace-tip");
  await expect(tip).toHaveCount(1);
  const tipCenter = await tip.evaluate((node) => {
    const box = node.getBoundingClientRect();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  });
  expect(Math.abs(tipCenter.x - (b.x + b.width / 2))).toBeLessThanOrEqual(2);
  expect(Math.abs(tipCenter.y - (b.y + b.height / 2))).toBeLessThanOrEqual(2);

  await page.mouse.move(z.x + z.width / 2, z.y + z.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator(".mp-trace-select")).toHaveCount(0);
  const line = page.locator(`.mp-trace-found[data-word="${placement.word}"]`);
  await expect(line).toHaveCount(1);
  await expect(line).toHaveAttribute("x1", String(first.c + 0.5));
  await expect(line).toHaveAttribute("y1", String(first.r + 0.5));
  await expect(line).toHaveAttribute("x2", String(last.c + 0.5));
  await expect(line).toHaveAttribute("y2", String(last.r + 0.5));
  await expect(line).toHaveAttribute("stroke", COLORS[0]);
  await expect(line).toHaveAttribute("stroke-opacity", "0.45");

  for (const cell of placement.cells) {
    const node = page.locator(`.mp-cell[data-row="${cell.r}"][data-col="${cell.c}"]`);
    await expect(node).toHaveAttribute("data-tint", COLORS[0]);
    const tint = await node.evaluate((el) => getComputedStyle(el).getPropertyValue("--mp-cell-tint").trim());
    expect(tint).toBe(COLORS[0]);
    const background = await node.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(background).not.toBe("rgb(255, 253, 246)");
  }

  const chip = page.locator(`.mp-word[data-word="${placement.word}"]`);
  await expect(chip).toContainText("✓");
  const dot = chip.locator(".mp-word-dot");
  await expect(dot).toHaveCount(1);
  const dotColor = await dot.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(dotColor).toBe("rgb(71, 101, 60)");

  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(100);
  const after = await rects(page);
  expect(Math.abs(after.grid.x - after.trace.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(after.grid.y - after.trace.y)).toBeLessThanOrEqual(1);
  expect(Math.abs(after.grid.width - after.trace.width)).toBeLessThanOrEqual(1);
  expect(Math.abs(after.grid.height - after.trace.height)).toBeLessThanOrEqual(1);
  const aligned = await page.evaluate(
    ({ word, firstCell, lastCell }) => {
      const svg = document.querySelector(".mp-trace") as SVGSVGElement;
      const line = svg.querySelector(`.mp-trace-found[data-word="${word}"]`) as SVGLineElement;
      const ctm = line.getScreenCTM()!;
      const point = svg.createSVGPoint();
      const toScreen = (x: number, y: number) => {
        point.x = x;
        point.y = y;
        const screen = point.matrixTransform(ctm);
        return { x: screen.x, y: screen.y };
      };
      const start = toScreen(Number(line.getAttribute("x1")), Number(line.getAttribute("y1")));
      const end = toScreen(Number(line.getAttribute("x2")), Number(line.getAttribute("y2")));
      const center = (cell: { r: number; c: number }) => {
        const box = document
          .querySelector(`.mp-cell[data-row="${cell.r}"][data-col="${cell.c}"]`)!
          .getBoundingClientRect();
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      };
      return { start, end, first: center(firstCell), last: center(lastCell) };
    },
    { word: placement.word, firstCell: first, lastCell: last },
  );
  expect(Math.abs(aligned.start.x - aligned.first.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(aligned.start.y - aligned.first.y)).toBeLessThanOrEqual(2);
  expect(Math.abs(aligned.end.x - aligned.last.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(aligned.end.y - aligned.last.y)).toBeLessThanOrEqual(2);

  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("les plumes jaillissent a la decouverte et tombent a la fin de grille", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await page.getByRole("button", { name: "Partie libre", exact: true }).click();
  const transitions = await page.locator(".mp-theme-card").evaluateAll((cards) =>
    cards.map((card) => getComputedStyle(card).transitionDuration),
  );
  expect(transitions.length).toBe(12);
  for (const value of transitions) {
    expect(value.split(",").some((part) => parseFloat(part) > 0)).toBe(true);
  }
  await page.locator(".mp-theme-card").filter({ hasText: "Le potager" }).first().click();
  await page.getByRole("button", { name: "Moyen", exact: true }).click();
  await page.getByRole("button", { name: "Jouer", exact: true }).click();
  const placements = await findPlacementsInDom(page);
  await dragPlacement(page, placements[0]);
  const burst = page.locator('.mp-feather-burst[aria-hidden="true"]');
  await expect(burst).toHaveCount(1);
  await expect(burst).toHaveCount(0, { timeout: 1600 });
  for (const placement of placements.slice(1)) {
    await dragPlacement(page, placement);
    await page.waitForTimeout(80);
  }
  await expect(page.getByRole("dialog", { name: "Grille terminée" })).toBeVisible();
  await expect(page.locator('.mp-panel .mp-feather-rain[aria-hidden="true"]')).toHaveCount(1);
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("mouvement reduit : pas de plumes et pas d'animation", async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    viewport: { width: 1280, height: 900 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const tracker = await trackErrors(page);
  await page.goto("./");
  await page.getByRole("button", { name: "Partie libre", exact: true }).click();
  const transitions = await page.locator(".mp-theme-card").evaluateAll((cards) =>
    cards.map((card) => getComputedStyle(card).transitionDuration),
  );
  for (const value of transitions) {
    expect(value).toBe("0s");
  }
  await page.locator(".mp-theme-card").filter({ hasText: "Le potager" }).first().click();
  await page.getByRole("button", { name: "Moyen", exact: true }).click();
  await page.getByRole("button", { name: "Jouer", exact: true }).click();
  const placements = await findPlacementsInDom(page);
  await dragPlacement(page, placements[0]);
  const line = page.locator(`.mp-trace-found[data-word="${placements[0].word}"]`);
  await expect(line).toHaveCount(1);
  const animationName = await line.evaluate((node) => getComputedStyle(node).animationName);
  expect(animationName).toBe("none");
  await expect(page.locator(".mp-feather-burst")).toHaveCount(0);
  for (const placement of placements.slice(1)) {
    await dragPlacement(page, placement);
    await page.waitForTimeout(80);
  }
  await expect(page.getByRole("dialog", { name: "Grille terminée" })).toBeVisible();
  await expect(page.locator(".mp-trace-found")).toHaveCount(placements.length);
  await expect(page.locator(".mp-panel .mp-feather-rain")).toHaveCount(0);
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
  await context.close();
});

test("les illustrations des themes sont integrees sans masquer les lettres", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("./");
  const dayThumb = page.locator(".mp-day-thumb").first();
  await expect(dayThumb).toHaveAttribute("alt", "");
  await expect
    .poll(() => dayThumb.evaluate((node) => (node as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Partie libre", exact: true }).click();
  const cards = page.locator(".mp-theme-card");
  await expect(cards).toHaveCount(12);
  for (let index = 0; index < 12; index += 1) {
    const card = cards.nth(index);
    const image = card.locator("img");
    await expect(image).toHaveCount(1);
    await expect(image).toHaveAttribute("alt", "");
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() => image.evaluate((node) => (node as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    await expect(card).toHaveAttribute("aria-pressed", /^(true|false)$/);
    const text = await card.innerText();
    expect(text.trim().length).toBeGreaterThan(0);
  }
  await cards.filter({ hasText: "Le potager" }).first().click();
  await page.getByRole("button", { name: "Moyen", exact: true }).click();
  await page.getByRole("button", { name: "Jouer", exact: true }).click();
  const board = await page.evaluate(() => ({
    images: document.querySelectorAll(".mp-board img").length,
    gridBackground: getComputedStyle(document.querySelector(".mp-grid")!).backgroundImage,
  }));
  expect(board.images).toBe(0);
  expect(board.gridBackground).toBe("none");
  await completeGrid(page);
  const dialog = page.getByRole("dialog", { name: "Grille terminée" });
  await expect(dialog).toBeVisible();
  const panelThumb = dialog.locator(".mp-panel-thumb");
  await expect(panelThumb).toHaveCount(1);
  await expect(panelThumb).toHaveAttribute("alt", "");
  await expect
    .poll(() => panelThumb.evaluate((node) => (node as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await dialog.getByRole("button", { name: "Carnet de mots", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Carnet de mots" })).toBeVisible();
  await expect(page.locator(".mp-wordbook-theme")).toHaveCount(12);
  await expect(page.locator(".mp-wordbook-theme .mp-wordbook-thumb")).toHaveCount(12);
  await expect
    .poll(() =>
      page.locator(".mp-wordbook-thumb").evaluateAll(
        (images) =>
          images.filter((image) => {
            const img = image as HTMLImageElement;
            return img.complete && img.naturalWidth > 0 && img.getAttribute("alt") === "";
          }).length,
      ),
    )
    .toBe(12);
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});
