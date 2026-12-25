import type { CycleComplet } from './cycle';
import { mediane } from './cycle';
import type { JourJournal, Symptome } from './types';

export interface SymptomeRecurrent {
  symptome: Symptome;
  /** Nombre de cycles où il apparaît au moins une fois. */
  cycles: number;
}

export interface Tendances {
  nbCycles: number;
  dureeMoyenne: number;
  dureeMediane: number;
  /** Écart entre le cycle le plus court et le plus long. */
  variabilite: number;
  plusCourt: number;
  plusLong: number;
  symptomesRecurrents: SymptomeRecurrent[];
}

export const MIN_CYCLES_TENDANCES = 2;

/** Tendances des cycles complets non exclus. `null` sous deux cycles complets. */
export function calculerTendances(
  cycles: readonly CycleComplet[],
  journal: readonly JourJournal[],
): Tendances | null {
  const retenus = cycles.filter((c) => !c.exclu);
  if (retenus.length < MIN_CYCLES_TENDANCES) return null;
  const durees = retenus.map((c) => c.duree);
  const compte = new Map<Symptome, number>();
  for (const c of retenus) {
    const vus = new Set<Symptome>();
    for (const j of journal) {
      if (j.date >= c.debut && j.date <= c.fin) j.symptomes.forEach((s) => vus.add(s));
    }
    vus.forEach((s) => compte.set(s, (compte.get(s) ?? 0) + 1));
  }
  const seuil = Math.ceil(retenus.length / 2);
  const symptomesRecurrents = [...compte.entries()]
    .filter(([, n]) => n >= seuil)
    .map(([symptome, n]) => ({ symptome, cycles: n }))
    .sort((a, b) => b.cycles - a.cycles || a.symptome.localeCompare(b.symptome));

  const plusCourt = Math.min(...durees);
  const plusLong = Math.max(...durees);
  return {
    nbCycles: retenus.length,
    dureeMoyenne: Math.round((durees.reduce((s, d) => s + d, 0) / durees.length) * 10) / 10,
    dureeMediane: mediane(durees),
    variabilite: plusLong - plusCourt,
    plusCourt,
    plusLong,
    symptomesRecurrents,
  };
}
