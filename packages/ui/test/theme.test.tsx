import { describe, expect, it } from "vitest";
import { tokensToCssVariables } from "../src";
import { renderInPage, tokens } from "./helpers";

describe("tokensToCssVariables", () => {
  it("expose les couleurs, la police et l'arrondi de l'organisation", () => {
    const vars = tokensToCssVariables(tokens);
    expect(vars["--color-primary"]).toBe("#0B5CAD");
    expect(vars["--color-on-primary"]).toBe("#FFFFFF");
    expect(vars["--font-family"]).toContain("--font-inter");
    expect(vars["--radius"]).toBe("0.5rem");
  });

  it("fait varier l'espacement selon la densité", () => {
    expect(tokensToCssVariables({ ...tokens, density: "comfortable" })["--space-4"]).toBe("1rem");
    expect(tokensToCssVariables({ ...tokens, density: "compact" })["--space-4"]).toBe("0.75rem");
  });

  it("dérive une couleur de bordure entre le texte et la surface", () => {
    expect(tokensToCssVariables(tokens)["--color-border"]).toBe("#AFAFAF");
  });
});

describe("ThemeProvider", () => {
  it("pose les variables sur son élément racine", () => {
    const { container } = renderInPage(<p>Contenu</p>);
    const root = container.querySelector<HTMLElement>("[data-theme-root]");
    expect(root?.style.getPropertyValue("--color-primary")).toBe("#0B5CAD");
    expect(root?.style.getPropertyValue("--radius")).toBe("0.5rem");
  });
});
