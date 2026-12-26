import { create } from 'zustand';

import type { Depot } from '@/data/depot';
import { ajouterJours, comparer, estDateCivile, type DateCivile } from '@/domain/dates';
import type { TypeMethode } from '@/domain/types';
import { langueAppareil, type Langue } from '@/i18n';

export interface BrouillonDemarrage {
  langue: Langue;
  anneeNaissance: number | null;
  derniereRegles: DateCivile | null;
  dureeCycle: number | null;
  dureeRegles: number | null;
  methode: TypeMethode;
}

/** Questions posées après la création du compte : mon cycle, naissance, contraception (D75). */
export const NB_ETAPES_DEMARRAGE = 3;
/** Ancienneté maximale acceptée pour le premier jour des dernières règles. */
export const RECUL_DERNIERES_REGLES = 120;
export const DUREE_CYCLE_INITIALE = 28;
export const DUREE_REGLES_INITIALE = 5;

export function brouillonInitial(): BrouillonDemarrage {
  return {
    langue: langueAppareil(),
    anneeNaissance: null,
    derniereRegles: null,
    dureeCycle: null,
    dureeRegles: null,
    methode: 'aucune',
  };
}

interface EtatBrouillon extends BrouillonDemarrage {
  modifier(modifs: Partial<BrouillonDemarrage>): void;
  reinitialiser(): void;
}

export const useBrouillonDemarrage = create<EtatBrouillon>()((set) => ({
  ...brouillonInitial(),
  modifier: (modifs) => set(modifs),
  reinitialiser: () => set(brouillonInitial()),
}));

/** Bornes de l'année de naissance acceptée. */
export function bornesAnnee(anneeCourante: number): { min: number; max: number } {
  return { min: anneeCourante - 70, max: anneeCourante - 8 };
}

/** Longueur maximale du prénom ou surnom du compte local. */
export const LONGUEUR_PSEUDO = 30;

/** Prénom ou surnom nettoyé, ou null s'il est vide. */
export function nettoyerPseudo(saisie: string): string | null {
  const propre = saisie.replace(/\s+/g, ' ').trim().slice(0, LONGUEUR_PSEUDO).trim();
  return propre === '' ? null : propre;
}

export type LectureDateRegles =
  | { etat: 'vide' }
  | { etat: 'valide'; date: DateCivile }
  | { etat: 'format' | 'future' | 'ancienne' };

/** Lit le premier jour des dernières règles saisi en AAAA-MM-JJ (vide : non renseigné). */
export function lireDateRegles(saisie: string, jour: DateCivile): LectureDateRegles {
  const propre = saisie.trim();
  if (propre === '') return { etat: 'vide' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(propre) || !estDateCivile(propre)) return { etat: 'format' };
  if (comparer(propre, jour) > 0) return { etat: 'future' };
  if (comparer(propre, ajouterJours(jour, -RECUL_DERNIERES_REGLES)) < 0) return { etat: 'ancienne' };
  return { etat: 'valide', date: propre };
}

/** Met en forme la saisie : chiffres seulement, tirets ajoutés après l'année et le mois. */
export function formaterSaisieDate(saisie: string): string {
  const chiffres = saisie.replace(/\D/g, '').slice(0, 8);
  if (chiffres.length <= 4) return chiffres;
  if (chiffres.length <= 6) return `${chiffres.slice(0, 4)}-${chiffres.slice(4)}`;
  return `${chiffres.slice(0, 4)}-${chiffres.slice(4, 6)}-${chiffres.slice(6)}`;
}

/** Enregistre les réponses du démarrage. Le compte (pseudo, code, biométrie) existe déjà. */
export async function terminerDemarrage(
  depot: Depot,
  b: BrouillonDemarrage,
  jour: DateCivile,
  options: { nouvelId: () => string },
): Promise<void> {
  if (b.derniereRegles) {
    await depot.enregistrerJour({
      date: b.derniereRegles,
      flux: 'indetermine',
      douleur: null,
      humeur: null,
      symptomes: [],
      note: null,
    });
  }
  if (b.methode !== 'aucune') {
    await depot.enregistrerMethode({
      id: options.nouvelId(),
      type: b.methode,
      // Seuil de retard le plus strict par défaut (3 h), modifiable dans « Ma méthode ».
      sousType: b.methode === 'pilule_progestative' ? 'classique' : null,
      debut: jour,
      fin: null,
      dureeMois: null,
    });
  }
  await depot.modifierReglages({
    langue: b.langue,
    anneeNaissance: b.anneeNaissance,
    dureeCycle: b.dureeCycle,
    dureeRegles: b.dureeRegles,
    demarrageTermine: true,
  });
}
