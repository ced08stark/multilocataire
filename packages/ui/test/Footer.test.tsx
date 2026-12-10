import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { Footer, ThemeProvider } from "../src";
import { expectNoA11yViolations, tokens } from "./helpers";

const footer = (
  <Footer
    brandName="Organisation"
    contact={{
      heading: "Nous joindre",
      email: "emplois@organisation.example",
      phone: "+1 555 010 2000",
      emailLabel: "Courriel",
      phoneLabel: "Téléphone",
    }}
    social={{ heading: "Réseaux sociaux", links: [{ href: "https://www.linkedin.example/x", label: "LinkedIn" }] }}
    legal="Organisation fictive"
  />
);

describe("Footer", () => {
  it("affiche les coordonnées avec des liens utilisables", () => {
    render(footer);
    expect(screen.getByRole("contentinfo")).toBeTruthy();
    expect(screen.getByRole("link", { name: /emplois@organisation\.example/ }).getAttribute("href")).toBe(
      "mailto:emplois@organisation.example",
    );
    expect(screen.getByRole("link", { name: /555/ }).getAttribute("href")).toBe("tel:+15550102000");
    expect(screen.getByRole("link", { name: "LinkedIn" })).toBeTruthy();
  });

  it("masque le bloc des réseaux sociaux quand il est vide", () => {
    render(<Footer brandName="O" contact={{ heading: "H", email: "a@b.example", emailLabel: "C", phoneLabel: "T" }} social={{ heading: "Réseaux", links: [] }} legal="L" />);
    expect(screen.queryByText("Réseaux")).toBeNull();
  });

  it("est accessible", async () => {
    document.documentElement.lang = "fr";
    const { container } = render(
      <ThemeProvider tokens={tokens}>
        <main>Contenu</main>
        {footer}
      </ThemeProvider>,
    );
    await expectNoA11yViolations(container);
  });
});
