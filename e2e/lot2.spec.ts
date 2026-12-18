import { expect, test } from "@playwright/test";
import { THEMES, definitionOf } from "../src/game/content";
import { dragPlacement, findPlacementsInDom, startFree, trackErrors } from "./helpers";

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
