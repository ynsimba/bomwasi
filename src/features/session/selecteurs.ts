import { predire, type Prediction } from '@/domain/cycle';
import type { DateCivile } from '@/domain/dates';
import { plaquetteCourante as plaquetteDeMethode } from '@/domain/pilule';
import { methodesHormonales, type Methode, type Plaquette } from '@/domain/types';

import type { Donnees } from './session';

/** Méthode en cours : la plus récente commencée, sans fin ou finie après aujourd'hui. */
export function methodeCourante(methodes: readonly Methode[], jour: DateCivile): Methode | null {
  const enCours = methodes.filter((m) => m.debut <= jour && (m.fin === null || m.fin >= jour));
  return enCours[enCours.length - 1] ?? null;
}

export function estHormonale(methode: Methode | null): boolean {
  return methode !== null && methodesHormonales.has(methode.type);
}

export function predictionDe(d: Pick<Donnees, 'journal' | 'exclusions' | 'reglages' | 'methodes'>, jour: DateCivile): Prediction | null {
  return predire({
    jours: d.journal,
    exclusions: d.exclusions,
    dureeCycleDeclaree: d.reglages.dureeCycle,
    dureeReglesDeclaree: d.reglages.dureeRegles,
    hormonale: estHormonale(methodeCourante(d.methodes, jour)),
    aujourdhui: jour,
  });
}

export function plaquetteEnCours(
  d: Pick<Donnees, 'methodes' | 'plaquettes'>,
  jour: DateCivile,
): Plaquette | null {
  const m = methodeCourante(d.methodes, jour);
  if (!m || (m.type !== 'pilule_combinee' && m.type !== 'pilule_progestative')) return null;
  return plaquetteDeMethode(d.plaquettes, m.id, jour);
}
