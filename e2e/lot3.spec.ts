import { expect, test, type Page } from "@playwright/test";
import { dailyPuzzleId, dailyThemeIndex, generateGrid } from "../src/game/grid";
import { completeGrid, dragPlacement, findPlacementsInDom, readGridLetters, startFree, trackErrors } from "./helpers";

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

test("le menu et l'ecran de jeu exposent leur structure refondue", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("./");
  const hero = page.locator(".mp-menu-hero");
  await expect(hero).toBeVisible();
  await expect(hero.getByRole("heading", { name: "Mots à Plumer" })).toBeVisible();
  await expect(hero.locator(".mp-tagline")).toContainText("La grille qui picore les lettres");
  await expect(hero.locator('.mp-feather-motif[aria-hidden="true"]')).toHaveCount(1);
  const dayCard = page.locator(".mp-day-card").first();
  await expect(dayCard).toBeVisible();
  const dayThumb = dayCard.locator(".mp-day-thumb");
  await expect(dayThumb).toHaveAttribute("alt", "");
  await expect
    .poll(() => dayThumb.evaluate((node) => (node as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  const expectedDate = await page.evaluate(() =>
    new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }),
  );
  await expect(dayCard.locator(".mp-day-date")).toContainText(expectedDate);
  await expect(dayCard.locator(".mp-daily-note")).toContainText("À jouer aujourd'hui");
  await expect(dayCard.locator(".mp-day-streak")).toContainText("Série : 0 jour");
  const actions = page.locator(".mp-menu-actions");
  await expect(actions).toBeVisible();
  const daily = actions.getByRole("button", { name: /^Grille du jour :/ });
  await expect(daily).toBeVisible();
  await expect(actions.getByRole("button", { name: "Partie libre", exact: true })).toBeVisible();
  const tools = page.locator(".mp-menu-tools");
  await expect(tools).toBeVisible();
  await expect(tools.getByRole("button", { name: "Carnet de mots", exact: true })).toBeVisible();
  await expect(tools.getByRole("button", { name: "Couper le son", exact: true })).toBeVisible();
  await expect(page.locator(".mp-summary .mp-stats")).toContainText("Grilles terminées : 0");
  await expect(page.locator(".mp-trophies")).toBeVisible();
  await expect(page.locator(".mp-credit")).toContainText("Graphismes et illustrations générés par IA");

  await startFree(page, "Le potager", "Moyen");
  const head = page.locator(".mp-game-head");
  await expect(head.getByRole("button", { name: "Menu", exact: true })).toBeVisible();
  const gameThumb = head.locator(".mp-game-thumb");
  await expect(gameThumb).toHaveCount(1);
  await expect(gameThumb).toHaveAttribute("aria-hidden", "true");
  await expect
    .poll(() => gameThumb.evaluate((node) => (node as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await expect(head.locator(".mp-game-title p")).toContainText("Le potager");
  await expect(head.locator(".mp-game-title p")).toContainText("Moyen");
  await expect(head.getByRole("button", { name: "Couper le son", exact: true })).toBeVisible();
  await expect(page.locator(".mp-game-info")).toContainText("Trouvés : 0 / 6");
  await expect(page.locator(".mp-game-info").getByRole("button", { name: "Indice (2)" })).toBeVisible();
  const placements = await findPlacementsInDom(page);
  await dragPlacement(page, placements[0]);
  const foundWord = page.locator(`.mp-word[data-word="${placements[0].word}"]`);
  await expect(foundWord).toHaveAttribute("data-found", "true");
  await expect(foundWord.locator(".mp-word-check")).toHaveText("✓");
  await expect(foundWord.locator(".mp-word-dot")).toHaveCount(1);
  await expect(page.locator(".mp-message")).toHaveAttribute("role", "status");
  await expect(page.locator(".mp-message")).toHaveAttribute("aria-live", "polite");
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

const REFONTE_VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1280, height: 900 },
  { width: 1440, height: 900 },
];

for (const viewport of REFONTE_VIEWPORTS) {
  test(`refonte lisible en ${viewport.width} x ${viewport.height}`, async ({ browser }) => {
    const context = await browser.newContext({
      baseURL: test.info().project.use.baseURL,
      viewport,
      hasTouch: viewport.width <= 900,
    });
    const page = await context.newPage();
    const tracker = await trackErrors(page);
    await page.goto("./");
    const menu = await page.evaluate(() => {
      const width = window.innerWidth;
      const targets = Array.from(
        document.querySelectorAll<HTMLElement>(
          ".mp-menu-actions .mp-btn, .mp-menu-tools .mp-btn",
        ),
      ).map((node) => {
        const rect = node.getBoundingClientRect();
        return { left: rect.left, right: rect.right, height: rect.height, width: rect.width };
      });
      const card = document.querySelector(".mp-day-card")!.getBoundingClientRect();
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: width,
        card: { left: card.left, right: card.right },
        targets,
      };
    });
    expect(menu.scrollWidth).toBeLessThanOrEqual(menu.innerWidth + 1);
    expect(menu.card.left).toBeGreaterThanOrEqual(-0.5);
    expect(menu.card.right).toBeLessThanOrEqual(menu.innerWidth + 0.5);
    expect(menu.targets.length).toBeGreaterThanOrEqual(3);
    for (const target of menu.targets) {
      expect(target.height).toBeGreaterThanOrEqual(44);
      expect(target.left).toBeGreaterThanOrEqual(-0.5);
      expect(target.right).toBeLessThanOrEqual(menu.innerWidth + 0.5);
    }
    await startFree(page, "Le potager", "Moyen");
    const layout = await page.evaluate(() => {
      const grid = document.querySelector(".mp-grid")!.getBoundingClientRect();
      const message = document.querySelector(".mp-message")!.getBoundingClientRect();
      const thumb = document.querySelector(".mp-game-thumb") as HTMLImageElement | null;
      const buttons = Array.from(
        document.querySelectorAll<HTMLElement>(".mp-game-head .mp-btn, .mp-game-info .mp-btn"),
      ).map((node) => node.getBoundingClientRect());
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        grid: { width: grid.width, height: grid.height, top: grid.top, bottom: grid.bottom, left: grid.left, right: grid.right },
        message: { left: message.left, right: message.right, top: message.top, bottom: message.bottom },
        thumbLoaded: Boolean(thumb && thumb.complete && thumb.naturalWidth > 0),
        buttonHeights: buttons.map((rect) => rect.height),
      };
    });
    expect(layout.scrollWidth).toBeLessThanOrEqual(layout.innerWidth + 1);
    expect(Math.abs(layout.grid.width - layout.grid.height)).toBeLessThanOrEqual(1.5);
    expect(layout.grid.left).toBeGreaterThanOrEqual(-0.5);
    expect(layout.grid.right).toBeLessThanOrEqual(layout.innerWidth + 0.5);
    expect(layout.message.left).toBeGreaterThanOrEqual(-0.5);
    expect(layout.message.right).toBeLessThanOrEqual(layout.innerWidth + 0.5);
    expect(layout.thumbLoaded).toBe(true);
    for (const height of layout.buttonHeights) {
      expect(height).toBeGreaterThanOrEqual(36);
    }
    if (viewport.width === 390 && viewport.height === 844) {
      expect(layout.grid.bottom).toBeLessThanOrEqual(layout.innerHeight + 1);
      expect(layout.message.bottom).toBeLessThanOrEqual(layout.innerHeight + 1);
    }
    if (viewport.width >= 1280) {
      expect(layout.grid.width).toBeLessThanOrEqual(477);
    }
    expect(tracker.errors).toEqual([]);
    expect(tracker.external).toEqual([]);
    await context.close();
  });
}

test("la fin de grille libre copie le resultat dans l'ordre attendu", async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    viewport: { width: 1280, height: 900 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await context.newPage();
  const tracker = await trackErrors(page);
  await page.goto("./");
  await startFree(page, "Le potager", "Moyen");
  await completeGrid(page);
  const dialog = page.getByRole("dialog", { name: "Grille terminée" });
  await expect(dialog).toBeVisible();
  const panelThumb = dialog.locator(".mp-panel-thumb");
  await expect(panelThumb).toHaveCount(1);
  const order = await dialog.locator(".mp-actions .mp-btn").evaluateAll((buttons) =>
    buttons.map((button) => button.textContent?.trim() ?? ""),
  );
  expect(order).toEqual(["Grille suivante", "Copier le résultat", "Carnet de mots", "Menu"]);
  const copy = dialog.getByRole("button", { name: "Copier le résultat", exact: true });
  await copy.click();
  const status = dialog.locator('.mp-copy-status[role="status"]');
  await expect(status).toHaveText("Résultat copié.");
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toContain("Mots à Plumer");
  expect(clip).toContain("Le potager");
  expect(clip).toContain("Partie libre");
  expect(clip).toContain("3 étoiles sur 3");
  expect(clip).toMatch(/Temps \d+:\d{2}/);
  expect(clip).not.toContain("Série");
  expect(clip).not.toContain("\u2014");
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
  await context.close();
});

test("la copie du resultat fonctionne avec le repli execCommand", async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: () => Promise.reject(new Error("refus simulate")),
      },
    });
    const w = window as unknown as { __copyCommands?: string[]; __copiedText?: string };
    w.__copyCommands = [];
    const originalExec = document.execCommand?.bind(document);
    document.execCommand = (command: string) => {
      w.__copyCommands?.push(command);
      if (command === "copy") {
        const active = document.activeElement as HTMLTextAreaElement | null;
        w.__copiedText = active && "value" in active ? active.value : "";
        return true;
      }
      return originalExec ? originalExec(command) : false;
    };
  });
  await page.goto("./");
  await startFree(page, "La forêt", "Facile");
  await completeGrid(page);
  const dialog = page.getByRole("dialog", { name: "Grille terminée" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Copier le résultat", exact: true }).click();
  await expect(dialog.locator('.mp-copy-status[role="status"]')).toHaveText("Résultat copié.");
  const copied = await page.evaluate(() => {
    const w = window as unknown as { __copyCommands?: string[]; __copiedText?: string };
    return { commands: w.__copyCommands ?? [], text: w.__copiedText ?? "" };
  });
  expect(copied.commands).toContain("copy");
  expect(copied.text).toContain("La forêt");
  expect(copied.text).toContain("Partie libre");
  await context.close();
});

