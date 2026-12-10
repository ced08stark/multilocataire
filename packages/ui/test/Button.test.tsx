import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "../src";
import { expectNoA11yViolations, renderInPage } from "./helpers";

describe("Button", () => {
  it("rend un vrai bouton pour une action", () => {
    const onClick = vi.fn();
    renderInPage(<Button onClick={onClick}>Envoyer</Button>);
    const button = screen.getByRole("button", { name: "Envoyer" });
    expect(button.getAttribute("type")).toBe("button");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("rend un lien quand il navigue", () => {
    renderInPage(<Button href="/fr/emplois">Voir les offres</Button>);
    expect(screen.getByRole("link", { name: "Voir les offres" }).getAttribute("href")).toBe("/fr/emplois");
  });

  it("est accessible", async () => {
    const { container } = renderInPage(
      <>
        <Button>Action</Button>
        <Button href="/x" variant="secondary">Lien</Button>
      </>,
    );
    await expectNoA11yViolations(container);
  });
});
