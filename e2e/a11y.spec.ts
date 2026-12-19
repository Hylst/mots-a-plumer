import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  chooseThemeAndPlay,
  completeGrid,
  dragPlacement,
  findPlacementsInDom,
  openFreePicker,
  startFree,
  trackErrors,
} from "./helpers";

const VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1440, height: 900 },
];

const COMPACT_VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 844, height: 390 },
];

async function expectAxeClean(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).analyze();
  const summary = results.violations.map(
    (violation) =>
      `${violation.id} [${violation.impact}] ${violation.nodes
        .map((node) => node.target.join(" "))
        .join(" | ")}`,
  );
  expect(summary, `${label} : ${summary.join(" ; ")}`).toEqual([]);
}

async function checkAccessibleNames(page: Page, label: string) {
  const missing = await page.evaluate(() => {
    const visible = (element: HTMLElement) => {
      const style = getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden") return false;
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };
    const nameOf = (element: HTMLElement) => {
      const labelledby = element.getAttribute("aria-labelledby");
      if (labelledby) {
        return labelledby
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent ?? "")
          .join(" ")
          .trim();
      }
      const aria = element.getAttribute("aria-label");
      if (aria && aria.trim()) return aria.trim();
      if (element instanceof HTMLInputElement) {
        const fromLabels = Array.from(element.labels ?? [])
          .map((item) => item.textContent ?? "")
          .join(" ")
          .trim();
        if (fromLabels) return fromLabels;
      }
      return (element.textContent ?? "").trim() || element.getAttribute("title")?.trim() || "";
    };
    return Array.from(
      document.querySelectorAll<HTMLElement>(
        'button, input:not([type="hidden"]), [role="button"], [role="slider"], a[href]',
      ),
    )
      .filter((element) => visible(element) && !element.closest("[inert]"))
      .map((element) => ({ name: nameOf(element), html: element.outerHTML.slice(0, 140) }))
      .filter((item) => !item.name);
  });
  expect(missing, `${label} : controles sans nom accessible`).toEqual([]);
}

async function checkPressedStates(page: Page, label: string) {
  const problems = await page.evaluate(() => {
    const visible = (element: HTMLElement) => {
      const style = getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden") return false;
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };
    const issues: string[] = [];
    const pressed = Array.from(document.querySelectorAll<HTMLElement>("[aria-pressed]")).filter(
      (element) => visible(element) && !element.closest("[inert]"),
    );
    for (const element of pressed) {
      const state = element.getAttribute("aria-pressed");
      const text = (element.textContent ?? "").trim();
      if (/Activé|Désactivé/.test(text)) {
        if (state === "true" && (!text.includes("Activé") || text.includes("Désactivé"))) {
          issues.push(`${text} : aria-pressed=true sans etat visible coherent`);
        }
        if (state === "false" && (!text.includes("Désactivé") || text.includes("Activé"))) {
          issues.push(`${text} : aria-pressed=false sans etat visible coherent`);
        }
        continue;
      }
      const group = element.parentElement;
      const sibling = group
        ? Array.from(group.querySelectorAll<HTMLElement>("[aria-pressed]")).find(
            (other) => other !== element && other.getAttribute("aria-pressed") !== state,
          )
        : undefined;
      if (!sibling) {
        issues.push(`${(element.getAttribute("aria-label") ?? text).slice(0, 40)} : etat non verifiable`);
        continue;
      }
      const own = getComputedStyle(element);
      const other = getComputedStyle(sibling);
      const different =
        own.backgroundColor !== other.backgroundColor ||
        own.boxShadow !== other.boxShadow ||
        own.borderTopColor !== other.borderTopColor ||
        own.color !== other.color;
      if (!different) {
        issues.push(`${(element.getAttribute("aria-label") ?? text).slice(0, 40)} : aria-pressed=${state} sans etat visuel distinct`);
      }
    }
    return issues;
  });
  expect(problems, `${label} : etats aria-pressed`).toEqual([]);
}

async function checkTouchTargets(page: Page, label: string) {
  const small = await page.evaluate(() => {
    const visible = (element: HTMLElement) => {
      const style = getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden") return false;
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };
    return Array.from(document.querySelectorAll<HTMLElement>('button, input[type="range"]'))
      .filter((element) => visible(element) && !element.closest("[inert]"))
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          label: (element.getAttribute("aria-label") ?? element.textContent ?? "").trim().slice(0, 40),
          cls: typeof element.className === "string" ? element.className : "",
          width: Math.round(rect.width * 10) / 10,
          height: Math.round(rect.height * 10) / 10,
        };
      })
      .filter((item) => item.width < 43.9 || item.height < 43.9);
  });
  expect(small, `${label} : cibles tactiles sous 44 px`).toEqual([]);
}

