import { ajouterJours, comparer, ecartJours, type DateCivile } from './dates';
import { fluxRegles, type Flux } from './types';

/** Suite de jours de règles. */
export interface Episode {
  debut: DateCivile;
  fin: DateCivile;
}

export interface CycleComplet {
  debut: DateCivile;
  /** Veille des règles suivantes. */
  fin: DateCivile;
  duree: number;
  /** Moins de 21 jours ou plus de 45 jours. */
  atypique: boolean;
  /** Exclu du calcul après confirmation de l'utilisatrice. */
  exclu: boolean;
}

export type Confiance = 'faible' | 'moyenne' | 'bonne';

export interface Fourchette {
  debut: DateCivile;
  fin: DateCivile;
}

export interface Prediction {
  dernierDebut: DateCivile;
  /** Dernier jour de règles noté de cet épisode (règles en cours : jusqu'ici). */
  finDernieresRegles: DateCivile;
  /** Jour du cycle aujourd'hui (1 = premier jour des règles). */
  jourCycle: number;
  dureePrevue: number;
  dureeRegles: number;
  marge: number;
  confiance: Confiance;
  /** Date estimée la plus probable (centre de la fourchette). */
  prochainesReglesEstimees: DateCivile;
  /** Fourchette complète des prochaines règles : jamais un point unique. */
  prochainesRegles: Fourchette;
  ovulation: DateCivile | null;
  fertilite: Fourchette | null;
  reglesEnCours: boolean;
  /** Jours écoulés après la fin de la fourchette (0 si pas de retard). */
  retard: number;
  nbCyclesUtilises: number;
}

export const DUREE_MIN_TYPIQUE = 21;
export const DUREE_MAX_TYPIQUE = 45;
export const DUREE_CYCLE_DEFAUT = 28;
export const DUREE_REGLES_DEFAUT = 5;
export const NB_CYCLES_MEDIANE = 6;
/** Fiabilité visée par la fourchette des prochaines règles (D85). */
export const FIABILITE_VISEE = 0.9;
/** Cycles complets nécessaires pour une fourchette tirée des cycles notés (sinon marge par défaut). */
export const CYCLES_MIN_FOURCHETTE = 3;
/**
 * Marge sans assez de cycles notés : ± 7 jours autour de 28 couvre 21 à 35 jours, l'étendue des cycles
 * réguliers jugée normale par la source de l'article du cycle (NHS). Cible, non mesurée.
 */
export const MARGE_SANS_DONNEES = 7;
/** Écart-type minimal : des durées notées au jour près ne disent pas qu'un cycle ne varie jamais. */
export const ECART_TYPE_MIN = 1;
/**
 * Quantile 95 % de la loi de Student selon les degrés de liberté (n − 1) : intervalle de prédiction
 * bilatéral à 90 % pour le prochain cycle, de 3 à 6 cycles notés.
 */
const STUDENT_95: Readonly<Record<number, number>> = { 2: 2.92, 3: 2.353, 4: 2.132, 5: 2.015 };

/** Deux jours de règles séparés par au plus 2 jours sans règles font partie du même épisode. */
export const ECART_MAX_EPISODE = 3;

export function mediane(valeurs: readonly number[]): number {
  if (valeurs.length === 0) throw new RangeError('Médiane d’une liste vide');
  const tri = [...valeurs].sort((a, b) => a - b);
  const milieu = Math.floor(tri.length / 2);
  return tri.length % 2 === 1
    ? (tri[milieu] as number)
    : ((tri[milieu - 1] as number) + (tri[milieu] as number)) / 2;
}

/** Écart-type d'échantillon (n − 1). */
export function ecartType(valeurs: readonly number[]): number {
  if (valeurs.length < 2) throw new RangeError('Écart-type : au moins deux valeurs');
  const moyenne = valeurs.reduce((a, b) => a + b, 0) / valeurs.length;
  return Math.sqrt(valeurs.reduce((a, v) => a + (v - moyenne) ** 2, 0) / (valeurs.length - 1));
}

