import { expect, test, type Page } from "@playwright/test";
import { startFree, trackErrors } from "./helpers";

async function focusInDialog(page: Page) {
  return page.evaluate(() => {
    const panel = document.querySelector('[role="dialog"]');
    return Boolean(panel && document.activeElement && panel.contains(document.activeElement));
  });
}

test("la fenetre d aide s ouvre depuis le menu, liste les regles et piege le focus", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  const trigger = page.locator(".mp-menu-tools").getByRole("button", { name: "Aide", exact: true });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Aide" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("aria-modal", "true");
  expect(await page.locator(".mp-menu").evaluate((node) => node.hasAttribute("inert"))).toBe(true);
  expect(await focusInDialog(page)).toBe(true);
  for (let i = 0; i < 4; i += 1) {
    await page.keyboard.press("Tab");
    expect(await focusInDialog(page)).toBe(true);
  }
  await page.keyboard.press("Shift+Tab");
  expect(await focusInDialog(page)).toBe(true);

  for (const heading of [
    "Règles du jeu",
    "Gestes",
    "Étoiles et indices",
    "Grille du jour et série",
    "Carnet de mots",
    "Raccourcis clavier",
    "Crédits",
  ]) {
    await expect(dialog.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  }
  const text = await dialog.innerText();
  expect(text).toContain("Glisser du doigt");
  expect(text).toContain("Tap-tap");
  expect(text).toContain("3 étoiles : aucun indice et aucune erreur.");
  expect(text).toContain("2 étoiles : au plus un indice et deux erreurs.");
  expect(text).toContain("1 étoile : sinon.");
  expect(text).toContain("une seule fois par date");
  expect(text).toContain("entraînement");
  expect(text).toContain("cent vingt définitions");
  expect(text).toContain("Geoffroy Streit (Hylst)");
  expect(text).toContain("assistance d'une IA");
  expect(text).toContain("Graphismes et illustrations générés par IA");
  expect(text).toContain("Sons synthétisés en Web Audio. Ambiances générées par IA et orchestrées localement.");
  expect(text).toContain("AGPL-3.0-or-later");

  const gallery = dialog.locator(".mp-help-gallery img");
  await expect(gallery).toHaveCount(12);
  await expect
    .poll(() => gallery.evaluateAll((images) => images.every((image) => (image as HTMLImageElement).naturalWidth > 0)))
    .toBe(true);
  const alts = await gallery.evaluateAll((images) => images.map((image) => image.getAttribute("alt") ?? ""));
  expect(alts).toContain("Le potager");
  expect(alts).toContain("La musique");

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("la fenetre d aide s ouvre depuis l ecran de jeu et Echap rend le focus", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await startFree(page);
  const trigger = page.locator(".mp-game-head").getByRole("button", { name: "Aide", exact: true });
  await expect(trigger).toBeVisible();
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Aide" });
  await expect(dialog).toBeVisible();
  expect(await page.locator(".mp-game-head").evaluate((node) => node.hasAttribute("inert"))).toBe(true);
  expect(await page.locator(".mp-play").evaluate((node) => node.hasAttribute("inert"))).toBe(true);
  expect(await focusInDialog(page)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  expect(await page.locator(".mp-play").evaluate((node) => node.hasAttribute("inert"))).toBe(false);
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});
