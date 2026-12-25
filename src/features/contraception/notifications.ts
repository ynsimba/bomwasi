import { Linking, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';

import type { RappelPlanifie } from '@/domain/rappels';

export type EtatPermission = 'accordee' | 'refusee' | 'indisponible';

const CANAL = 'rappels';
let configure = false;

/** Comportement au premier plan et canal Android (nom neutre). */
export async function configurerNotifications(nomCanal: string): Promise<void> {
  if (!configure) {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    configure = true;
  }
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CANAL, {
      name: nomCanal,
      importance: AndroidImportance.HIGH,
      lockscreenVisibility: AndroidNotificationVisibility.PRIVATE,
    });
  }
}

export async function lirePermission(): Promise<EtatPermission> {
  const r = await Notifications.getPermissionsAsync();
  return r.granted ? 'accordee' : 'refusee';
}

/** Demandée seulement quand l'utilisatrice active un rappel (SPEC §9). */
export async function demanderPermission(): Promise<EtatPermission> {
  const actuel = await Notifications.getPermissionsAsync();
  if (actuel.granted) return 'accordee';
  if (!actuel.canAskAgain) return 'refusee';
  const r = await Notifications.requestPermissionsAsync();
  return r.granted ? 'accordee' : 'refusee';
}

/** Android 12+ : sans alarmes exactes, l'heure peut varier. */
export async function alarmesExactesAccordees(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  return (await Notifications.getExactAlarmPermissionsAsync()).granted;
}

export async function demanderAlarmesExactes(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  return (await Notifications.requestExactAlarmPermissionsAsync()).granted;
}

export function ouvrirReglagesSysteme(): void {
  void Linking.openSettings();
}

/** Annule tout puis reprogramme le plan : appelé à chaque ouverture et à chaque changement. */
export async function synchroniserNotifications(
  plan: readonly RappelPlanifie[],
  texte: (r: RappelPlanifie) => string,
): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if ((await lirePermission()) !== 'accordee') return;
  for (const r of plan) {
    await Notifications.scheduleNotificationAsync({
      identifier: r.id,
      content: { title: texte(r), data: {} },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.quand, channelId: CANAL },
    });
  }
}
