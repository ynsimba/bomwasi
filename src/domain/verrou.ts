/** Nombre d'erreurs autorisées avant les délais d'attente. */
export const ERREURS_AVANT_DELAI = 5;
export const DELAI_MAX_SECONDES = 3600;
export const LONGUEUR_PIN = 6;

/** Délai d'attente croissant après 5 erreurs : 30 s, 60 s, 120 s… plafonné à 1 h. */
export function delaiAttenteSecondes(nbErreurs: number): number {
  if (nbErreurs < ERREURS_AVANT_DELAI) return 0;
  return Math.min(30 * 2 ** (nbErreurs - ERREURS_AVANT_DELAI), DELAI_MAX_SECONDES);
}

export function estPinValide(pin: string): boolean {
  return new RegExp(`^\\d{${LONGUEUR_PIN}}$`).test(pin);
}

/** Délais de verrouillage proposés, en secondes (0 = immédiat). */
export const delaisVerrouillage = [0, 60, 300] as const;
export type DelaiVerrouillage = (typeof delaisVerrouillage)[number];

/** Faut-il verrouiller au retour au premier plan ? */
export function doitVerrouiller(
  passageArrierePlan: number | null,
  retour: number,
  delaiSecondes: number,
): boolean {
  if (passageArrierePlan === null) return false;
  return retour - passageArrierePlan >= delaiSecondes * 1000;
}