async function expectAccessibleControls(page: Page, label: string) {
  await checkAccessibleNames(page, label);
  await checkPressedStates(page, label);
  await checkTouchTargets(page, label);
}

async function markTabbables(page: Page) {
  return page.evaluate(() => {
    const selector =
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const items = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter((element) => {
      if (element.closest("[inert]")) return false;
      const style = getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden") return false;
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && element.tabIndex >= 0;
    });
    items.forEach((element, index) => element.setAttribute("data-a11y-tab", String(index)));
    return items.length;
  });
}

async function expectKeyboardTraversal(page: Page, label: string) {
  const count = await markTabbables(page);
  expect(count, `${label} : aucun controle focalisable`).toBeGreaterThan(0);
  const reached = new Set<string>();
  for (let index = 0; index < count + 1; index += 1) {
    await page.keyboard.press("Tab");
    const state = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement | null;
      if (!element || element === document.body) return { body: true, id: null };
      return { body: false, id: element.getAttribute("data-a11y-tab") };
    });
    if (state.body) continue;
    await expectVisibleFocus(page, `${label} tab ${index + 1}`);
    if (state.id !== null) reached.add(state.id);
  }
  expect(reached.size, `${label} : controles non atteints au clavier`).toBe(count);
}

async function expectVisibleFocus(page: Page, label: string) {
  const info = await page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    if (!element) return null;
    const style = getComputedStyle(element);
    return {
      tag: element.tagName,
      cls: typeof element.className === "string" ? element.className : "",
      label: (element.getAttribute("aria-label") ?? element.textContent ?? "").trim().slice(0, 40),
      focusVisible: element.matches(":focus-visible"),
      outlineStyle: style.outlineStyle,
      outlineWidth: parseFloat(style.outlineWidth) || 0,
      boxShadow: style.boxShadow,
    };
  });
  expect(info, `${label} : aucun element focalise`).not.toBeNull();
  const ok =
    info!.focusVisible &&
    ((info!.outlineStyle !== "none" && info!.outlineWidth >= 2) ||
      (info!.boxShadow !== "none" && info!.boxShadow !== ""));
  expect(ok, `${label} : focus peu visible ${JSON.stringify(info)}`).toBe(true);
}

