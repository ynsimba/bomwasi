import type { TFunction } from 'i18next';

import type { CleNotification, RappelPlanifie } from '@/domain/rappels';

/** Seuls textes autorisés (SPEC §9) : jamais le motif du rappel. */
export function texteNotification(
  t: TFunction,
  r: Pick<RappelPlanifie, 'cle' | 'variables'>,
  masquerNom: boolean,
): string {
  const cle: `${CleNotification}${'' | 'SansNom'}` = masquerNom ? `${r.cle}SansNom` : r.cle;
  return t(`notifications.${cle}`, { heure: r.variables.heure ?? '' });
}
