import type { Rapport } from './types';

/** Un prénom ou un surnom suffit ; au-delà, le texte est coupé. */
export const LONGUEUR_MAX_PARTENAIRE = 40;

/** Espaces superflus retirés, longueur bornée ; une saisie vide donne null. */
export function nettoyerPartenaire(texte: string | null | undefined): string | null {
  const net = (texte ?? '').replace(/\s+/g, ' ').trim().slice(0, LONGUEUR_MAX_PARTENAIRE).trim();
  return net === '' ? null : net;
}

/** Plus récent d'abord (date puis heure). */
export function trierRapports<R extends Pick<Rapport, 'date' | 'heure'>>(rapports: readonly R[]): R[] {
  return [...rapports].sort((a, b) => {
    const ca = `${a.date} ${a.heure}`;
    const cb = `${b.date} ${b.heure}`;
    return ca < cb ? 1 : ca > cb ? -1 : 0;
  });
}

export interface MoisRapports<R> {
  /** « YYYY-MM » */
  mois: string;
  rapports: R[];
}

/** Regroupe par mois civil, mois et rapports du plus récent au plus ancien. */
export function grouperParMois<R extends Pick<Rapport, 'date' | 'heure'>>(rapports: readonly R[]): MoisRapports<R>[] {
  const groupes: MoisRapports<R>[] = [];
  for (const r of trierRapports(rapports)) {
    const mois = r.date.slice(0, 7);
    const dernier = groupes.at(-1);
    if (dernier?.mois === mois) dernier.rapports.push(r);
    else groupes.push({ mois, rapports: [r] });
  }
  return groupes;
}

const deux = (n: number) => String(n).padStart(2, '0');

/** Heure « HH:mm » de l'instant, minutes arrondies au pas inférieur (5 par défaut). */
export function heureArrondie(maintenant: Date, pasMinutes = 5): string {
  return `${deux(maintenant.getHours())}:${deux(Math.floor(maintenant.getMinutes() / pasMinutes) * pasMinutes)}`;
}
