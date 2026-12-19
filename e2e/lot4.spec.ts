import { expect, test, type Locator, type Page } from "@playwright/test";
import { trackErrors } from "./helpers";

async function setRangeValue(locator: Locator, value: string) {
  await locator.evaluate((node, next) => {
    const input = node as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    setter?.call(input, next);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
}

async function openSettings(page: Page) {
  await page.getByRole("button", { name: "Réglages", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Réglages" });
  await expect(dialog).toBeVisible();
  return dialog;
}

test("le dialogue Reglages presente les reglages audio et Echap rend le focus", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  const trigger = page.getByRole("button", { name: "Réglages", exact: true });
  await expect(trigger).toBeVisible();
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Réglages" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("aria-modal", "true");
  const labelledBy = await dialog.getAttribute("aria-labelledby");
  expect(labelledBy).toBeTruthy();
  await expect(page.locator(`#${labelledBy}`)).toHaveText("Réglages");

  const son = dialog.getByRole("button", { name: /^Son/ });
  const ambiance = dialog.getByRole("button", { name: /^Ambiance/ });
  await expect(son).toHaveAttribute("aria-pressed", "true");
  await expect(son).toContainText("Activé");
  await expect(ambiance).toHaveAttribute("aria-pressed", "true");
  await expect(ambiance).toContainText("Activé");

  const slider = dialog.getByRole("slider", { name: "Volume" });
  await expect(slider).toHaveAttribute("min", "0");
  await expect(slider).toHaveAttribute("max", "100");
  await expect(slider).toHaveAttribute("step", "5");
  await expect(slider).toHaveValue("60");
  await expect(dialog.getByText("Volume : 60 %")).toBeVisible();

  const focusInDialog = () =>
    page.evaluate(() => {
      const panel = document.querySelector('[role="dialog"]');
      return Boolean(panel && document.activeElement && panel.contains(document.activeElement));
    });
  expect(await focusInDialog()).toBe(true);
  for (let i = 0; i < 6; i += 1) {
    await page.keyboard.press("Tab");
    expect(await focusInDialog()).toBe(true);
  }
  for (let i = 0; i < 4; i += 1) {
    await page.keyboard.press("Shift+Tab");
    expect(await focusInDialog()).toBe(true);
  }

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("les reglages audio persistent apres rechargement", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  let dialog = await openSettings(page);
  const son = dialog.getByRole("button", { name: /^Son/ });
  const ambiance = dialog.getByRole("button", { name: /^Ambiance/ });
  await son.click();
  await expect(son).toHaveAttribute("aria-pressed", "false");
  await expect(son).toContainText("Désactivé");
  await ambiance.click();
  await expect(ambiance).toHaveAttribute("aria-pressed", "false");
  await expect(ambiance).toContainText("Désactivé");
  const slider = dialog.getByRole("slider", { name: "Volume" });
  await setRangeValue(slider, "30");
  await expect(dialog.getByText("Volume : 30 %")).toBeVisible();
  await dialog.getByRole("button", { name: "Fermer", exact: true }).click();
  await expect(dialog).toHaveCount(0);

  await page.reload();
  dialog = await openSettings(page);
  await expect(dialog.getByRole("button", { name: /^Son/ })).toHaveAttribute("aria-pressed", "false");
  await expect(dialog.getByRole("button", { name: /^Ambiance/ })).toHaveAttribute("aria-pressed", "false");
  await expect(dialog.getByRole("slider", { name: "Volume" })).toHaveValue("30");
  await expect(dialog.getByText("Volume : 30 %")).toBeVisible();
  await dialog.getByRole("button", { name: "Fermer", exact: true }).click();

  await expect(page.getByRole("button", { name: "Activer le son", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Activer le son", exact: true }).click();
  await expect(page.getByRole("button", { name: "Couper le son", exact: true })).toBeVisible();
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("le credit audio est visible et aucune requete audio ne part avant le premier geste", async ({ page }) => {
  const tracker = await trackErrors(page);
  const audioRequests: string[] = [];
  page.on("request", (request) => {
    const pathname = new URL(request.url()).pathname;
    if (pathname.includes("/audio/")) audioRequests.push(pathname);
  });
  await page.goto("./");
  await expect(
    page.getByText(
      "Sons synthétisés en Web Audio. Ambiances générées par IA et orchestrées localement.",
    ),
  ).toBeVisible();
  await page.waitForTimeout(300);
  expect(audioRequests).toEqual([]);
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("un geste debloque l ambiance locale et le changement de theme enchaine les MP3", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  const campagne = page.waitForResponse((response) =>
    new URL(response.url()).pathname.endsWith("/audio/campagne.mp3"),
  );
  await page.getByRole("button", { name: "Partie libre", exact: true }).click();
  const campagneResponse = await campagne;
  expect(campagneResponse.status()).toBe(200);
  const campagneUrl = new URL(campagneResponse.url());
  const allowedOrigin = new URL(page.url()).origin;
  expect(campagneUrl.origin).toBe(allowedOrigin);

  const maison = page.waitForResponse((response) =>
    new URL(response.url()).pathname.endsWith("/audio/maison.mp3"),
  );
  await page.locator(".mp-theme-card").filter({ hasText: "La brocante" }).click();
  const maisonResponse = await maison;
  expect(maisonResponse.status()).toBe(200);
  expect(new URL(maisonResponse.url()).origin).toBe(allowedOrigin);

  await page.getByRole("button", { name: "Jouer", exact: true }).click();
  await expect(page.locator(".mp-game-title p")).toContainText("La brocante");
  await expect(page.getByRole("button", { name: "Réglages", exact: true })).toBeVisible();
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("couper le son en jeu puis revenir au menu se fait sans erreur", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  const campagne = page.waitForResponse((response) =>
    new URL(response.url()).pathname.endsWith("/audio/campagne.mp3"),
  );
  await page.getByRole("button", { name: "Partie libre", exact: true }).click();
  await campagne;
  await page.getByRole("button", { name: "Jouer", exact: true }).click();
  await expect(page.locator(".mp-game-title p")).toContainText("Le potager");

  const dialog = await openSettings(page);
  const son = dialog.getByRole("button", { name: /^Son/ });
  await son.click();
  await expect(son).toHaveAttribute("aria-pressed", "false");
  await dialog.getByRole("button", { name: "Fermer", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Mots à Plumer" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Activer le son", exact: true })).toBeVisible();
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});
