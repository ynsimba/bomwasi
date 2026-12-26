import type { DateCivile } from './dates';

/**
 * Dossier santé personnel (D77) : valeurs saisies par l'utilisatrice, gardées
 * sur le téléphone. Bomwasi les range et les affiche, sans jamais les interpréter.
 */

/** Résultats possibles de l'électrophorèse de l'hémoglobine. */
export const electrophoreses = ['AA', 'AS', 'SS', 'AC', 'SC', 'CC'] as const;
export type Electrophorese = (typeof electrophoreses)[number];

export const groupesSanguins = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type GroupeSanguin = (typeof groupesSanguins)[number];

/** Résultat du dernier dépistage du VIH. */
export const serologies = ['negatif', 'positif'] as const;
export type Serologie = (typeof serologies)[number];

/** null partout : non renseigné, « je ne sais pas » ou « je préfère ne pas dire ». */
export interface ProfilSante {
  electrophorese: Electrophorese | null;
  groupeSanguin: GroupeSanguin | null;
  serologieVih: Serologie | null;
  depistageVihLe: DateCivile | null;
}

/** Une mesure des constantes ; chaque valeur est facultative, une au moins est présente. */
export interface Constante {
  id: string;
  date: DateCivile;
  /** « HH:mm » */
  heure: string;
  /** mmHg */
  systolique: number | null;
  /** mmHg */
  diastolique: number | null;
  /** °C, une décimale */
  temperature: number | null;
  /** SpO2, % */
  saturation: number | null;
}

export const champsConstante = ['systolique', 'diastolique', 'temperature', 'saturation'] as const;
export type ChampConstante = (typeof champsConstante)[number];

/**
 * Bornes de saisie : elles écartent les fautes de frappe (« 370 » pour 37,0),
 * ce ne sont pas des seuils médicaux et rien n'est jugé normal ou anormal.
 */
export const bornesConstantes: Record<ChampConstante, { min: number; max: number; decimales: 0 | 1 }> = {
  systolique: { min: 50, max: 260, decimales: 0 },
  diastolique: { min: 30, max: 160, decimales: 0 },
  temperature: { min: 30, max: 45, decimales: 1 },
  saturation: { min: 50, max: 100, decimales: 0 },
};

export type ErreurChamp = 'format' | 'bornes' | 'paire' | 'ordre';

export type ResultatMesure =
  | { ok: true; valeurs: Record<ChampConstante, number | null> }
  | { ok: false; vide: boolean; erreurs: Partial<Record<ChampConstante, ErreurChamp>> };

/** Lit un nombre saisi (« 37,2 » ou « 37.2 ») ; null si vide, NaN si illisible. */
export function lireNombreSaisi(saisie: string): number | null {
  const propre = saisie.trim().replace(',', '.');
  if (propre === '') return null;
  return /^\d+(\.\d+)?$/.test(propre) ? Number(propre) : Number.NaN;
}

/** Valide une mesure saisie : bornes, nombre de décimales, tension complète et cohérente. */
export function validerMesure(saisies: Record<ChampConstante, string>): ResultatMesure {
  const valeurs = {} as Record<ChampConstante, number | null>;
  const erreurs: Partial<Record<ChampConstante, ErreurChamp>> = {};
  for (const champ of champsConstante) {
    const n = lireNombreSaisi(saisies[champ]);
    const { min, max, decimales } = bornesConstantes[champ];
    valeurs[champ] = n;
    if (n === null) continue;
    const facteur = 10 ** decimales;
    if (Number.isNaN(n) || Math.abs(Math.round(n * facteur) - n * facteur) > 1e-9) erreurs[champ] = 'format';
    else if (n < min || n > max) erreurs[champ] = 'bornes';
  }
  const { systolique: sys, diastolique: dia } = valeurs;
  if (!erreurs.systolique && !erreurs.diastolique) {
    if (sys === null && dia !== null) erreurs.systolique = 'paire';
    else if (dia === null && sys !== null) erreurs.diastolique = 'paire';
    else if (sys !== null && dia !== null && sys <= dia) erreurs.diastolique = 'ordre';
  }
  const vide = champsConstante.every((c) => valeurs[c] === null);
  if (vide || Object.keys(erreurs).length > 0) return { ok: false, vide, erreurs };
  return { ok: true, valeurs };
}

/** Mesures de la plus récente à la plus ancienne. */
export function trierConstantes(liste: readonly Constante[]): Constante[] {
  return [...liste].sort((a, b) => b.date.localeCompare(a.date) || b.heure.localeCompare(a.heure) || b.id.localeCompare(a.id));
}
