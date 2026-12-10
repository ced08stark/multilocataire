import axe from "axe-core";
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect } from "vitest";
import type { ReactElement } from "react";
import type { TenantTokens } from "@careers/tenant-schema";
import { ThemeProvider } from "../src";

afterEach(cleanup);

export const tokens: TenantTokens = {
  color: { primary: "#0B5CAD", onPrimary: "#FFFFFF", surface: "#FFFFFF", text: "#1A1A1A" },
  font: { family: "inter" },
  radius: "md",
  density: "comfortable",
};

/** Rend un composant dans un document complet (lang, landmark main), comme dans l'application. */
export function renderInPage(ui: ReactElement) {
  document.documentElement.lang = "fr";
  return render(
    <ThemeProvider tokens={tokens}>
      <main>{ui}</main>
    </ThemeProvider>,
  );
}

/** Vérifie l'absence de violation WCAG 2.1 A/AA détectable dans jsdom (le contraste est testé par Playwright). */
export async function expectNoA11yViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    rules: { "color-contrast": { enabled: false } },
  });
  expect(results.violations.map((v) => `${v.id} : ${v.help}`)).toEqual([]);
}
