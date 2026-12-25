import type { RappelPlanifie } from '@/domain/rappels';

/** Aperçu web : aucune notification n'est programmée (D18). */
export type EtatPermission = 'accordee' | 'refusee' | 'indisponible';

export async function configurerNotifications(_nomCanal: string): Promise<void> {}

export async function lirePermission(): Promise<EtatPermission> {
  return 'indisponible';
}

export async function demanderPermission(): Promise<EtatPermission> {
  return 'indisponible';
}

export async function alarmesExactesAccordees(): Promise<boolean> {
  return true;
}

export async function demanderAlarmesExactes(): Promise<boolean> {
  return true;
}

export function ouvrirReglagesSysteme(): void {}

export async function synchroniserNotifications(
  _plan: readonly RappelPlanifie[],
  _texte: (r: RappelPlanifie) => string,
): Promise<void> {}
