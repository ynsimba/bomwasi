import { addMonths } from 'date-fns';

import { ajouterJours, depuisDateLocale, ecartJours, versDateLocale, type DateCivile } from './dates';
import type { FormatPlaquette, Methode, Plaquette, Prise, SousTypeProgestative } from './types';

export const DUREE_CYCLE_PLAQUETTE = 28;
export const JOURS_AVANT_RENOUVELLEMENT = 7;

/** Comprimés présents dans la plaquette. */
export function nombreComprimes(format: FormatPlaquette): number {
  return format === '21' ? 21 : 28;
}

/**
 * Comprimés contenant des hormones (D31). Pilule combinée : 28 = 21 actifs + 7 sans hormone.
 * Pilule progestative : tous les comprimés sont actifs, pris sans interruption.
 */
export function nombreActifs(format: FormatPlaquette, progestative = false): number {
  if (progestative) return nombreComprimes(format);
  return format === '24+4' ? 24 : 21;
}

export function estComprimeActif(format: FormatPlaquette, position: number, progestative = false): boolean {
  return position >= 1 && position <= nombreActifs(format, progestative);
}

/** Position du jour dans la plaquette (1 = premier comprimé). Peut dépasser 28. */
export function positionDuJour(plaquette: Plaquette, date: DateCivile): number {
  return ecartJours(plaquette.debut, date) + 1;
}

/** Jour de pause (plaquette de 21, jours 22 à 28) : aucun comprimé à prendre. */
export function estJourPause(format: FormatPlaquette, position: number): boolean {
  return position > nombreComprimes(format) && position <= DUREE_CYCLE_PLAQUETTE;
}

export function dernierJourPlaquette(plaquette: Plaquette): DateCivile {
  return ajouterJours(plaquette.debut, nombreComprimes(plaquette.format) - 1);
}

export function debutPlaquetteSuivante(plaquette: Plaquette): DateCivile {
  return ajouterJours(plaquette.debut, DUREE_CYCLE_PLAQUETTE);
}

export function dateAlerteRenouvellement(plaquette: Plaquette): DateCivile {
  return ajouterJours(dernierJourPlaquette(plaquette), -JOURS_AVANT_RENOUVELLEMENT);
}

/** Alerte de renouvellement : à partir de 7 jours avant la fin de la plaquette. */
export function alerteRenouvellement(plaquette: Plaquette, aujourdhui: DateCivile): boolean {
  return aujourdhui >= dateAlerteRenouvellement(plaquette) && aujourdhui <= dernierJourPlaquette(plaquette);
}

export function estPris(prises: readonly Prise[], plaquetteId: string, position: number): boolean {
  return prises.some((p) => p.plaquetteId === plaquetteId && p.jour === position);
}

/** Comprimés des jours passés (hors pause) sans prise confirmée. */
export function comprimesNonConfirmes(
  plaquette: Plaquette,
  prises: readonly Prise[],
  aujourdhui: DateCivile,
): number[] {
  const limite = Math.min(positionDuJour(plaquette, aujourdhui) - 1, nombreComprimes(plaquette.format));
  const manques: number[] = [];
  for (let position = 1; position <= limite; position += 1) {
    if (!estPris(prises, plaquette.id, position)) manques.push(position);
  }
  return manques;
}

/** Plaquette en cours de la méthode (la plus récente commencée au plus tard aujourd'hui). */
export function plaquetteCourante(
  plaquettes: readonly Plaquette[],
  methodeId: string,
  aujourdhui: DateCivile,
): Plaquette | null {
  const candidates = plaquettes
    .filter((p) => p.methodeId === methodeId && p.debut <= aujourdhui)
    .sort((a, b) => (a.debut < b.debut ? 1 : -1));
  return candidates[0] ?? null;
}

// ---------- Échéances des méthodes de longue durée ----------

