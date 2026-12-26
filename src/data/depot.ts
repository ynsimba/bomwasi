import type { DateCivile } from '@/domain/dates';
import type { RappelPonctuel } from '@/domain/rappels';
import type { Constante } from '@/domain/sante';
import type { JourJournal, Methode, Plaquette, Prise, Rapport } from '@/domain/types';

import type { Reglages } from './reglages';

export interface DonneesExport {
  format: 'bomwasi-export';
  version: 1;
  exporteLe: string;
  reglages: Reglages;
  journal: JourJournal[];
  cyclesExclus: DateCivile[];
  methodes: Methode[];
  plaquettes: Plaquette[];
  prises: Prise[];
  rapports: Rapport[];
  constantes: Constante[];
}

/** Accès aux données de l'application. Aucune autre couche ne parle SQL. */
export interface Depot {
  lireReglages(): Promise<Reglages>;
  modifierReglages(modifs: Partial<Reglages>): Promise<Reglages>;

  /** Journal trié par date croissante. */
  lireJournal(): Promise<JourJournal[]>;
  /** Un jour sans aucune information est supprimé. */
  enregistrerJour(jour: JourJournal): Promise<void>;
  supprimerJour(date: DateCivile): Promise<void>;

  lireExclusions(): Promise<Set<DateCivile>>;
  definirExclusion(debut: DateCivile, exclu: boolean): Promise<void>;

  /** Méthodes triées par date de début croissante. */
  lireMethodes(): Promise<Methode[]>;
  enregistrerMethode(methode: Methode): Promise<void>;

  lirePlaquettes(): Promise<Plaquette[]>;
  enregistrerPlaquette(plaquette: Plaquette): Promise<void>;
  supprimerPlaquette(id: string): Promise<void>;

  lirePrises(): Promise<Prise[]>;
  enregistrerPrise(prise: Prise): Promise<void>;
  supprimerPrise(plaquetteId: string, jour: number): Promise<void>;

  lireRapports(): Promise<Rapport[]>;
  /** Enregistre le rapport et ses rappels ponctuels dans une même transaction. */
  enregistrerRapport(rapport: Rapport, rappels: readonly RappelPonctuel[]): Promise<void>;
  supprimerRapport(id: string): Promise<void>;
  lireRappelsPonctuels(): Promise<RappelPonctuel[]>;

  /** Constantes de la plus récente à la plus ancienne (D77). */
  lireConstantes(): Promise<Constante[]>;
  enregistrerConstante(constante: Constante): Promise<void>;
  supprimerConstante(id: string): Promise<void>;

  exporter(): Promise<DonneesExport>;
  /** Vide toutes les tables. */
  toutEffacer(): Promise<void>;
}

export function jourEstVide(j: JourJournal): boolean {
  return (
    j.flux === null &&
    j.douleur === null &&
    j.humeur === null &&
    j.symptomes.length === 0 &&
    (j.note === null || j.note.trim() === '')
  );
}

export function normaliserJour(j: JourJournal): JourJournal {
  const note = j.note?.trim() ?? '';
  return { ...j, note: note === '' ? null : note, symptomes: [...new Set(j.symptomes)].sort() };
}
