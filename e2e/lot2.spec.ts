import { expect, test } from "@playwright/test";
import { THEMES, definitionOf } from "../src/game/content";
import { dragPlacement, completeGrid, findPlacementsInDom, startFree, trackErrors } from "./helpers";

test("la definition s'affiche quand un mot est trouve", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await startFree(page, "Le potager", "Moyen");
  const placement = (await findPlacementsInDom(page))[0];
  const theme = THEMES.find((item) => item.title === "Le potager");
  if (!theme) throw new Error("theme absent");
  const definition = definitionOf(theme, placement.word);
  expect(definition.length).toBeGreaterThan(0);
  await dragPlacement(page, placement);
  await expect(page.locator(".mp-message")).toContainText(`Mot trouvé : ${placement.word}. ${definition}`);
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("le carnet de mots affiche les definitions decouvertes et persiste", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await startFree(page, "Le potager", "Moyen");
  const placements = await findPlacementsInDom(page);
  const placement = placements[0];
  const theme = THEMES.find((item) => item.title === "Le potager");
  if (!theme) throw new Error("theme absent");
  const definition = definitionOf(theme, placement.word);
  const otherWord = theme.words.find(
    (word) => word !== placement.word && !placements.some((item) => item.word === word),
  );
  if (!otherWord) throw new Error("mot non trouve absent");
  const otherDefinition = definitionOf(theme, otherWord);
  await dragPlacement(page, placement);
  await expect(page.locator(".mp-message")).toContainText(definition);
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("button", { name: "Carnet de mots", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Carnet de mots" })).toBeVisible();
  await expect(page.getByTestId("wordbook-total")).toHaveText("1 mot découvert sur 120");
  const entry = page.locator(`.mp-wordbook-entry[data-word="${placement.word}"]`);
  await expect(entry).toContainText(placement.word);
  await expect(entry).toContainText(definition);
  await expect(page.locator(".mp-wordbook").getByText(otherDefinition)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Retour", exact: true })).toBeFocused();
  await page.reload();
  await page.getByRole("button", { name: "Carnet de mots", exact: true }).click();
  await expect(page.locator(`.mp-wordbook-entry[data-word="${placement.word}"]`)).toContainText(definition);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { level: 1, name: "Mots à Plumer" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Carnet de mots", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Carnet de mots", exact: true }).click();
  await page.getByRole("button", { name: "Retour", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Mots à Plumer" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Carnet de mots", exact: true })).toBeFocused();
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("le carnet s'ouvre depuis la fin de grille et le retour restitue le dialogue", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await startFree(page, "Le potager", "Moyen");
  const placements = await completeGrid(page);
  const dialog = page.getByRole("dialog", { name: "Grille terminée" });
  await expect(dialog).toBeVisible();
  const theme = THEMES.find((item) => item.title === "Le potager");
  if (!theme) throw new Error("theme absent");
  await dialog.getByRole("button", { name: "Carnet de mots", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Carnet de mots" })).toBeVisible();
  for (const placement of placements) {
    const entry = page.locator(`.mp-wordbook-entry[data-word="${placement.word}"]`);
    await expect(entry).toContainText(placement.word);
    await expect(entry).toContainText(definitionOf(theme, placement.word));
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Grille suivante", exact: true })).toBeFocused();
  await dialog.getByRole("button", { name: "Carnet de mots", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Carnet de mots" })).toBeVisible();
  await page.getByRole("button", { name: "Retour", exact: true }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Grille suivante", exact: true })).toBeFocused();
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});