/** Échéance calculée depuis la date de pose et la durée saisie. */
export function echeanceMethode(methode: Methode): DateCivile | null {
  if (methode.dureeMois === null || methode.dureeMois <= 0) return null;
  return depuisDateLocale(addMonths(versDateLocale(methode.debut), methode.dureeMois));
}

export function joursAvantEcheance(methode: Methode, aujourdhui: DateCivile): number | null {
  const echeance = echeanceMethode(methode);
  return echeance === null ? null : ecartJours(aujourdhui, echeance);
}

// ---------- Conduite en cas d'oubli (seuils issus du contenu validé) ----------

export interface ParametresOubli {
  combinee: {
    /** Au-delà de ce nombre de comprimés oubliés : conduite « oubli important ». */
    oubliLegerMaxComprimes: number;
    /** Même seuil pour une pilule à 20 µg d'estrogène ou moins (ou dosage inconnu). */
    oubliLegerMaxComprimesFaibleDose: number;
    protectionJours: number;
    /** Nombre de derniers comprimés actifs formant la « dernière semaine » (D30). */
    derniereSemaineComprimes: number;
    joursRapportUrgence: number;
  };
  progestative: {
    retardHeuresClassique: number;
    retardHeuresDesogestrel: number;
    protectionJours: number;
    joursRapportUrgence: number;
  };
}

export type MessageOubli =
  | 'oubli.combinee.inactif'
  | 'oubli.combinee.leger'
  | 'oubli.combinee.important'
  | 'oubli.combinee.derniereSemaine'
  | 'oubli.progestative.dansDelai'
  | 'oubli.progestative.retard'
  | 'oubli.urgence';

export interface Conduite {
  messages: MessageOubli[];
  /** Jours de protection supplémentaire (préservatif), ou null. */
  protectionJours: number | null;
  envisagerUrgence: boolean;
}

export interface SituationCombinee {
  comprimesOublies: number;
  position: number;
  format: FormatPlaquette;
  /** Pilule à 20 µg d'estrogène ou moins, ou dosage inconnu (choix le plus protecteur). */
  faibleDose: boolean;
  /** Rapport dans les derniers jours (seuil du contenu). */
  rapportRecent: boolean;
}

export function conduiteCombinee(p: ParametresOubli['combinee'], s: SituationCombinee): Conduite {
  if (!estComprimeActif(s.format, s.position)) {
    return { messages: ['oubli.combinee.inactif'], protectionJours: null, envisagerUrgence: false };
  }
  const seuilLeger = s.faibleDose ? p.oubliLegerMaxComprimesFaibleDose : p.oubliLegerMaxComprimes;
  if (s.comprimesOublies <= seuilLeger) {
    return { messages: ['oubli.combinee.leger'], protectionJours: null, envisagerUrgence: false };
  }
  const messages: MessageOubli[] = ['oubli.combinee.important'];
  if (s.position > nombreActifs(s.format) - p.derniereSemaineComprimes) messages.push('oubli.combinee.derniereSemaine');
  if (s.rapportRecent) messages.push('oubli.urgence');
  return { messages, protectionJours: p.protectionJours, envisagerUrgence: s.rapportRecent };
}

export interface SituationProgestative {
  retardHeures: number;
  sousType: SousTypeProgestative;
  rapportRecent: boolean;
}

export function seuilRetardProgestative(
  p: ParametresOubli['progestative'],
  sousType: SousTypeProgestative,
): number {
  return sousType === 'desogestrel' ? p.retardHeuresDesogestrel : p.retardHeuresClassique;
}

export function conduiteProgestative(
  p: ParametresOubli['progestative'],
  s: SituationProgestative,
): Conduite {
  if (s.retardHeures < seuilRetardProgestative(p, s.sousType)) {
    return { messages: ['oubli.progestative.dansDelai'], protectionJours: null, envisagerUrgence: false };
  }
  const messages: MessageOubli[] = ['oubli.progestative.retard'];
  if (s.rapportRecent) messages.push('oubli.urgence');
  return { messages, protectionJours: p.protectionJours, envisagerUrgence: s.rapportRecent };
}