/**
 * Demi-largeur de la fourchette des prochaines règles, visant 90 % (D85) : intervalle de prédiction
 * de Student, t × s × √(1 + 1/n), arrondi au jour supérieur. Moins de 3 cycles : marge par défaut.
 * Vérifié par simulation (cycles de loi normale, écart-type de 1 à 5 jours) : au moins 90 %.
 */
export function margeFourchette(durees: readonly number[]): number {
  const n = durees.length;
  const t = STUDENT_95[n - 1];
  if (n < CYCLES_MIN_FOURCHETTE || t === undefined) return MARGE_SANS_DONNEES;
  const s = Math.max(ecartType(durees), ECART_TYPE_MIN);
  return Math.ceil(t * s * Math.sqrt(1 + 1 / n));
}

/** Regroupe les jours de règles (hors spotting) en épisodes. */
export function episodesRegles(jours: readonly { date: DateCivile; flux: Flux | null }[]): Episode[] {
  const dates = jours
    .filter((j) => j.flux !== null && fluxRegles.has(j.flux))
    .map((j) => j.date)
    .sort(comparer);
  const episodes: Episode[] = [];
  for (const d of dates) {
    const dernier = episodes[episodes.length - 1];
    if (dernier && ecartJours(dernier.fin, d) <= ECART_MAX_EPISODE) {
      if (d > dernier.fin) dernier.fin = d;
    } else {
      episodes.push({ debut: d, fin: d });
    }
  }
  return episodes;
}

export function estAtypique(duree: number): boolean {
  return duree < DUREE_MIN_TYPIQUE || duree > DUREE_MAX_TYPIQUE;
}

/** Cycles terminés : du premier jour des règles à la veille des règles suivantes. */
export function cyclesComplets(
  episodes: readonly Episode[],
  exclusions: ReadonlySet<DateCivile> = new Set(),
): CycleComplet[] {
  const cycles: CycleComplet[] = [];
  for (let i = 0; i + 1 < episodes.length; i += 1) {
    const debut = (episodes[i] as Episode).debut;
    const suivant = (episodes[i + 1] as Episode).debut;
    const duree = ecartJours(debut, suivant);
    cycles.push({
      debut,
      fin: ajouterJours(suivant, -1),
      duree,
      atypique: estAtypique(duree),
      exclu: exclusions.has(debut),
    });
  }
  return cycles;
}

export interface EntreePrediction {
  jours: readonly { date: DateCivile; flux: Flux | null }[];
  exclusions?: ReadonlySet<DateCivile>;
  dureeCycleDeclaree?: number | null;
  dureeReglesDeclaree?: number | null;
  /** Méthode hormonale déclarée : ni ovulation ni fertilité. */
  hormonale?: boolean;
  aujourdhui: DateCivile;
}

