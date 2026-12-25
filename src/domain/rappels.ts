import { ajouterJours, depuisDateLocale, ecartJours, versDateLocale, type DateCivile } from './dates';
import { dateAlerteRenouvellement, echeanceMethode, estPris, nombreComprimes, DUREE_CYCLE_PLAQUETTE } from './pilule';
import { estHeure } from './urgence';
import type { Methode, Plaquette, Prise } from './types';

/** Plafond iOS : 64 notifications programmées. On garde une marge. */
export const PLAFOND_NOTIFICATIONS = 60;
export const JOURS_PLANIFIES = 14;
export const RELANCES_MINUTES = [30, 120] as const;
export const HEURE_PAR_DEFAUT = '09:00';

/**
 * Seuls deux textes existent, tous deux neutres (SPEC §9).
 * La clé i18n complète est `notifications.<cle>` ou `notifications.<cle>SansNom`.
 */
export type CleNotification = 'rappelHeure' | 'petitPoint';

export type NatureRappel = 'quotidien' | 'relance' | 'renouvellement' | 'echeance' | 'urgence' | 'test';

export interface RappelPlanifie {
  /** Identifiant stable : reprogrammer ne crée pas de doublon. */
  id: string;
  quand: Date;
  nature: NatureRappel;
  cle: CleNotification;
  variables: { heure?: string };
}

/** Rappel ponctuel enregistré (parcours d'urgence) avec son heure absolue. */
export interface RappelPonctuel {
  id: string;
  quand: Date;
  type: 'point' | 'test';
}

export interface ReglagesRappels {
  quotidienActif: boolean;
  /** « HH:mm » */
  heure: string;
  relances: boolean;
  renouvellement: boolean;
  echeance: boolean;
}

export interface EntreePlanification {
  reglages: ReglagesRappels;
  maintenant: Date;
  plaquette: Plaquette | null;
  prises: readonly Prise[];
  methodeAEcheance: Methode | null;
  ponctuels: readonly RappelPonctuel[];
}

/** « 20:00 » → « 20 h », « 07:30 » → « 7 h 30 ». */
export function libelleHeure(heure: string): string {
  if (!estHeure(heure)) throw new RangeError('Heure invalide');
  const [h, m] = heure.split(':') as [string, string];
  return m === '00' ? `${Number(h)} h` : `${Number(h)} h ${m}`;
}

export function aHeure(date: DateCivile, heure: string, decalageMinutes = 0): Date {
  const [h, m] = heure.split(':').map(Number) as [number, number];
  const d = versDateLocale(date);
  d.setHours(h, m + decalageMinutes, 0, 0);
  return d;
}

/**
 * Position du comprimé à une date, en supposant que les plaquettes suivantes
 * gardent le même format. `null` : jour de pause (aucun comprimé).
 */
export function positionPrevue(plaquette: Plaquette, date: DateCivile): number | null {
  const ecart = ecartJours(plaquette.debut, date);
  const position = (((ecart % DUREE_CYCLE_PLAQUETTE) + DUREE_CYCLE_PLAQUETTE) % DUREE_CYCLE_PLAQUETTE) + 1;
  return position > nombreComprimes(plaquette.format) ? null : position;
}

function rappelsQuotidiens(e: EntreePlanification): RappelPlanifie[] {
  const { reglages, maintenant, plaquette, prises } = e;
  if (!reglages.quotidienActif || !estHeure(reglages.heure)) return [];
  const heure = libelleHeure(reglages.heure);
  const jour0 = depuisDateLocale(maintenant);
  const rappels: RappelPlanifie[] = [];
  for (let i = 0; i < JOURS_PLANIFIES; i += 1) {
    const date = ajouterJours(jour0, i);
    if (plaquette && date < plaquette.debut) continue;
    const position = plaquette ? positionPrevue(plaquette, date) : 0;
    if (position === null) continue;
    // Prise déjà confirmée pour la plaquette en cours : rien ce jour-là.
    const dansPlaquette = plaquette !== null && ecartJours(plaquette.debut, date) < DUREE_CYCLE_PLAQUETTE;
    if (plaquette && dansPlaquette && estPris(prises, plaquette.id, position)) continue;
    rappels.push({
      id: `quotidien-${date}`,
      quand: aHeure(date, reglages.heure),
      nature: 'quotidien',
      cle: 'rappelHeure',
      variables: { heure },
    });
    if (reglages.relances) {
      for (const minutes of RELANCES_MINUTES) {
        rappels.push({
          id: `relance${minutes}-${date}`,
          quand: aHeure(date, reglages.heure, minutes),
          nature: 'relance',
          cle: 'petitPoint',
          variables: {},
        });
      }
    }
  }
  return rappels;
}

/** Plan complet des notifications à programmer, trié et plafonné. */
export function planifierRappels(e: EntreePlanification): RappelPlanifie[] {
  const { reglages, plaquette, methodeAEcheance, ponctuels } = e;
  const heureBase = estHeure(reglages.heure) ? reglages.heure : HEURE_PAR_DEFAUT;
  const tous: RappelPlanifie[] = rappelsQuotidiens(e);

  if (reglages.renouvellement && plaquette) {
    const date = dateAlerteRenouvellement(plaquette);
    tous.push({
      id: `renouvellement-${plaquette.id}`,
      quand: aHeure(date, heureBase),
      nature: 'renouvellement',
      cle: 'petitPoint',
      variables: {},
    });
  }

  if (reglages.echeance && methodeAEcheance) {
    const echeance = echeanceMethode(methodeAEcheance);
    if (echeance) {
      for (const [suffixe, date] of [
        ['j7', ajouterJours(echeance, -7)],
        ['j0', echeance],
      ] as const) {
        tous.push({
          id: `echeance-${suffixe}-${methodeAEcheance.id}`,
          quand: aHeure(date, HEURE_PAR_DEFAUT),
          nature: 'echeance',
          cle: 'petitPoint',
          variables: {},
        });
      }
    }
  }

  for (const p of ponctuels) {
    tous.push({
      id: p.id,
      quand: p.quand,
      nature: p.type === 'point' ? 'urgence' : 'test',
      cle: 'petitPoint',
      variables: {},
    });
  }

  const futur = e.maintenant.getTime();
  // Les rappels d'urgence passent en premier s'il faut couper.
  const priorite = (r: RappelPlanifie) => (r.nature === 'urgence' || r.nature === 'test' ? 0 : 1);
  return tous
    .filter((r) => r.quand.getTime() > futur)
    .sort((a, b) => priorite(a) - priorite(b) || a.quand.getTime() - b.quand.getTime())
    .slice(0, PLAFOND_NOTIFICATIONS)
    .sort((a, b) => a.quand.getTime() - b.quand.getTime());
}

/** Prochain rappel à afficher sur l'accueil. */
export function prochainRappel(plan: readonly RappelPlanifie[]): RappelPlanifie | null {
  return plan[0] ?? null;
}
