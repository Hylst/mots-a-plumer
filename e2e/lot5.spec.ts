import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { completeGrid, startFree, trackErrors } from "./helpers";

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

test("le chrono masque par defaut s affiche a la demande et persiste", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await page.getByRole("button", { name: "Réglages", exact: true }).click();
  let dialog = page.getByRole("dialog", { name: "Réglages" });
  const initialToggle = dialog.getByRole("button", { name: /^Afficher le chrono/ });
  await expect(initialToggle).toHaveAttribute("aria-pressed", "false");
  await expect(initialToggle).toContainText("Désactivé");
  await dialog.getByRole("button", { name: "Fermer", exact: true }).click();
  await expect(dialog).toHaveCount(0);

  await startFree(page);
  await expect(page.locator(".mp-timer")).toHaveCount(0);
  await page.getByRole("button", { name: "Réglages", exact: true }).click();
  dialog = page.getByRole("dialog", { name: "Réglages" });
  const gameToggle = dialog.getByRole("button", { name: /^Afficher le chrono/ });
  await gameToggle.click();
  await expect(gameToggle).toHaveAttribute("aria-pressed", "true");
  await expect(gameToggle).toContainText("Activé");
  await dialog.getByRole("button", { name: "Fermer", exact: true }).click();
  await expect(dialog).toHaveCount(0);

  const timer = page.locator(".mp-timer");
  await expect(timer).toBeVisible();
  await expect(timer).toHaveText(/^Temps : \d+:\d{2}$/);
  const first = await timer.innerText();
  await expect.poll(() => timer.innerText(), { timeout: 5000 }).not.toBe(first);

  await page.reload();
  await page.getByRole("button", { name: "Réglages", exact: true }).click();
  dialog = page.getByRole("dialog", { name: "Réglages" });
  await expect(dialog.getByRole("button", { name: /^Afficher le chrono/ })).toHaveAttribute("aria-pressed", "true");
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("le temps de fin et le partage restent justes quand le chrono est masque", async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    viewport: { width: 1280, height: 900 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await context.newPage();
  const tracker = await trackErrors(page);
  await page.goto("./");
  await startFree(page, "Le potager", "Facile");
  await expect(page.locator(".mp-timer")).toHaveCount(0);
  await page.waitForTimeout(1200);
  await completeGrid(page);
  const dialog = page.getByRole("dialog", { name: "Grille terminée" });
  await expect(dialog).toBeVisible();
  const timeLine = dialog.locator(".mp-result-stats li").filter({ hasText: "Temps :" });
  await expect(timeLine).toHaveText(/^Temps : \d+:\d{2}$/);
  const time = (await timeLine.innerText()).replace("Temps : ", "");
  expect(time).not.toBe("0:00");
  await dialog.getByRole("button", { name: "Copier le résultat", exact: true }).click();
  await expect(dialog.locator('.mp-copy-status[role="status"]')).toHaveText("Résultat copié.");
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toContain(`Temps ${time}`);
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
  await context.close();
});

test("la reinitialisation des statistiques exige deux confirmations et garde les reglages", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await page.getByRole("button", { name: /^Grille du jour/ }).click();
  await completeGrid(page);
  const endDialog = page.getByRole("dialog", { name: "Grille terminée" });
  await expect(endDialog).toBeVisible();
  await endDialog.getByRole("button", { name: "Menu", exact: true }).click();
  const summary = page.locator(".mp-summary");
  await expect(summary).toContainText("Grilles terminées : 1");
  await expect(page.locator(".mp-week .mp-day.today")).toHaveAttribute("data-done", "true");
  await expect(page.locator(".mp-day-streak")).toContainText("Série : 1 jour");

  await page.getByRole("button", { name: "Réglages", exact: true }).click();
  let dialog = page.getByRole("dialog", { name: "Réglages" });
  await dialog.getByRole("button", { name: /^Son/ }).click();
  await dialog.getByRole("button", { name: /^Ambiance/ }).click();
  await dialog.getByRole("button", { name: /^Afficher le chrono/ }).click();
  await dialog.getByRole("button", { name: "Réinitialiser les statistiques", exact: true }).click();
  await expect(
    dialog.getByRole("button", { name: "Confirmer la réinitialisation", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(summary).toContainText("Grilles terminées : 1");

  await page.getByRole("button", { name: "Réglages", exact: true }).click();
  dialog = page.getByRole("dialog", { name: "Réglages" });
  await dialog.getByRole("button", { name: "Réinitialiser les statistiques", exact: true }).click();
  await dialog.getByRole("button", { name: "Annuler", exact: true }).click();
  await expect(dialog.getByRole("button", { name: "Réinitialiser les statistiques", exact: true })).toBeVisible();
  await expect(summary).toContainText("Grilles terminées : 1");
  await dialog.getByRole("button", { name: "Réinitialiser les statistiques", exact: true }).click();
  await dialog.getByRole("button", { name: "Confirmer la réinitialisation", exact: true }).click();
  await expect(
    dialog.getByRole("button", { name: "Effacer définitivement les statistiques", exact: true }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Annuler", exact: true }).click();
  await expect(dialog.getByRole("button", { name: "Réinitialiser les statistiques", exact: true })).toBeVisible();
  await expect(summary).toContainText("Grilles terminées : 1");

  await dialog.getByRole("button", { name: "Réinitialiser les statistiques", exact: true }).click();
  await dialog.getByRole("button", { name: "Confirmer la réinitialisation", exact: true }).click();
  await dialog.getByRole("button", { name: "Effacer définitivement les statistiques", exact: true }).click();
  const status = dialog.locator('.mp-settings-status[role="status"]');
  await expect(status).toHaveText("Statistiques réinitialisées.");
  await expect(status).toHaveAttribute("aria-live", "polite");
  await expect(dialog.getByRole("button", { name: /^Son/ })).toHaveAttribute("aria-pressed", "false");
  await expect(dialog.getByRole("button", { name: /^Ambiance/ })).toHaveAttribute("aria-pressed", "false");
  await expect(dialog.getByRole("button", { name: /^Afficher le chrono/ })).toHaveAttribute("aria-pressed", "true");
  await dialog.getByRole("button", { name: "Fermer", exact: true }).click();
  await expect(dialog).toHaveCount(0);

  await expect(summary).toContainText("Grilles terminées : 0");
  await expect(summary).toContainText("Mots trouvés : 0");
  await expect(summary).toContainText("Meilleure série : 0 jour");
  await expect(summary).toContainText("Trophées : 0 / 10");
  await expect(page.locator(".mp-day-streak")).toContainText("Série : 0 jour");
  await expect(page.locator(".mp-week .mp-day.today")).toHaveAttribute("data-done", "false");
  await expect(page.locator(".mp-trophy.unlocked")).toHaveCount(0);
  await expect(page.locator(".mp-trophy.locked")).toHaveCount(10);

  await page.reload();
  await expect(page.locator(".mp-summary")).toContainText("Grilles terminées : 0");
  await page.getByRole("button", { name: "Réglages", exact: true }).click();
  const reloaded = page.getByRole("dialog", { name: "Réglages" });
  await expect(reloaded.getByRole("button", { name: /^Son/ })).toHaveAttribute("aria-pressed", "false");
  await expect(reloaded.getByRole("button", { name: /^Ambiance/ })).toHaveAttribute("aria-pressed", "false");
  await expect(reloaded.getByRole("button", { name: /^Afficher le chrono/ })).toHaveAttribute("aria-pressed", "true");
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("l ecran statistiques s ouvre au clavier, revient au menu et ne deborde pas a 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const tracker = await trackErrors(page);
  await page.goto("./");
  const trigger = page.locator(".mp-menu-tools").getByRole("button", { name: "Statistiques", exact: true });
  await expect(trigger).toBeVisible();
  await trigger.click();
  await expect(page.getByRole("heading", { level: 1, name: "Statistiques" })).toBeVisible();
  const screen = page.locator(".mp-stats-screen");
  await expect(screen.getByRole("button", { name: "Retour", exact: true })).toBeFocused();
  for (const line of [
    "Grilles terminées : 0",
    "Mots trouvés : 0",
    "Série en cours : 0 jour",
    "Meilleure série : 0 jour",
    "Indices utilisés : 0",
    "Erreurs commises : 0",
  ]) {
    await expect(screen).toContainText(line);
  }
  await expect(screen.locator(".mp-week .mp-day")).toHaveCount(7);
  await expect(screen.locator(".mp-stats-theme")).toHaveCount(12);
  await expect(screen.locator(".mp-trophy")).toHaveCount(10);
  await expect(screen.locator(".mp-trophy.unlocked")).toHaveCount(0);
  const firstTrophy = screen.locator('.mp-trophy[data-achievement="first-grid"]');
  await expect(firstTrophy).toContainText("Verrouillé");
  await expect(firstTrophy).toContainText("0 / 1");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBe(true);
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { level: 1, name: "Mots à Plumer" })).toBeVisible();
  await expect(trigger).toBeFocused();

  await trigger.click();
  await page.getByRole("button", { name: "Ouvrir le carnet de mots", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Carnet de mots" })).toBeVisible();
  await page.getByRole("button", { name: "Retour", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Statistiques" })).toBeVisible();
  await page.getByRole("button", { name: "Retour", exact: true }).click();
  await expect(trigger).toBeFocused();
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("l ecran statistiques reflete une partie jouee et l avancement des trophees", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await startFree(page, "Le potager", "Facile");
  await completeGrid(page);
  const endDialog = page.getByRole("dialog", { name: "Grille terminée" });
  await expect(endDialog).toBeVisible();
  await endDialog.getByRole("button", { name: "Menu", exact: true }).click();
  await page.locator(".mp-menu-tools").getByRole("button", { name: "Statistiques", exact: true }).click();
  const screen = page.locator(".mp-stats-screen");
  await expect(page.getByRole("heading", { level: 1, name: "Statistiques" })).toBeVisible();
  for (const line of [
    "Grilles terminées : 1",
    "Mots trouvés : 6",
    "Indices utilisés : 0",
    "Erreurs commises : 0",
    "Série en cours : 0 jour",
    "Meilleure série : 0 jour",
  ]) {
    await expect(screen).toContainText(line);
  }
  const potager = screen.locator('.mp-stats-theme[data-theme="potager"]');
  await expect(potager).toContainText("6 / 10 mots");
  await expect(potager).toContainText("Grilles terminées : 1");
  await expect(potager.locator('[data-difficulty="easy"]')).toHaveAttribute("data-done", "true");
  await expect(potager.locator('[data-difficulty="easy"]')).not.toContainText("Pas encore terminé");
  await expect(potager.locator('[data-difficulty="medium"]')).toHaveAttribute("data-done", "false");
  await expect(potager.locator('[data-difficulty="medium"]')).toContainText("Pas encore terminé");
  await expect(potager.locator('[data-difficulty="hard"]')).toContainText("Pas encore terminé");

  const firstTrophy = screen.locator('.mp-trophy[data-achievement="first-grid"]');
  await expect(firstTrophy).toHaveAttribute("data-unlocked", "true");
  await expect(firstTrophy).toContainText("Obtenu");
  await expect(firstTrophy).toContainText("1 / 1");
  const tenTrophy = screen.locator('.mp-trophy[data-achievement="grids-10"]');
  await expect(tenTrophy).toHaveAttribute("data-unlocked", "false");
  await expect(tenTrophy).toContainText("Verrouillé");
  await expect(tenTrophy).toContainText("1 / 10");
  await expect(screen.locator(".mp-trophy.unlocked")).toHaveCount(3);
  const bars = await screen
    .locator(".mp-trophy-progress-bar")
    .evaluateAll((nodes) => nodes.map((node) => (node as HTMLElement).style.width));
  expect(bars).toContain("100%");
  expect(bars).toContain("10%");
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("les raccourcis clavier sont listes dans la fenetre d aide", async ({ page }) => {
  await page.goto("./");
  await page.locator(".mp-menu-tools").getByRole("button", { name: "Aide", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Aide" });
  await expect(dialog).toBeVisible();
  const text = await dialog.innerText();
  expect(text).toContain("Flèches : déplacer le focus dans la grille, bordures comprises.");
  expect(text).toContain("Entrée ou Espace : sélectionner la case sous le focus.");
  expect(text).toContain("H : demander un indice quand le focus est dans la grille.");
  expect(text).toContain("Échap : annuler la sélection en cours ou fermer un dialogue.");
});

test("la grille repond aux fleches bornees, Espace, Entree, Echap et H pour l indice", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  await startFree(page, "Le potager", "Facile");
  const size = Number(await page.locator(".mp-grid").getAttribute("data-size"));
  expect(size).toBeGreaterThan(1);
  const cell = (r: number, c: number) => page.locator(`.mp-cell[data-row="${r}"][data-col="${c}"]`);
  const hintButton = page.locator(".mp-game-info").getByRole("button", { name: /^Indice/ });
  await expect(hintButton).toContainText("Indice (3)");

  await cell(0, 0).focus();
  await page.keyboard.press("ArrowUp");
  await expect(cell(0, 0)).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(cell(0, 0)).toBeFocused();
  for (let i = 0; i < size + 1; i += 1) await page.keyboard.press("ArrowDown");
  await expect(cell(size - 1, 0)).toBeFocused();
  for (let i = 0; i < size + 1; i += 1) await page.keyboard.press("ArrowRight");
  await expect(cell(size - 1, size - 1)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(cell(size - 1, size - 1)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(cell(size - 1, size - 1)).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(cell(size - 1, size - 2)).toBeFocused();

  await cell(0, 0).focus();
  await page.keyboard.press("Space");
  await expect(cell(0, 0)).toHaveClass(/pending/);
  await page.keyboard.press("Escape");
  await expect(page.locator(".mp-cell.pending")).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect(cell(0, 0)).toHaveClass(/pending/);
  await page.keyboard.press("Escape");
  await expect(page.locator(".mp-cell.pending")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1, name: "Mots à Plumer" })).toBeVisible();

  await cell(0, 0).focus();
  await page.keyboard.press("h");
  await expect(hintButton).toContainText("Indice (2)");
  await expect(page.locator(".mp-message")).toContainText("Indice : le mot commence en ligne");
  await expect(page.locator(".mp-cell.hint")).toHaveCount(1);
  await page.keyboard.press("Shift+H");
  await expect(hintButton).toContainText("Indice (1)");

  const settingsTrigger = page.locator(".mp-game").getByRole("button", { name: "Réglages", exact: true });
  await settingsTrigger.click();
  const settings = page.getByRole("dialog", { name: "Réglages" });
  await expect(settings).toBeVisible();
  await page.keyboard.press("h");
  await page.keyboard.press("Escape");
  await expect(settings).toHaveCount(0);
  await expect(settingsTrigger).toBeFocused();
  await expect(hintButton).toContainText("Indice (1)");

  await page.locator(".mp-game-head").getByRole("button", { name: "Menu", exact: true }).focus();
  await page.keyboard.press("h");
  await expect(hintButton).toContainText("Indice (1)");
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});

test("Echap dans le carnet de mots revient au menu sur le bouton Carnet de mots", async ({ page }) => {
  const tracker = await trackErrors(page);
  await page.goto("./");
  const trigger = page.getByRole("button", { name: "Carnet de mots", exact: true });
  await trigger.click();
  await expect(page.getByRole("heading", { level: 1, name: "Carnet de mots" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { level: 1, name: "Mots à Plumer" })).toBeVisible();
  await expect(trigger).toBeFocused();
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
});
