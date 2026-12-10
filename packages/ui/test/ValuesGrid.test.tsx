import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { VALUES_VARIANTS } from "@careers/tenant-schema";
import { ValuesGrid } from "../src";
import { expectNoA11yViolations, renderInPage } from "./helpers";

describe("ValuesGrid", () => {
  it.each(VALUES_VARIANTS)("variante %s : un titre et une liste d'éléments", async (variant) => {
    const { container } = renderInPage(
      <ValuesGrid
        variant={variant}
        title="Pourquoi nous rejoindre"
        items={[
          { title: "Formation", text: "Un budget pour chacun." },
          { title: "Horaire", text: "Stable." },
        ]}
      />,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Pourquoi nous rejoindre" })).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    await expectNoA11yViolations(container);
  });
});