test("la grille du jour propose de rejouer en entrainement sans changer les statistiques", async ({ page }) => {
  const tracker = await trackErrors(page);
  const grid = generateGrid(dailyThemeIndex(), dailyPuzzleId());
  await page.goto("./");
  await page.getByRole("button", { name: "Grille du jour" }).click();
  for (const placement of grid.placements) {
    await dragPlacement(page, placement);
    await page.waitForTimeout(60);
  }
  const dialog = page.getByRole("dialog", { name: "Grille terminée" });
  await expect(dialog).toBeVisible();
  const order = await dialog.locator(".mp-actions .mp-btn").evaluateAll((buttons) =>
    buttons.map((button) => button.textContent?.trim() ?? ""),
  );
  expect(order).toContain("Rejouer");
  expect(order.indexOf("Copier le résultat")).toBeGreaterThan(order.indexOf("Partie libre"));
  expect(order.indexOf("Rejouer")).toBeGreaterThan(order.indexOf("Copier le résultat"));
  expect(order[order.length - 1]).toBe("Menu");
  const before = await readGridLetters(page);
  await dialog.getByRole("button", { name: "Rejouer", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator(".mp-training")).toContainText("Entraînement");
  await expect(page.getByTestId("found-count")).toContainText("0 / 6");
  const after = await readGridLetters(page);
  expect(after).toBe(before);
  for (const placement of grid.placements) {
    await dragPlacement(page, placement);
    await page.waitForTimeout(60);
  }
  const replayDialog = page.getByRole("dialog", { name: "Grille terminée" });
  await expect(replayDialog).toBeVisible();
  await expect(replayDialog).toContainText("Entraînement");
  await expect(replayDialog.locator(".mp-actions").getByRole("button", { name: "Rejouer", exact: true })).toBeVisible();
  await replayDialog.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByText("Grilles terminées : 1")).toBeVisible();
  await expect(page.getByText("Mots trouvés : 6")).toBeVisible();
  await expect(page.getByText("Série : 1 jour", { exact: true })).toBeVisible();
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});
