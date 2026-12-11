import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { KEY_PAGES, tenantsUnderTest } from "../tenants";

/** axe-core sur les mêmes pages : zéro violation WCAG 2.1 A et AA, contraste compris. */
for (const tenant of tenantsUnderTest()) {
  for (const keyPage of KEY_PAGES) {
    test(`${tenant.slug} · ${keyPage.name}`, async ({ page }) => {
      const response = await page.goto(tenant.url(keyPage.path));
      expect(response?.status()).toBe(200);
      // Le slug de l'organisation ne figure jamais dans l'URL publique.
      expect(page.url()).not.toMatch(new RegExp(`/${tenant.slug}(/|$)`));

      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      const violations = results.violations.map((v) => `${v.id} (${v.impact}) : ${v.help} → ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
      expect(violations).toEqual([]);
    });
  }
}
