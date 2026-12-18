import { test, type Page } from "@playwright/test";
import { generateGrid } from "../src/game/grid";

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

export async function completeGrid(page: Page) {
  const grid = generateGrid(0, "free-0");
  for (const placement of grid.placements) {
    await dragCells(page, placement.cells);
    await page.waitForTimeout(80);
  }
  return grid;
}
