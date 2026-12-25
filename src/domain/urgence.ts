import { ajouterJours, versDateLocale, type DateCivile } from './dates';
import type { Rapport } from './types';

/** Seuils fixés par la SPEC §7. */
export const HEURES_ORIENTATION_PEP = 72;
export const HEURES_CONTRACEPTION_URGENCE = 120;
export const JOURS_AVANT_TEST = 21;
export const NB_MAX_RAPPELS_NEUTRES = 2;

export type EtatUrgence = 'invalide' | 'agir_et_pep' | 'agir' | 'soignant';

const MOTIF_HEURE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function estHeure(valeur: string): boolean {
  return MOTIF_HEURE.test(valeur);
}

/** Instant local du rapport. */
export function instantRapport(r: Pick<Rapport, 'date' | 'heure'>): Date {
  const m = MOTIF_HEURE.exec(r.heure);
  if (!m) throw new RangeError('Heure invalide');
  const d = versDateLocale(r.date);
  d.setHours(Number(m[1]), Number(m[2]), 0, 0);
  return d;
}

/** Heures écoulées, recalculées à chaque appel (jamais de minuteur en mémoire). */
export function heuresEcoulees(r: Pick<Rapport, 'date' | 'heure'>, maintenant: Date): number {
  return (maintenant.getTime() - instantRapport(r).getTime()) / 3_600_000;
}

/**
 * < 72 h : agir maintenant + orientation immédiate pour le traitement préventif du VIH.
 * < 120 h : agir maintenant. Au-delà : orienter vers un soignant et proposer la date du test.
 */
export function etatUrgence(heures: number): EtatUrgence {
  if (Number.isNaN(heures) || heures < 0) return 'invalide';
  if (heures < HEURES_ORIENTATION_PEP) return 'agir_et_pep';
  if (heures < HEURES_CONTRACEPTION_URGENCE) return 'agir';
  return 'soignant';
}

/** Heures restantes avant la fin de la fenêtre de contraception d'urgence (≥ 0). */
export function heuresRestantes(heures: number): number {
  return Math.max(0, HEURES_CONTRACEPTION_URGENCE - heures);
}

export function dateTestGrossesse(r: Pick<Rapport, 'date'>): DateCivile {
  return ajouterJours(r.date, JOURS_AVANT_TEST);
}

export function proposerTestApresRapport(r: Pick<Rapport, 'date'>, aujourdhui: DateCivile): boolean {
  return aujourdhui >= dateTestGrossesse(r);
}

export interface RappelUrgence {
  quand: Date;
  type: 'point' | 'test';
}

/**
 * Au plus deux rappels neutres (dans 2 h et dans 24 h), seulement tant que la
 * fenêtre de 120 h est ouverte, puis une proposition de test 21 jours après.
 */
export function rappelsUrgence(r: Pick<Rapport, 'date' | 'heure'>, maintenant: Date): RappelUrgence[] {
  const debut = instantRapport(r);
  const finFenetre = debut.getTime() + HEURES_CONTRACEPTION_URGENCE * 3_600_000;
  const rappels: RappelUrgence[] = [];
  for (const h of [2, 24]) {
    const quand = new Date(maintenant.getTime() + h * 3_600_000);
    if (quand.getTime() < finFenetre && rappels.length < NB_MAX_RAPPELS_NEUTRES) {
      rappels.push({ quand, type: 'point' });
    }
  }
  const test = versDateLocale(dateTestGrossesse(r));
  test.setHours(9, 0, 0, 0);
  if (test.getTime() > maintenant.getTime()) rappels.push({ quand: test, type: 'test' });
  return rappels;
}
