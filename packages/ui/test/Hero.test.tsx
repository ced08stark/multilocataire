import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HERO_VARIANTS } from "@careers/tenant-schema";
import { Hero } from "../src";
import { expectNoA11yViolations, renderInPage } from "./helpers";

describe("Hero", () => {
  it.each(HERO_VARIANTS)("variante %s : titre de niveau 1 et appel à l'action", async (variant) => {
    const { container } = renderInPage(
      <Hero variant={variant} title="Travaillez avec nous" subtitle="Sous-titre" action={{ href: "/fr/emplois", label: "Voir les offres" }} mediaSrc="/logo.svg" />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Travaillez avec nous" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Voir les offres" })).toBeTruthy();
    await expectNoA11yViolations(container);
  });

  it("n'affiche le visuel de marque que dans la variante split", () => {
    const { container, rerender } = renderInPage(<Hero variant="split" title="T" subtitle="S" mediaSrc="/logo.svg" />);
    expect(container.querySelector("img")).not.toBeNull();
    rerender(<Hero variant="centered" title="T" subtitle="S" mediaSrc="/logo.svg" />);
    expect(container.querySelector("img")).toBeNull();
  });
});
