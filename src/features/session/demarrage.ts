import { create } from 'zustand';

import type { Depot } from '@/data/depot';
import type { DateCivile } from '@/domain/dates';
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

/** Questions posées après la création du compte (D74). */
export const NB_ETAPES_DEMARRAGE = 4;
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
