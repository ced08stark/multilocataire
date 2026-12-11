import { expect, test } from "@playwright/test";
import { KEY_PAGES, REGIONS, tenantsUnderTest } from "../tenants";

/**
 * Une capture par organisation, par page clé et par région (en-tête, contenu, pied de page),
 * comparée au pixel près à la référence de tests/visual/__screenshots__/.
 * Toute différence fait échouer la CI tant que les nouvelles références ne sont pas approuvées.
 */
for (const tenant of tenantsUnderTest()) {
  for (const keyPage of KEY_PAGES) {
    test(`${tenant.slug} · ${keyPage.name}`, async ({ page }) => {
      await page.goto(tenant.url(keyPage.path));
      await page.evaluate(() => document.fonts.ready);

      for (const region of REGIONS) {
        await expect.soft(page.getByRole(region.role).first()).toHaveScreenshot(`${tenant.slug}/${keyPage.name}-${region.name}.png`, {
          // Zones dynamiques (dates) masquées : le reste de la page reste comparé au pixel près.
          mask: [page.locator("[data-volatile]")],
        });
      }
    });
  }
}
