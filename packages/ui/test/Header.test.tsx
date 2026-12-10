import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { Footer, Header, ThemeProvider } from "../src";
import { expectNoA11yViolations, tokens } from "./helpers";

const header = (
  <Header
    brandName="Organisation"
    logoSrc="data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'/%3E"
    homeHref="/fr"
    navLabel="Navigation principale"
    links={[{ href: "/fr/emplois", label: "Offres d'emploi", current: true }]}
    languageSwitch={{ href: "/en/jobs", label: "English", lang: "en" }}
    skipLinkLabel="Aller au contenu"
    mainId="contenu"
  />
);

describe("Header", () => {
  it("offre un lien d'évitement, la navigation et le changement de langue", () => {
    render(header);
    expect(screen.getByRole("link", { name: "Aller au contenu" }).getAttribute("href")).toBe("#contenu");
    expect(screen.getByRole("navigation", { name: "Navigation principale" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Offres d'emploi" }).getAttribute("aria-current")).toBe("page");
    const english = screen.getByRole("link", { name: "English" });
    expect(english.getAttribute("lang")).toBe("en");
  });

  it("donne au lien d'accueil le nom de l'organisation (logo décoratif)", () => {
    render(header);
    expect(screen.getByRole("link", { name: "Organisation" }).getAttribute("href")).toBe("/fr");
  });

  it("est accessible dans une page complète", async () => {
    document.documentElement.lang = "fr";
    const { container } = render(
      <ThemeProvider tokens={tokens}>
        {header}
        <main id="contenu">Contenu</main>
        <Footer
          brandName="Organisation"
          contact={{ heading: "Nous joindre", email: "emplois@organisation.example", emailLabel: "Courriel", phoneLabel: "Téléphone" }}
          social={{ heading: "Réseaux sociaux", links: [] }}
          legal="Organisation fictive"
        />
      </ThemeProvider>,
    );
    await expectNoA11yViolations(container);
  });
});
