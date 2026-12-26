import type { TFunction } from 'i18next';

import { jourSemaine, moisDe, type DateCivile, type MoisCivil } from '@/domain/dates';

function majuscule(texte: string): string {
  return texte.charAt(0).toLocaleUpperCase() + texte.slice(1);
}

function nomMois(t: TFunction, mois: number): string {
  const noms = t('dates.mois', { returnObjects: true });
  return noms[mois - 1] ?? '';
}

/** « jeudi 12 mars 2026 » / « mokɔlɔ ya mínéi, 12 sánzá ya mísáto 2026 ». */
export function libelleDateLong(t: TFunction, d: DateCivile): string {
  const { annee, mois } = moisDe(d);
  const jours = t('dates.jours', { returnObjects: true });
  return t('date.formatLong', {
    jour: jours[jourSemaine(d)] ?? '',
    date: Number(d.slice(8, 10)),
    mois: nomMois(t, mois),
    annee,
  });
}

/** « Mars 2026 ». */
export function libelleMois(t: TFunction, { annee, mois }: MoisCivil): string {
  return t('date.formatMois', { mois: majuscule(nomMois(t, mois)), annee });
}

/** « 14 mars ». */
export function libelleJourMois(t: TFunction, d: DateCivile): string {
  return t('date.formatJourMois', { date: Number(d.slice(8, 10)), mois: nomMois(t, moisDe(d).mois) });
}

/** « mardi 8 décembre ». */
export function libelleJourSemaine(t: TFunction, d: DateCivile): string {
  const jours = t('dates.jours', { returnObjects: true });
  return t('date.formatJourSemaine', {
    jour: jours[jourSemaine(d)] ?? '',
    date: Number(d.slice(8, 10)),
    mois: nomMois(t, moisDe(d).mois),
  });
}

/** « 28,5 » : virgule décimale, en français comme en lingala ; un entier reste tel quel. */
export function libelleNombre(n: number): string {
  return Number.isInteger(n) ? String(n) : String(n).replace('.', ',');
}