async function expectNoLayoutLoss(page: Page, label: string) {
  const report = await page.evaluate(() => {
    const root = document.documentElement;
    const horizontalOverflow = root.scrollWidth > window.innerWidth + 1;
    const clipped: string[] = [];
    for (const element of Array.from(document.querySelectorAll<HTMLElement>("body *"))) {
      if (element.closest('[aria-hidden="true"]')) continue;
      const style = getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const rect = element.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      const clipX = style.overflowX === "hidden" || style.overflowX === "clip";
      const clipY = style.overflowY === "hidden" || style.overflowY === "clip";
      const name = `${element.tagName.toLowerCase()}.${typeof element.className === "string" ? element.className : ""}`;
      if (clipX && element.scrollWidth > element.clientWidth + 2) {
        clipped.push(`x:${name}:${element.scrollWidth}>${element.clientWidth}`);
      }
      if (clipY && element.scrollHeight > element.clientHeight + 2) {
        clipped.push(`y:${name}:${element.scrollHeight}>${element.clientHeight}`);
      }
    }
    const offscreen = Array.from(document.querySelectorAll<HTMLElement>("button, input"))
      .filter((element) => {
        if (element.closest("[inert]")) return false;
        const style = getComputedStyle(element);
        if (style.display === "none" || style.visibility === "hidden") return false;
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && (rect.right > window.innerWidth + 1 || rect.left < -1);
      })
      .map((element) => `${typeof element.className === "string" ? element.className : ""}:${(element.textContent ?? "").trim().slice(0, 24)}`);
    return { horizontalOverflow, clipped, offscreen };
  });
  expect(report.horizontalOverflow, `${label} : debordement horizontal`).toBe(false);
  expect(report.clipped, `${label} : contenu tronque`).toEqual([]);
  expect(report.offscreen, `${label} : controles hors ecran`).toEqual([]);
}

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
    test("aucune violation sur tous les ecrans et dialogues", async ({ page }) => {
      const tracker = await trackErrors(page);
      await page.goto("./");
      await expectAxeClean(page, "menu");

      await page.locator(".mp-menu-tools").getByRole("button", { name: "Aide", exact: true }).click();
      await expect(page.getByRole("dialog", { name: "Aide" })).toBeVisible();
      await expectAxeClean(page, "aide");
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: "Aide" })).toHaveCount(0);

      await page.getByRole("button", { name: "Réglages", exact: true }).click();
      const settings = page.getByRole("dialog", { name: "Réglages" });
      await expect(settings).toBeVisible();
      await expectAxeClean(page, "reglages");
      await settings.getByRole("button", { name: "Réinitialiser les statistiques", exact: true }).click();
      await expect(
        settings.getByRole("button", { name: "Confirmer la réinitialisation", exact: true }),
      ).toBeVisible();
      await expectAxeClean(page, "confirmation 1");
      await settings.getByRole("button", { name: "Confirmer la réinitialisation", exact: true }).click();
      await expect(
        settings.getByRole("button", { name: "Effacer définitivement les statistiques", exact: true }),
      ).toBeVisible();
      await expectAxeClean(page, "confirmation 2");
      await settings.getByRole("button", { name: "Annuler", exact: true }).click();
      await page.keyboard.press("Escape");
      await expect(settings).toHaveCount(0);

      await page.getByRole("button", { name: "Carnet de mots", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Carnet de mots" })).toBeVisible();
      await expectAxeClean(page, "carnet vide");
      await page.getByRole("button", { name: "Retour", exact: true }).click();

      await page.locator(".mp-menu-tools").getByRole("button", { name: "Statistiques", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Statistiques" })).toBeVisible();
      await expectAxeClean(page, "statistiques");
      await page.getByRole("button", { name: "Retour", exact: true }).click();

      await openFreePicker(page);
      await expectAxeClean(page, "choix des themes");
      await chooseThemeAndPlay(page, "Le potager", "Moyen");

      await page.locator(".mp-game-info").getByRole("button", { name: "Réglages", exact: true }).click();
      const gameSettings = page.getByRole("dialog", { name: "Réglages" });
      const timerToggle = gameSettings.getByRole("button", { name: /^Afficher le chrono/ });
      if ((await timerToggle.getAttribute("aria-pressed")) !== "true") {
        await timerToggle.click();
      }
      await expect(gameSettings).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(gameSettings).toHaveCount(0);
      await page.getByRole("button", { name: /^Indice/ }).click();
      await expect(page.locator(".mp-cell.hint")).toHaveCount(1);
      await expect(page.locator(".mp-timer")).toBeVisible();
      await expect(page.locator(".mp-timer")).toHaveText(/^Temps : \d+:\d{2}$/);
      await expectAxeClean(page, "partie avec indice et chrono");

      await completeGrid(page);
      const freeEnd = page.getByRole("dialog", { name: "Grille terminée" });
      await expect(freeEnd).toBeVisible();
      await expect(freeEnd.getByRole("button", { name: "Grille suivante", exact: true })).toBeVisible();
      await expectAxeClean(page, "fin partie libre");
      await freeEnd.getByRole("button", { name: "Menu", exact: true }).click();

      await page.getByRole("button", { name: "Carnet de mots", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Carnet de mots" })).toBeVisible();
      await expectAxeClean(page, "carnet rempli");
      await page.getByRole("button", { name: "Retour", exact: true }).click();

      await page.getByRole("button", { name: /^Grille du jour/ }).click();
      await expect(page.locator(".mp-grid")).toBeVisible();
      await completeGrid(page);
      const dailyEnd = page.getByRole("dialog", { name: "Grille terminée" });
      await expect(dailyEnd).toBeVisible();
      await expect(dailyEnd.getByRole("button", { name: "Rejouer", exact: true })).toBeVisible();
      await expectAxeClean(page, "fin grille du jour");
      await dailyEnd.getByRole("button", { name: "Menu", exact: true }).click();

      await page.locator(".mp-menu-tools").getByRole("button", { name: "Statistiques", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Statistiques" })).toBeVisible();
      await expectAxeClean(page, "statistiques remplies");
      await page.getByRole("button", { name: "Retour", exact: true }).click();

      expect(tracker.errors).toEqual([]);
      expect(tracker.external).toEqual([]);
    });
  });
}

for (const viewport of COMPACT_VIEWPORTS) {
  test.describe(`controles ${viewport.width} x ${viewport.height}`, () => {
    test.use({ viewport });
    test("noms accessibles, etats visibles et cibles tactiles", async ({ page }) => {
      const tracker = await trackErrors(page);
      await page.goto("./");
      await expectAccessibleControls(page, "menu");

      await page.locator(".mp-menu-tools").getByRole("button", { name: "Aide", exact: true }).click();
      const help = page.getByRole("dialog", { name: "Aide" });
      await expect(help).toBeVisible();
      await expectAccessibleControls(page, "aide");
      await page.keyboard.press("Escape");

      await page.getByRole("button", { name: "Réglages", exact: true }).click();
      const settings = page.getByRole("dialog", { name: "Réglages" });
      await expect(settings).toBeVisible();
      await expectAccessibleControls(page, "reglages");
      const son = settings.getByRole("button", { name: /^Son/ });
      await son.click();
      await expect(son).toHaveAttribute("aria-pressed", "false");
      await expect(son).toContainText("Désactivé");
      await expectAccessibleControls(page, "reglages apres bascule");
      await settings.getByRole("button", { name: "Réinitialiser les statistiques", exact: true }).click();
      await expectAccessibleControls(page, "confirmation 1");
      await settings.getByRole("button", { name: "Confirmer la réinitialisation", exact: true }).click();
      await expectAccessibleControls(page, "confirmation 2");
      await settings.getByRole("button", { name: "Annuler", exact: true }).click();
      await page.keyboard.press("Escape");
      await expect(settings).toHaveCount(0);

      await page.locator(".mp-menu-tools").getByRole("button", { name: "Statistiques", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Statistiques" })).toBeVisible();
      await expectAccessibleControls(page, "statistiques");
      await page.getByRole("button", { name: "Retour", exact: true }).click();

      await openFreePicker(page);
      await expectAccessibleControls(page, "choix des themes");
      await chooseThemeAndPlay(page, "Le potager", "Facile");
      await expectAccessibleControls(page, "partie");

      await page.getByRole("button", { name: /^Indice/ }).click();
      await expect(page.locator(".mp-cell.hint")).toHaveCount(1);
      await expect(page.locator(".mp-message")).toContainText("Indice");
      const placements = await findPlacementsInDom(page);
      await dragPlacement(page, placements[0]);
      await expect(page.locator(".mp-word.found .mp-word-check")).toHaveText("✓");
      await expect(page.locator(".mp-trace-found")).toHaveCount(1);
      for (const placement of placements.slice(1)) {
        await dragPlacement(page, placement);
        await page.waitForTimeout(80);
      }
      const end = page.getByRole("dialog", { name: "Grille terminée" });
      await expect(end).toBeVisible();
      await expectAccessibleControls(page, "fin de grille");
      await end.getByRole("button", { name: "Carnet de mots", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Carnet de mots" })).toBeVisible();
      await expectAccessibleControls(page, "carnet rempli");
      await page.getByRole("button", { name: "Retour", exact: true }).click();
      await end.getByRole("button", { name: "Menu", exact: true }).click();

      await page.locator(".mp-menu-tools").getByRole("button", { name: "Statistiques", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Statistiques" })).toBeVisible();
      const unlocked = page.locator('.mp-trophy[data-unlocked="true"]').first();
      await expect(unlocked).toContainText("Obtenu");
      await expect(unlocked.locator(".mp-trophy-mark")).toHaveText("✓");
      const locked = page.locator('.mp-trophy[data-unlocked="false"]').first();
      await expect(locked).toContainText("Verrouillé");
      await expect(locked.locator(".mp-trophy-mark")).toHaveText("○");
      await page.getByRole("button", { name: "Retour", exact: true }).click();

      expect(tracker.errors).toEqual([]);
      expect(tracker.external).toEqual([]);
    });
  });
}

test("le focus clavier reste visible sur les controles des nouveaux ecrans", async ({ page }) => {
  const openWithKeyboard = async (name: string) => {
    const trigger = page.getByRole("button", { name, exact: true });
    await trigger.focus();
    await page.keyboard.press("Enter");
    return trigger;
  };

  await page.goto("./");
  await expectKeyboardTraversal(page, "menu");

  const settingsTrigger = await openWithKeyboard("Réglages");
  const settings = page.getByRole("dialog", { name: "Réglages" });
  await expect(settings).toBeVisible();
  await expectVisibleFocus(page, "reglages focus initial");
  await expectKeyboardTraversal(page, "reglages");
  await page.keyboard.press("Escape");
  await expect(settings).toHaveCount(0);
  await expectVisibleFocus(page, "retour focus reglages");
  expect(await settingsTrigger.evaluate((node) => node === document.activeElement)).toBe(true);

  const helpTrigger = await openWithKeyboard("Aide");
  const help = page.getByRole("dialog", { name: "Aide" });
  await expect(help).toBeVisible();
  await expectVisibleFocus(page, "aide panneau focalise");
  await page.keyboard.press("Tab");
  await expectVisibleFocus(page, "aide bouton fermer");
  await page.keyboard.press("Escape");
  await expect(help).toHaveCount(0);
  await expectVisibleFocus(page, "retour focus aide");
  expect(await helpTrigger.evaluate((node) => node === document.activeElement)).toBe(true);

  const statsTrigger = await openWithKeyboard("Statistiques");
  await expect(page.getByRole("heading", { level: 1, name: "Statistiques" })).toBeVisible();
  await expectVisibleFocus(page, "statistiques retour");
  await page.keyboard.press("Tab");
  await expectVisibleFocus(page, "statistiques carnet");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { level: 1, name: "Mots à Plumer" })).toBeVisible();
  await expectVisibleFocus(page, "retour focus statistiques");
  expect(await statsTrigger.evaluate((node) => node === document.activeElement)).toBe(true);

  await openWithKeyboard("Partie libre");
  await expect(page.getByRole("heading", { level: 1, name: "Choisir un thème" })).toBeVisible();
  await expectVisibleFocus(page, "choix theme initial");
  await expectKeyboardTraversal(page, "choix theme");

  await page.goto("./");
  await startFree(page, "Le potager", "Facile");
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await expectKeyboardTraversal(page, "partie");

  await page.goto("./");
  await startFree(page, "Le potager", "Facile");
  const firstCell = page.locator('.mp-cell[data-row="0"][data-col="0"]');
  await firstCell.focus();
  await page.keyboard.press("ArrowRight");
  await expectVisibleFocus(page, "case grille fleche");
  await expect(page.locator('.mp-cell[data-row="0"][data-col="1"]')).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expectVisibleFocus(page, "case grille retour");
});

test("le zoom 200 % ne deborde pas et ne tronque pas le contenu", async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 450 });
  await page.goto("./");
  await expectNoLayoutLoss(page, "menu zoom 200 %");

  await page.locator(".mp-menu-tools").getByRole("button", { name: "Aide", exact: true }).click();
  const help = page.getByRole("dialog", { name: "Aide" });
  await expect(help).toBeVisible();
  await expectNoLayoutLoss(page, "aide zoom 200 %");
  await help.getByRole("button", { name: "Fermer", exact: true }).scrollIntoViewIfNeeded();
  await expect(help.getByRole("button", { name: "Fermer", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Réglages", exact: true }).click();
  const settings = page.getByRole("dialog", { name: "Réglages" });
  await expect(settings).toBeVisible();
  await expectNoLayoutLoss(page, "reglages zoom 200 %");
  await settings.getByRole("button", { name: "Fermer", exact: true }).scrollIntoViewIfNeeded();
  await expect(settings.getByRole("button", { name: "Fermer", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.locator(".mp-menu-tools").getByRole("button", { name: "Statistiques", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Statistiques" })).toBeVisible();
  await expectNoLayoutLoss(page, "statistiques zoom 200 %");
  await page.getByRole("button", { name: "Retour", exact: true }).click();

  await openFreePicker(page);
  await expectNoLayoutLoss(page, "choix des themes zoom 200 %");
  await chooseThemeAndPlay(page, "Le potager", "Moyen");
  await expect(page.locator(".mp-grid")).toBeVisible();
  await expectNoLayoutLoss(page, "partie zoom 200 %");

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("./");
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await expectNoLayoutLoss(page, "menu taille texte 200 %");
  await page.locator(".mp-menu-tools").getByRole("button", { name: "Aide", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Aide" })).toBeVisible();
  await expectNoLayoutLoss(page, "aide taille texte 200 %");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Réglages", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Réglages" })).toBeVisible();
  await expectNoLayoutLoss(page, "reglages taille texte 200 %");
  await page.keyboard.press("Escape");
  await page.locator(".mp-menu-tools").getByRole("button", { name: "Statistiques", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Statistiques" })).toBeVisible();
  await expectNoLayoutLoss(page, "statistiques taille texte 200 %");
  await page.getByRole("button", { name: "Retour", exact: true }).click();
  await openFreePicker(page);
  await chooseThemeAndPlay(page, "Le potager", "Moyen");
  await expect(page.locator(".mp-grid")).toBeVisible();
  await expectNoLayoutLoss(page, "partie taille texte 200 %");
});

test("l espacement du texte et la lisibilite des capitales sont respectes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  const typography = await page.evaluate(() => {
    const body = getComputedStyle(document.body);
    const bodyRatio = parseFloat(body.lineHeight) / parseFloat(body.fontSize);
    const capitals = Array.from(
      document.querySelectorAll<HTMLElement>(".mp-kicker, .mp-day-kicker, .mp-game-title p"),
    ).map((element) => {
      const style = getComputedStyle(element);
      const letterSpacing = style.letterSpacing === "normal" ? 0 : parseFloat(style.letterSpacing);
      return {
        cls: element.className,
        ratio: letterSpacing / parseFloat(style.fontSize),
        transform: style.textTransform,
      };
    });
    return { bodyRatio, capitals };
  });
  expect(typography.bodyRatio).toBeGreaterThanOrEqual(1.5);
  expect(typography.capitals.length).toBeGreaterThan(0);
  for (const item of typography.capitals) {
    expect(item.transform, item.cls).toBe("uppercase");
    expect(item.ratio, item.cls).toBeGreaterThanOrEqual(0.1199);
  }

  await page.addStyleTag({
    content: `
      * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
      p { margin-bottom: 2em !important; }
    `,
  });
  await expectNoLayoutLoss(page, "menu espacement du texte");

  await page.locator(".mp-menu-tools").getByRole("button", { name: "Aide", exact: true }).click();
  const help = page.getByRole("dialog", { name: "Aide" });
  await expect(help).toBeVisible();
  await expectNoLayoutLoss(page, "aide espacement du texte");
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Réglages", exact: true }).click();
  const settings = page.getByRole("dialog", { name: "Réglages" });
  await expect(settings).toBeVisible();
  await expectNoLayoutLoss(page, "reglages espacement du texte");
  await page.keyboard.press("Escape");

  await page.locator(".mp-menu-tools").getByRole("button", { name: "Statistiques", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Statistiques" })).toBeVisible();
  await expectNoLayoutLoss(page, "statistiques espacement du texte");
  await page.getByRole("button", { name: "Retour", exact: true }).click();

  await openFreePicker(page);
  await chooseThemeAndPlay(page, "Le potager", "Moyen");
  await expect(page.locator(".mp-grid")).toBeVisible();
  await expectNoLayoutLoss(page, "partie espacement du texte");
});

test("mouvement reduit : aucun mouvement residuel dans les nouveaux ecrans", async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    viewport: { width: 1280, height: 900 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const tracker = await trackErrors(page);
  const residualMotion = (selector: string) =>
    page.evaluate((target) => {
      const root = document.querySelector(target);
      if (!root) return [`absent:${target}`];
      const found: string[] = [];
      for (const element of [root, ...Array.from(root.querySelectorAll<HTMLElement>("*"))]) {
        const style = getComputedStyle(element);
        if (style.display === "none") continue;
        const animated =
          style.animationName !== "none" && parseFloat(style.animationDuration) > 0;
        const transitioning = style.transitionDuration
          .split(",")
          .some((duration) => parseFloat(duration) > 0);
        if (animated || transitioning) {
          found.push(
            `${element.tagName}:${typeof element.className === "string" ? element.className : ""}:anim=${style.animationName}:trans=${style.transitionDuration}`,
          );
        }
      }
      return found;
    }, selector);

  await page.goto("./");
  await page.locator(".mp-menu-tools").getByRole("button", { name: "Aide", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Aide" })).toBeVisible();
  expect(await residualMotion(".mp-overlay")).toEqual([]);
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Réglages", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Réglages" })).toBeVisible();
  expect(await residualMotion(".mp-overlay")).toEqual([]);
  await page.keyboard.press("Escape");

  await page.locator(".mp-menu-tools").getByRole("button", { name: "Statistiques", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Statistiques" })).toBeVisible();
  expect(await residualMotion(".mp-stats-screen")).toEqual([]);
  await page.getByRole("button", { name: "Retour", exact: true }).click();

  await startFree(page);
  await page.getByRole("button", { name: /^Indice/ }).click();
  await completeGrid(page);
  await expect(page.getByRole("dialog", { name: "Grille terminée" })).toBeVisible();
  expect(await residualMotion('[role="dialog"]')).toEqual([]);
  expect(tracker.errors).toEqual([]);
  expect(tracker.external).toEqual([]);
  await context.close();
});
