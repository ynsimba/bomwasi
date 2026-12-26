import type { Prediction } from '@/domain/cycle';
import { ecartJours, type DateCivile } from '@/domain/dates';

/** Plage de jours du cycle (1 = premier jour des règles), bornes incluses. */
export interface PlageJours {
  debut: number;
  fin: number;
}

export interface SegmentsAnneau {
  /** Nombre de jours représentés par le tour complet. */
  total: number;
  regles: PlageJours;
  /** Absente avec une méthode hormonale (SPEC §192). */
  fertilite: PlageJours | null;
  /** Début possible des règles suivantes, en fin de tour (fourchette). */
  reglesEstimees: PlageJours | null;
  aujourdhui: number;
}

function borner(p: PlageJours, total: number): PlageJours | null {
  const debut = Math.max(1, p.debut);
  const fin = Math.min(total, p.fin);
  return debut <= fin ? { debut, fin } : null;
}

/** Jour du cycle d'une date (1 = début des dernières règles). */
export function jourDuCycle(prediction: Prediction, date: DateCivile): number {
  return ecartJours(prediction.dernierDebut, date) + 1;
}

export function segmentsAnneau(prediction: Prediction): SegmentsAnneau {
  // En retard, le tour s'allonge pour que le jour actuel y reste visible.
  const total = Math.max(prediction.dureePrevue, prediction.jourCycle);
  // Règles : toute la durée prévue, prolongée jusqu'au dernier jour noté si elles durent plus longtemps (D86).
  const finRegles = Math.max(prediction.dureeRegles, jourDuCycle(prediction, prediction.finDernieresRegles));
  const regles = borner({ debut: 1, fin: finRegles }, total) ?? { debut: 1, fin: 1 };
  // Règles suivantes estimées, en fin de tour, même pendant les règles en cours (D88) ; plus après la fourchette.
  const reglesEstimees =
    prediction.retard > 0
      ? null
      : borner({ debut: Math.max(jourDuCycle(prediction, prediction.prochainesRegles.debut), regles.fin + 1), fin: total }, total);
  // La période fertile élargie (D85) peut chevaucher les règles notées ou estimées : elle est coupée, pour ne jamais les cacher.
  const fertilite = prediction.fertilite
    ? borner(
        {
          debut: Math.max(jourDuCycle(prediction, prediction.fertilite.debut), regles.fin + 1),
          fin: Math.min(jourDuCycle(prediction, prediction.fertilite.fin), reglesEstimees ? reglesEstimees.debut - 1 : total),
        },
        total,
      )
    : null;
  return { total, regles, fertilite, reglesEstimees, aujourdhui: prediction.jourCycle };
}

/** Angle en degrés (0 = midi, sens horaire) du début d'un jour. */
export function angleDuJour(jour: number, total: number): number {
  'worklet';
  return ((jour - 1) / total) * 360;
}

export function pointSurCercle(centre: number, rayon: number, angle: number): { x: number; y: number } {
  'worklet';
  const rad = ((angle - 90) * Math.PI) / 180;
  return { x: centre + rayon * Math.cos(rad), y: centre + rayon * Math.sin(rad) };
}

/**
 * Chemin SVG d'un arc de `debut` à `fin` degrés (sens horaire), plafonné juste
 * sous le tour complet ; un arc nul devient un point. Utilisable en worklet
 * (l'anneau anime ses arcs sur le fil de l'interface).
 */
export function cheminArc(centre: number, rayon: number, debut: number, fin: number): string {
  'worklet';
  const etendue = Math.min(Math.max(fin - debut, 0.01), 359.99);
  const a = pointSurCercle(centre, rayon, debut);
  const b = pointSurCercle(centre, rayon, debut + etendue);
  const grand = etendue > 180 ? 1 : 0;
  const f = (n: number) => n.toFixed(2);
  return `M ${f(a.x)} ${f(a.y)} A ${f(rayon)} ${f(rayon)} 0 ${grand} 1 ${f(b.x)} ${f(b.y)}`;
}

/**
 * Angles d'une plage de jours, raccourcis de chaque côté de la moitié de `ecart`
 * (en dp, le long du cercle) : les parties, à bouts droits, restent séparées (D89).
 */
export function anglesPlage(p: PlageJours, total: number, rayon: number, ecart: number): [number, number] {
  const marge = ((ecart / 2) / rayon) * (180 / Math.PI);
  const debut = angleDuJour(p.debut, total);
  const fin = angleDuJour(p.fin + 1, total);
  if (fin - debut <= 2 * marge) {
    const milieu = (debut + fin) / 2;
    return [milieu, milieu];
  }
  return [debut + marge, fin - marge];
}

export type CentreAnneau =
  | { type: 'vide' }
  | { type: 'enCours'; jours: number }
  | { type: 'retard'; jours: number }
  | { type: 'dans'; min: number; max: number }
  | { type: 'dici'; max: number };

/** Ce que dit le centre de l'anneau : toujours une fourchette, jamais une date unique. */
export function centreAnneau(prediction: Prediction | null, jour: DateCivile): CentreAnneau {
  if (!prediction) return { type: 'vide' };
  if (prediction.reglesEnCours) return { type: 'enCours', jours: prediction.jourCycle };
  if (prediction.retard > 0) return { type: 'retard', jours: prediction.retard };
  const min = ecartJours(jour, prediction.prochainesRegles.debut);
  const max = ecartJours(jour, prediction.prochainesRegles.fin);
  return min <= 0 ? { type: 'dici', max } : { type: 'dans', min, max };
}

/** Salutation selon l'heure locale : bonjour avant 18 h, bonsoir ensuite. */
export function cleSalutation(maintenant: Date): 'bonjour' | 'bonsoir' {
  return maintenant.getHours() < 18 ? 'bonjour' : 'bonsoir';
}
