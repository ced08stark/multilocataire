import { createHash } from "node:crypto";
import type { LocalizedText } from "@careers/tenant-schema";

/**
 * API d'offres d'emploi simulée. Données fictives, sans aucun renseignement personnel
 * (aucun nom de gestionnaire, aucune coordonnée individuelle).
 */

export type EmploymentType = "fullTime" | "partTime" | "contract" | "seasonal";

export interface Job {
  /** Identifiant opaque : ne révèle pas l'organisation. */
  id: string;
  title: LocalizedText;
  location: LocalizedText;
  employmentType: EmploymentType;
  postedAt: string;
  description: LocalizedText;
}

type JobTemplate = Omit<Job, "id" | "postedAt" | "location"> & { location?: LocalizedText };

const t = (fr: string, en: string): LocalizedText => ({ fr, en });

const POOLS: Record<string, JobTemplate[]> = {
  cssmontagne: [
    { title: t("Enseignant·e au primaire", "Elementary school teacher"), employmentType: "fullTime", description: t("Accompagner une classe de 3e année dans ses apprentissages.", "Guide a grade 3 class through its learning.") },
    { title: t("Technicien·ne en éducation spécialisée", "Special education technician"), employmentType: "fullTime", description: t("Soutenir les élèves qui ont des besoins particuliers.", "Support students with special needs.") },
    { title: t("Surveillant·e d'élèves", "Student supervisor"), employmentType: "partTime", description: t("Assurer la sécurité des élèves pendant les pauses.", "Keep students safe during breaks.") },
    { title: t("Technicien·ne en informatique", "IT technician"), employmentType: "fullTime", description: t("Entretenir le parc informatique de 12 écoles.", "Maintain the computers of 12 schools.") },
    { title: t("Concierge", "Custodian"), employmentType: "fullTime", description: t("Veiller à la propreté et au bon état d'une école secondaire.", "Keep a high school clean and in good repair.") },
  ],
  epiceriesboreal: [
    { title: t("Caissier·ère", "Cashier"), employmentType: "partTime", description: t("Accueillir la clientèle et encaisser les achats.", "Welcome customers and handle checkout.") },
    { title: t("Boulanger·ère", "Baker"), employmentType: "fullTime", description: t("Préparer le pain et les viennoiseries chaque matin.", "Bake bread and pastries every morning.") },
    { title: t("Commis à l'entrepôt", "Warehouse clerk"), employmentType: "fullTime", description: t("Recevoir, ranger et préparer les commandes.", "Receive, store and prepare orders.") },
    { title: t("Commis aux fruits et légumes", "Produce clerk"), employmentType: "partTime", description: t("Mettre en valeur les produits frais des fermes de la région.", "Showcase fresh produce from local farms.") },
    { title: t("Gérant·e adjoint·e", "Assistant store manager"), employmentType: "fullTime", description: t("Animer l'équipe et organiser les horaires.", "Lead the team and plan schedules.") },
    { title: t("Préposé·e aux commandes en ligne", "Online order picker"), employmentType: "seasonal", description: t("Préparer les commandes en ligne pendant les Fêtes.", "Prepare online orders during the holidays.") },
  ],
  cirquenord: [
    { title: t("Acrobate (audition)", "Acrobat (audition)"), employmentType: "contract", description: t("Rejoindre la distribution de notre prochaine tournée.", "Join the cast of our next tour.") },
    { title: t("Technicien·ne de gréage", "Rigging technician"), employmentType: "contract", description: t("Installer et vérifier les équipements aériens.", "Install and inspect aerial equipment.") },
    { title: t("Régisseur·euse de plateau", "Stage manager"), employmentType: "fullTime", description: t("Coordonner les répétitions et les représentations.", "Coordinate rehearsals and performances.") },
    { title: t("Costumier·ère", "Costume maker"), employmentType: "seasonal", description: t("Créer et entretenir les costumes du spectacle.", "Create and maintain show costumes.") },
  ],
};

const GENERIC_POOL: JobTemplate[] = [
  { title: t("Agent·e de bureau", "Office clerk"), employmentType: "fullTime", description: t("Soutenir l'équipe administrative au quotidien.", "Support the administrative team day to day.") },
  { title: t("Conseiller·ère en ressources humaines", "Human resources advisor"), employmentType: "fullTime", description: t("Accompagner les gestionnaires et le personnel.", "Support managers and staff.") },
  { title: t("Analyste de données", "Data analyst"), employmentType: "contract", description: t("Transformer les données en décisions.", "Turn data into decisions.") },
  { title: t("Préposé·e à l'entretien", "Maintenance attendant"), employmentType: "partTime", description: t("Garder nos lieux propres et sécuritaires.", "Keep our spaces clean and safe.") },
  { title: t("Coordonnateur·trice d'événements", "Event coordinator"), employmentType: "seasonal", description: t("Organiser nos activités estivales.", "Organize our summer activities.") },
  { title: t("Comptable", "Accountant"), employmentType: "fullTime", description: t("Tenir les livres et préparer les états financiers.", "Keep the books and prepare financial statements.") },
];

const LOCATIONS = [t("Québec", "Quebec City"), t("Montréal", "Montreal"), t("Saguenay", "Saguenay"), t("Rimouski", "Rimouski"), t("Télétravail", "Remote")];

const DAY = 24 * 60 * 60 * 1000;

function opaqueId(slug: string, index: number): string {
  return createHash("sha256").update(`${slug}:${index}`).digest("hex").slice(0, 8);
}

/** Offres d'une organisation, déterministes ; seule la date de publication dépend du jour. */
export function getJobs(slug: string, today: Date = new Date()): Job[] {
  const pool = POOLS[slug] ?? GENERIC_POOL;
  const seed = parseInt(opaqueId(slug, -1), 16);
  return pool.map((template, index) => ({
    ...template,
    id: opaqueId(slug, index),
    location: template.location ?? (LOCATIONS[(seed + index) % LOCATIONS.length] as LocalizedText),
    postedAt: new Date(today.getTime() - ((seed + index * 3) % 20) * DAY).toISOString().slice(0, 10),
  }));
}

export function getJob(slug: string, id: string, today?: Date): Job | undefined {
  return getJobs(slug, today).find((job) => job.id === id);
}
