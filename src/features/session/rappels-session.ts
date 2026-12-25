import { planifierRappels, type RappelPlanifie } from '@/domain/rappels';
import { methodesAEcheance } from '@/domain/types';

import { methodeCourante, plaquetteEnCours } from './selecteurs';
import type { Donnees } from './session';

/** Plan des notifications à partir des données de la session. */
export function planSession(d: Donnees, jour: string, maintenant: Date): RappelPlanifie[] {
  const methode = methodeCourante(d.methodes, jour);
  return planifierRappels({
    reglages: d.reglages.rappels,
    maintenant,
    plaquette: plaquetteEnCours(d, jour),
    prises: d.prises,
    methodeAEcheance: methode && methodesAEcheance.has(methode.type) ? methode : null,
    ponctuels: d.ponctuels,
  });
}
