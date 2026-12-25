import * as SecureStore from 'expo-secure-store';

import type { Coffre } from './coffre-type';

const options: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

/** Trousseau iOS / Keystore Android, jamais sauvegardé hors de l'appareil. */
export const coffre: Coffre = {
  lire: (cle) => SecureStore.getItemAsync(cle, options),
  ecrire: (cle, valeur) => SecureStore.setItemAsync(cle, valeur, options),
  effacer: (cle) => SecureStore.deleteItemAsync(cle, options),
};
