import { addDays, addMonths, differenceInCalendarDays, getDaysInMonth } from 'date-fns';

/**
 * Date civile « AAAA-MM-JJ ». Jamais convertie en UTC : un jour noté reste
 * le même jour, quel que soit le fuseau du téléphone.
 */
export type DateCivile = string;

export interface MoisCivil {
  annee: number;
  /** 1 à 12 */
  mois: number;
}

const MOTIF = /^(\d{4})-(\d{2})-(\d{2})$/;

function deuxChiffres(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function parties(d: DateCivile): [number, number, number] {
  const m = MOTIF.exec(d);
  if (!m || !estDateCivile(d)) {
    throw new RangeError('Date civile invalide');
  }
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

export function estBissextile(annee: number): boolean {
  return (annee % 4 === 0 && annee % 100 !== 0) || annee % 400 === 0;
}

export function joursDansMois(annee: number, mois: number): number {
  return getDaysInMonth(new Date(annee, mois - 1, 1, 12));
}

export function estDateCivile(valeur: string): boolean {
  const m = MOTIF.exec(valeur);
  if (!m) return false;
  const annee = Number(m[1]);
  const mois = Number(m[2]);
  const jour = Number(m[3]);
  if (annee < 1900 || mois < 1 || mois > 12 || jour < 1) return false;
  return jour <= joursDansMois(annee, mois);
}

export function creerDateCivile(annee: number, mois: number, jour: number): DateCivile {
  const d = `${annee}-${deuxChiffres(mois)}-${deuxChiffres(jour)}`;
  if (!estDateCivile(d)) {
    throw new RangeError('Date civile invalide');
  }
  return d;
}

/**
 * Date locale à midi : midi évite tout décalage lié aux changements d'heure,
 * qui ont lieu la nuit.
 */
export function versDateLocale(d: DateCivile): Date {
  const [a, m, j] = parties(d);
  return new Date(a, m - 1, j, 12, 0, 0, 0);
}

/** Lit les champs locaux (jamais toISOString, qui convertit en UTC). */
export function depuisDateLocale(date: Date): DateCivile {
  return `${date.getFullYear()}-${deuxChiffres(date.getMonth() + 1)}-${deuxChiffres(date.getDate())}`;
}

export function aujourdhui(maintenant: Date = new Date()): DateCivile {
  return depuisDateLocale(maintenant);
}

export function ajouterJours(d: DateCivile, n: number): DateCivile {
  return depuisDateLocale(addDays(versDateLocale(d), n));
}

/** Nombre de jours de `a` à `b` (positif si `b` est après `a`). */
export function ecartJours(a: DateCivile, b: DateCivile): number {
  return differenceInCalendarDays(versDateLocale(b), versDateLocale(a));
}

export function comparer(a: DateCivile, b: DateCivile): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Vrai si `d` est dans [min, max] (bornes facultatives et incluses). */
export function dansIntervalle(d: DateCivile, min?: DateCivile, max?: DateCivile): boolean {
  if (min !== undefined && d < min) return false;
  if (max !== undefined && d > max) return false;
  return true;
}

/** Jour de la semaine, lundi = 0 … dimanche = 6. */
export function jourSemaine(d: DateCivile): number {
  return (versDateLocale(d).getDay() + 6) % 7;
}

export function moisDe(d: DateCivile): MoisCivil {
  const [annee, mois] = parties(d);
  return { annee, mois };
}

export function decalerMois({ annee, mois }: MoisCivil, delta: number): MoisCivil {
  const r = addMonths(new Date(annee, mois - 1, 1, 12), delta);
  return { annee: r.getFullYear(), mois: r.getMonth() + 1 };
}

export function comparerMois(a: MoisCivil, b: MoisCivil): number {
  return a.annee * 12 + a.mois - (b.annee * 12 + b.mois);
}

/**
 * Grille d'un mois, semaines commençant le lundi. Les cases hors du mois
 * valent `null`. Toujours des semaines complètes de 7 cases.
 */
export function grilleMois({ annee, mois }: MoisCivil): (DateCivile | null)[][] {
  const premier = creerDateCivile(annee, mois, 1);
  const decalage = jourSemaine(premier);
  const total = joursDansMois(annee, mois);
  const cases: (DateCivile | null)[] = Array.from({ length: decalage }, () => null);
  for (let j = 1; j <= total; j += 1) {
    cases.push(creerDateCivile(annee, mois, j));
  }
  while (cases.length % 7 !== 0) {
    cases.push(null);
  }
  const semaines: (DateCivile | null)[][] = [];
  for (let i = 0; i < cases.length; i += 7) {
    semaines.push(cases.slice(i, i + 7));
  }
  return semaines;
}
