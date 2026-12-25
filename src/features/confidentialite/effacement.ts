import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import { useBrouillonDemarrage } from '@/features/session/demarrage';
import { useSession } from '@/features/session/session';

const nettoyages: (() => Promise<void>)[] = [];

/** Permet à une fonctionnalité (exports temporaires…) de participer à l'effacement total. */
export function enregistrerNettoyage(nettoyage: () => Promise<void>): void {
  nettoyages.push(nettoyage);
}

/** Efface la base, la clé, le PIN, les rappels programmés et les fichiers temporaires. */
export async function effacerToutesLesDonnees(): Promise<void> {
  if (Platform.OS !== 'web') {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch {
      // Aucun rappel programmé : rien à annuler.
    }
  }
  for (const n of nettoyages) {
    try {
      await n();
    } catch {
      // Un fichier déjà absent ne bloque pas l'effacement.
    }
  }
  useBrouillonDemarrage.getState().reinitialiser();
  await useSession.getState().effacerTout();
}
