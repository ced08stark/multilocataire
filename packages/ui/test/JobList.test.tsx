import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { JobCard, JobList, type JobListLabels, type JobSummary } from "../src";
import { expectNoA11yViolations, renderInPage } from "./helpers";

const labels: JobListLabels = {
  jobTitle: "Poste",
  location: "Lieu",
  employmentType: "Type",
  postedOn: "Publiée le",
  viewJob: "Voir l'offre",
  empty: "Aucune offre pour le moment.",
};

const jobs: JobSummary[] = [
  { id: "a", title: "Technicien·ne", href: "/fr/emplois/a", location: "Québec", employmentType: "Temps plein", postedOn: "1 décembre 2026" },
  { id: "b", title: "Commis", href: "/fr/emplois/b", location: "Lévis", employmentType: "Temps partiel", postedOn: "2 décembre 2026" },
];

describe("JobCard", () => {
  it("donne au bouton un nom accessible unique et marque la date comme dynamique", async () => {
    const job = jobs[0] as JobSummary;
    const { container } = renderInPage(<JobCard job={job} labels={labels} />);
    expect(screen.getByRole("link", { name: "Voir l'offre : Technicien·ne" }).getAttribute("href")).toBe("/fr/emplois/a");
    expect(container.querySelector("[data-volatile]")?.textContent).toBe("1 décembre 2026");
    await expectNoA11yViolations(container);
  });
});

describe("JobList", () => {
  it("variante cards : une liste de cartes", async () => {
    const { container } = renderInPage(<JobList variant="cards" title="Offres" jobs={jobs} labels={labels} />);
    const list = screen.getByRole("list");
    expect(within(list).getAllByRole("article")).toHaveLength(2);
    await expectNoA11yViolations(container);
  });

  it("variante table : un tableau avec en-têtes de colonnes et de lignes", async () => {
    const { container } = renderInPage(<JobList variant="table" title="Offres" jobs={jobs} labels={labels} />);
    const table = screen.getByRole("table", { name: "Offres" });
    expect(within(table).getAllByRole("columnheader").map((th) => th.textContent)).toEqual(["Poste", "Lieu", "Type", "Publiée le"]);
    expect(within(table).getAllByRole("rowheader")).toHaveLength(2);
    await expectNoA11yViolations(container);
  });

  it("affiche un message quand il n'y a aucune offre", () => {
    renderInPage(<JobList variant="cards" title="Offres" jobs={[]} labels={labels} />);
    expect(screen.getByText("Aucune offre pour le moment.")).toBeTruthy();
  });

  it("devient le titre de la page sur la liste complète", () => {
    renderInPage(<JobList variant="cards" title="Toutes les offres" jobs={jobs} labels={labels} headingLevel={1} />);
    expect(screen.getByRole("heading", { level: 1, name: "Toutes les offres" })).toBeTruthy();
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(2);
  });
});
