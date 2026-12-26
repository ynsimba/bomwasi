import { ajouterJours, versDateLocale, type DateCivile } from './dates';
import type { RappelPonctuel } from './rappels';
import type { Rapport } from './types';

/** Seuils fixés par la SPEC §7. */
export const HEURES_ORIENTATION_PEP = 72;
export const HEURES_CONTRACEPTION_URGENCE = 120;
export const JOURS_AVANT_TEST = 21;
/** Rythme des rappels neutres tant qu'aucune prise n'est notée (D64, choix de la porteuse du projet). */
export const INTERVALLE_RAPPELS_URGENCE_H = 2;
/** Pas de rappel la nuit : de 22 h à 7 h, reporté à 7 h (D64). */
export const DEBUT_NUIT_H = 22;
export const FIN_NUIT_H = 7;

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

/** Reporte un instant tombant la nuit (22 h – 7 h) au matin suivant, 7 h. */
export function horsNuit(quand: Date): Date {
  const h = quand.getHours();
  if (h >= FIN_NUIT_H && h < DEBUT_NUIT_H) return quand;
  const matin = new Date(quand);
  if (h >= DEBUT_NUIT_H) matin.setDate(matin.getDate() + 1);
  matin.setHours(FIN_NUIT_H, 0, 0, 0);
  return matin;
}

/**
 * Rappels neutres toutes les 2 h à partir de l'heure du rapport, tant que la
 * fenêtre de 120 h est ouverte et qu'aucune prise de contraception d'urgence
 * n'est notée ; la nuit (22 h – 7 h), un seul rappel à 7 h. Puis, dans tous
 * les cas, une proposition de test 21 jours après (SPEC §7, D64).
 */
export function rappelsUrgence(r: Pick<Rapport, 'date' | 'heure' | 'priseUrgence'>, maintenant: Date): RappelUrgence[] {
  const debut = instantRapport(r).getTime();
  const finFenetre = debut + HEURES_CONTRACEPTION_URGENCE * 3_600_000;
  const rappels: RappelUrgence[] = [];
  if (r.priseUrgence === null) {
    const vus = new Set<number>();
    for (let k = 1; debut + k * INTERVALLE_RAPPELS_URGENCE_H * 3_600_000 < finFenetre; k += 1) {
      const quand = horsNuit(new Date(debut + k * INTERVALLE_RAPPELS_URGENCE_H * 3_600_000));
      const t = quand.getTime();
      if (t <= maintenant.getTime() || t >= finFenetre || vus.has(t)) continue;
      vus.add(t);
      rappels.push({ quand, type: 'point' });
    }
  }
  const test = versDateLocale(dateTestGrossesse(r));
  test.setHours(9, 0, 0, 0);
  if (test.getTime() > maintenant.getTime()) rappels.push({ quand: test, type: 'test' });
  return rappels;
}

/**
 * Rapport non protégé pour lequel une action reste possible : moins de 120 h
 * et aucune prise notée. Le plus récent s'il y en a plusieurs.
 */
export function urgenceEnCours<R extends Pick<Rapport, 'date' | 'heure' | 'priseUrgence' | 'protege'>>(
  rapports: readonly R[],
  maintenant: Date,
): R | null {
  let choisi: R | null = null;
  for (const r of rapports) {
    const etat = etatUrgence(heuresEcoulees(r, maintenant));
    if (r.protege || r.priseUrgence !== null || (etat !== 'agir_et_pep' && etat !== 'agir')) continue;
    if (choisi === null || instantRapport(r).getTime() > instantRapport(choisi).getTime()) choisi = r;
  }
  return choisi;
}

/**
 * Rappels ponctuels à enregistrer avec le rapport : aucun s'il est protégé,
 * sinon ceux de `rappelsUrgence`, avec des identifiants stables par rapport.
 */
export function rappelsPonctuelsRapport(
  r: Pick<Rapport, 'id' | 'date' | 'heure' | 'priseUrgence' | 'protege'>,
  maintenant: Date,
): RappelPonctuel[] {
  if (r.protege) return [];
  return rappelsUrgence(r, maintenant).map((rp, i) => ({ id: `urgence-${r.id}-${i}`, quand: rp.quand, type: rp.type }));
}
