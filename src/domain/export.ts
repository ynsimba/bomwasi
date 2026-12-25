import type { DateCivile } from './dates';
import type { JourJournal } from './types';

/** Champ CSV (RFC 4180) : guillemets doublés, champ entouré s'il contient , " ou un saut de ligne. */
export function champCsv(valeur: string | number | null): string {
  if (valeur === null) return '';
  const texte = String(valeur);
  // Neutralise les formules des tableurs (=, +, -, @ en tête).
  const sur = /^[=+\-@]/.test(texte) ? `'${texte}` : texte;
  return /[",\r\n]/.test(sur) ? `"${sur.replace(/"/g, '""')}"` : sur;
}

export const COLONNES_JOURNAL = ['date', 'flux', 'douleur', 'humeur', 'symptomes', 'note'] as const;

/** Journal au format CSV, une ligne par jour, symptômes séparés par « ; ». */
export function journalVersCsv(journal: readonly JourJournal[]): string {
  const lignes = [COLONNES_JOURNAL.join(',')];
  for (const j of [...journal].sort((a, b) => (a.date < b.date ? -1 : 1))) {
    lignes.push(
      [j.date, j.flux, j.douleur, j.humeur, j.symptomes.join(';'), j.note].map(champCsv).join(','),
    );
  }
  return `${lignes.join('\r\n')}\r\n`;
}

export type FormatExport = 'json' | 'csv';

export function nomFichierExport(format: FormatExport, jour: DateCivile): string {
  return `bomwasi-export-${jour}.${format}`;
}

export const PREFIXE_FICHIER_EXPORT = 'bomwasi-export-';