/** Prédiction du cycle. `null` tant qu'aucunes règles ne sont notées. */
export function predire(entree: EntreePrediction): Prediction | null {
  const episodes = episodesRegles(entree.jours);
  const dernier = episodes[episodes.length - 1];
  if (!dernier) return null;

  const utilises = cyclesComplets(episodes, entree.exclusions)
    .filter((c) => !c.exclu)
    .slice(-NB_CYCLES_MEDIANE)
    .map((c) => c.duree);

  // Durée : médiane des cycles notés dès 2 cycles, sinon durée déclarée ou 28 jours.
  const dureePrevue = utilises.length >= 2 ? Math.round(mediane(utilises)) : (entree.dureeCycleDeclaree ?? DUREE_CYCLE_DEFAUT);
  // Fourchette visant 90 % ; la confiance dit si elle est étroite, jamais si elle est juste (D85).
  const marge = margeFourchette(utilises);
  const confiance: Confiance =
    utilises.length < CYCLES_MIN_FOURCHETTE ? 'faible' : utilises.length >= 4 && marge <= 4 ? 'bonne' : 'moyenne';

  const durees = episodes.slice(-NB_CYCLES_MEDIANE).map((e) => ecartJours(e.debut, e.fin) + 1);
  const dureeRegles =
    episodes.length >= 2
      ? Math.round(mediane(durees))
      : (entree.dureeReglesDeclaree ?? DUREE_REGLES_DEFAUT);

  const estimee = ajouterJours(dernier.debut, dureePrevue);
  const prochainesRegles = {
    debut: ajouterJours(estimee, -marge),
    fin: ajouterJours(estimee, marge),
  };

  const hormonale = entree.hormonale ?? false;
  const ovulation = hormonale ? null : ajouterJours(estimee, -14);
  const fertilite = ovulation
    ? {
        debut: ajouterJours(ovulation, -5 - marge),
        fin: ajouterJours(ovulation, 1 + marge),
      }
    : null;

  const aujourdhui = entree.aujourdhui;
  return {
    dernierDebut: dernier.debut,
    finDernieresRegles: dernier.fin,
    jourCycle: ecartJours(dernier.debut, aujourdhui) + 1,
    dureePrevue,
    dureeRegles,
    marge,
    confiance,
    prochainesReglesEstimees: estimee,
    prochainesRegles,
    ovulation,
    fertilite,
    reglesEnCours: aujourdhui >= dernier.debut && aujourdhui <= dernier.fin,
    retard: Math.max(0, ecartJours(prochainesRegles.fin, aujourdhui)),
    nbCyclesUtilises: utilises.length,
  };
}

/** Proposer un test après 7 jours de retard sur la fin de la fourchette (SPEC §7). */
export const JOURS_RETARD_TEST = 7;

export function proposerTestApresRetard(prediction: Prediction | null): boolean {
  return prediction !== null && prediction.retard >= JOURS_RETARD_TEST;
}

export type NatureJour = 'regles' | 'regles_estimees' | 'fertile_estimee' | 'spotting' | 'autre';

/**
 * Message du jour sur la grossesse (D83) : dans ou hors de la période fertile estimée.
 * Null sans période fertile calculée (aucune donnée, méthode hormonale) : jamais de
 * « risque moins élevé » sans estimation derrière, et jamais de jour « sans risque ».
 */
export function probabiliteGrossesseDuJour(date: DateCivile, prediction: Prediction | null): 'plus_elevee' | 'moins_elevee' | null {
  if (!prediction?.fertilite) return null;
  return date >= prediction.fertilite.debut && date <= prediction.fertilite.fin ? 'plus_elevee' : 'moins_elevee';
}

/** Nature d'un jour pour l'affichage (réel ou estimé). */
export function natureJour(
  date: DateCivile,
  journal: ReadonlyMap<DateCivile, Flux | null>,
  prediction: Prediction | null,
): NatureJour {
  const flux = journal.get(date) ?? null;
  if (flux !== null && fluxRegles.has(flux)) return 'regles';
  if (flux === 'spotting') return 'spotting';
  if (!prediction) return 'autre';
  // Fin probable des règles en cours : jours à venir seulement, jamais les jours passés non notés.
  const aujourdhuiPrediction = ajouterJours(prediction.dernierDebut, prediction.jourCycle - 1);
  const finEnCours = ajouterJours(prediction.dernierDebut, prediction.dureeRegles - 1);
  if (prediction.reglesEnCours && date > aujourdhuiPrediction && date <= finEnCours) return 'regles_estimees';
  const finEstimee = ajouterJours(prediction.prochainesReglesEstimees, prediction.dureeRegles - 1);
  if (date >= prediction.prochainesReglesEstimees && date <= finEstimee && date > prediction.dernierDebut) {
    return 'regles_estimees';
  }
  if (prediction.fertilite && date >= prediction.fertilite.debut && date <= prediction.fertilite.fin) {
    return 'fertile_estimee';
  }
  return 'autre';
}
