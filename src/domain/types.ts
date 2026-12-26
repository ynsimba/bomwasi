import type { DateCivile } from './dates';

/** Flux noté pour un jour. `indetermine` : règles sans intensité précisée. */
export const fluxPossibles = ['spotting', 'leger', 'moyen', 'abondant', 'indetermine'] as const;
export type Flux = (typeof fluxPossibles)[number];

/** Le spotting seul ne démarre pas un cycle (SPEC §7). */
export const fluxRegles: ReadonlySet<Flux> = new Set(['leger', 'moyen', 'abondant', 'indetermine']);

export const humeursPossibles = ['calme', 'joyeuse', 'triste', 'irritable', 'anxieuse', 'fatiguee'] as const;
export type Humeur = (typeof humeursPossibles)[number];

export const symptomesPossibles = [
  'crampes',
  'maux_tete',
  'seins_sensibles',
  'ballonnements',
  'mal_dos',
  'nausees',
  'acne',
  'fatigue',
] as const;
export type Symptome = (typeof symptomesPossibles)[number];

export type Douleur = 0 | 1 | 2 | 3 | 4;

export interface JourJournal {
  date: DateCivile;
  flux: Flux | null;
  douleur: Douleur | null;
  humeur: Humeur | null;
  symptomes: Symptome[];
  note: string | null;
}

export const typesMethode = [
  'aucune',
  'pilule_combinee',
  'pilule_progestative',
  'injection',
  'implant',
  'diu_cuivre',
  'diu_hormonal',
  'preservatif',
  'autre',
] as const;
export type TypeMethode = (typeof typesMethode)[number];

export const methodesHormonales: ReadonlySet<TypeMethode> = new Set([
  'pilule_combinee',
  'pilule_progestative',
  'injection',
  'implant',
  'diu_hormonal',
]);

/** Méthodes dont l'échéance se calcule depuis la date de pose. */
export const methodesAEcheance: ReadonlySet<TypeMethode> = new Set([
  'injection',
  'implant',
  'diu_cuivre',
  'diu_hormonal',
]);

export type SousTypeProgestative = 'classique' | 'desogestrel';

export interface Methode {
  id: string;
  type: TypeMethode;
  sousType: SousTypeProgestative | null;
  debut: DateCivile;
  fin: DateCivile | null;
  /** Durée du produit en mois, saisie par l'utilisatrice (injection, implant, DIU). */
  dureeMois: number | null;
}

export const formatsPlaquette = ['21', '24+4', '28'] as const;
export type FormatPlaquette = (typeof formatsPlaquette)[number];

export interface Plaquette {
  id: string;
  methodeId: string;
  format: FormatPlaquette;
  debut: DateCivile;
}

export interface Prise {
  plaquetteId: string;
  /** Position du comprimé, 1 à 28. */
  jour: number;
  /** Date et heure locales « AAAA-MM-JJTHH:mm ». */
  prisLe: string;
}

export const raisonsRapport = ['oubli_methode', 'preservatif', 'sans_methode', 'autre'] as const;
export type RaisonRapport = (typeof raisonsRapport)[number];

export interface Rapport {
  id: string;
  date: DateCivile;
  /** « HH:mm » */
  heure: string;
  raison: RaisonRapport | null;
  /** Instant ISO où la prise d'une contraception d'urgence a été notée (arrête les rappels), sinon null. */
  priseUrgence: string | null;
  /** Rapport protégé : gardé dans l'historique, sans parcours d'urgence ni rappel (D65). */
  protege: boolean;
  /** Nom ou surnom du partenaire, facultatif (D65). */
  partenaire: string | null;
}
