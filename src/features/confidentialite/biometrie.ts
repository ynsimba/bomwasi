import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';

/** Empreinte ou visage disponibles et enregistrés sur l'appareil. */
export async function biometrieDisponible(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
  } catch {
    return false;
  }
}

/** Demande l'empreinte ou le visage, sans repli sur le code du téléphone. */
export async function authentifier(message: string, annuler: string): Promise<boolean> {
  try {
    const r = await LocalAuthentication.authenticateAsync({
      promptMessage: message,
      cancelLabel: annuler,
      disableDeviceFallback: true,
    });
    return r.success;
  } catch {
    return false;
  }
}
