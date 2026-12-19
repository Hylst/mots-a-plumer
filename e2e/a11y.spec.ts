import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { chooseThemeAndPlay, completeGrid, openFreePicker, startFree, trackErrors } from "./helpers";

const VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1440, height: 900 },
];

test("le dialogue de fin piege le focus et Echap revient au menu", async ({ page }) => {
  await page.goto("./");
  await startFree(page);
  await completeGrid(page);
  const dialog = page.getByRole("dialog", { name: "Grille terminée" });
  await expect(dialog).toBeVisible();
  expect(await page.locator(".mp-play").evaluate((node) => node.hasAttribute("inert"))).toBe(true);
  const focusInDialog = () =>
    page.evaluate(() => {
      const panel = document.querySelector('[role="dialog"]');
      return Boolean(panel && document.activeElement && panel.contains(document.activeElement));
    });
  expect(await focusInDialog()).toBe(true);
  const primary = dialog.getByRole("button", { name: "Grille suivante" });
  await expect(primary).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("button", { name: "Menu" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(primary).toBeFocused();
  for (let i = 0; i < 4; i += 1) {
    await page.keyboard.press("Tab");
    expect(await focusInDialog()).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Mots à Plumer" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Grille du jour" })).toBeFocused();
});

for (const viewport of VIEWPORTS) {
  test.describe(`axe ${viewport.width} x ${viewport.height}`, () => {
    test.use({ viewport });
    test("aucune violation sur le menu, la partie et le dialogue", async ({ page }) => {
      const tracker = await trackErrors(page);
      await page.goto("./");
      const menu = await new AxeBuilder({ page }).analyze();
      expect(menu.violations).toEqual([]);
      await page.getByRole("button", { name: "Réglages", exact: true }).click();
      await expect(page.getByRole("dialog", { name: "Réglages" })).toBeVisible();
      const settings = await new AxeBuilder({ page }).analyze();
      expect(settings.violations).toEqual([]);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: "Réglages" })).toHaveCount(0);
      await page.getByRole("button", { name: "Carnet de mots", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Carnet de mots" })).toBeVisible();
      const emptyWordbook = await new AxeBuilder({ page }).analyze();
      expect(emptyWordbook.violations).toEqual([]);
      await page.getByRole("button", { name: "Retour", exact: true }).click();
      await openFreePicker(page);
      const picker = await new AxeBuilder({ page }).analyze();
      expect(picker.violations).toEqual([]);
      await chooseThemeAndPlay(page, "Le potager", "Moyen");
      await page.getByRole("button", { name: /^Indice/ }).click();
      await expect(page.locator(".mp-cell.hint")).toHaveCount(1);
      const game = await new AxeBuilder({ page }).analyze();
      expect(game.violations).toEqual([]);
      await completeGrid(page);
      await expect(page.getByRole("dialog", { name: "Grille terminée" })).toBeVisible();
      const dialog = await new AxeBuilder({ page }).analyze();
      expect(dialog.violations).toEqual([]);
      await page.getByRole("dialog", { name: "Grille terminée" }).getByRole("button", { name: "Carnet de mots", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Carnet de mots" })).toBeVisible();
      const filledWordbook = await new AxeBuilder({ page }).analyze();
      expect(filledWordbook.violations).toEqual([]);
      await page.getByRole("button", { name: "Retour", exact: true }).click();
      await expect(page.getByRole("dialog", { name: "Grille terminée" })).toBeVisible();
      await page.getByRole("dialog", { name: "Grille terminée" }).getByRole("button", { name: "Menu" }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Mots à Plumer" })).toBeVisible();
      expect(tracker.errors).toEqual([]);
      expect(tracker.external).toEqual([]);
    });
  });
}
