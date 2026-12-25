import { natureJour, type NatureJour, type Prediction } from '@/domain/cycle';
import { ajouterJours, ecartJours, type DateCivile } from '@/domain/dates';
import type { Flux } from '@/domain/types';

/** Largeur d'un jour sur le fleuve (SPEC §5). */
export const LARGEUR_JOUR = 48;
export const HAUTEUR_FLEUVE = 120;
export const MARGE_X = 32;
const AMPLITUDE = 22;
/** Une ondulation complète tous les 9 jours environ. */
const PULSATION = (2 * Math.PI) / 9;

export interface Point {
  x: number;
  y: number;
}

export interface JourFleuve extends Point {
  date: DateCivile;
  index: number;
  nature: NatureJour;
  futur: boolean;
}

export interface Fenetre {
  debut: DateCivile;
  fin: DateCivile;
}

/**
 * Jours affichés : du début du cycle en cours (ou 14 jours avant aujourd'hui)
 * jusqu'à quelques jours après la fin de la fourchette des prochaines règles.
 */
export function fenetreFleuve(prediction: Prediction | null, aujourdhui: DateCivile): Fenetre {
  if (!prediction) return { debut: ajouterJours(aujourdhui, -14), fin: ajouterJours(aujourdhui, 14) };
  const debut = prediction.dernierDebut < aujourdhui ? prediction.dernierDebut : aujourdhui;
  const finPrevue = ajouterJours(prediction.prochainesRegles.fin, 3);
  const finMin = ajouterJours(aujourdhui, 7);
  return { debut: ajouterJours(debut, -2), fin: finPrevue > finMin ? finPrevue : finMin };
}

export function pointDuJour(index: number): Point {
  return {
    x: MARGE_X + index * LARGEUR_JOUR,
    y: HAUTEUR_FLEUVE / 2 + AMPLITUDE * Math.sin(index * PULSATION),
  };
}

export function joursFleuve(
  fenetre: Fenetre,
  journal: ReadonlyMap<DateCivile, Flux | null>,
  prediction: Prediction | null,
  aujourdhui: DateCivile,
): JourFleuve[] {
  const n = ecartJours(fenetre.debut, fenetre.fin) + 1;
  return Array.from({ length: n }, (_, index) => {
    const date = ajouterJours(fenetre.debut, index);
    return {
      date,
      index,
      ...pointDuJour(index),
      nature: natureJour(date, journal, prediction),
      futur: date > aujourdhui,
    };
  });
}

export function largeurFleuve(nbJours: number): number {
  return MARGE_X * 2 + Math.max(0, nbJours - 1) * LARGEUR_JOUR;
}

/** Courbe de Bézier cubique entre deux points, tangentes horizontales (ondulation douce). */
export function segmentBezier(a: Point, b: Point): string {
  const dx = (b.x - a.x) / 2;
  return `C ${a.x + dx} ${a.y} ${b.x - dx} ${b.y} ${b.x} ${b.y}`;
}

export function cheminComplet(points: readonly Point[]): string {
  const premier = points[0];
  if (!premier) return '';
  let d = `M ${premier.x} ${premier.y}`;
  for (let i = 1; i < points.length; i += 1) d += ` ${segmentBezier(points[i - 1] as Point, points[i] as Point)}`;
  return d;
}

export interface Troncon {
  cle: string;
  d: string;
  nature: NatureJour;
  futur: boolean;
}

/** Regroupe les jours consécutifs de même nature et de même temps (passé / futur). */
export function troncons(jours: readonly JourFleuve[]): Troncon[] {
  const resultat: Troncon[] = [];
  let i = 0;
  while (i < jours.length - 1) {
    const depart = jours[i] as JourFleuve;
    let j = i;
    let d = `M ${depart.x} ${depart.y}`;
    while (j < jours.length - 1) {
      const courant = jours[j] as JourFleuve;
      if (courant.nature !== depart.nature || courant.futur !== depart.futur) break;
      d += ` ${segmentBezier(courant, jours[j + 1] as JourFleuve)}`;
      j += 1;
    }
    resultat.push({ cle: `${depart.date}-${depart.nature}`, d, nature: depart.nature, futur: depart.futur });
    i = j;
  }
  return resultat;
}

/** Longueur approchée de la courbe (pour l'animation de dessin). */
export function longueurApprochee(points: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1] as Point;
    const b = points[i] as Point;
    total += Math.hypot(b.x - a.x, b.y - a.y) * 1.05;
  }
  return Math.ceil(total);
}

/** Abscisses de la fourchette des prochaines règles : toute la fourchette, jamais un point. */
export function zoneProchainesRegles(prediction: Prediction | null, fenetre: Fenetre): { x1: number; x2: number } | null {
  if (!prediction) return null;
  const i1 = ecartJours(fenetre.debut, prediction.prochainesRegles.debut);
  const i2 = ecartJours(fenetre.debut, prediction.prochainesRegles.fin);
  return {
    x1: pointDuJour(i1).x - LARGEUR_JOUR / 2,
    x2: pointDuJour(i2).x + LARGEUR_JOUR / 2,
  };
}
