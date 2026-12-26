import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';

/** Nom affiché selon l'appareil : Face ID et Touch ID sur iPhone, empreinte ou visage ailleurs (D79). */
export type TypeBiometrie = 'faceId' | 'touchId' | 'empreinte' | 'visage' | 'autre';

/** Empreinte ou visage disponibles et enregistrés sur l'appareil. */
export async function biometrieDisponible(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
  } catch {
    return false;
  }
}

/** Choisit le nom à afficher d'après les capteurs déclarés par le système. */
export function choisirTypeBiometrie(os: string, types: readonly LocalAuthentication.AuthenticationType[]): TypeBiometrie {
  const visage = types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);
  const empreinte = types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT);
  if (os === 'ios') return visage ? 'faceId' : empreinte ? 'touchId' : 'autre';
  if (empreinte && !visage) return 'empreinte';
  if (visage && !empreinte) return 'visage';
  return 'autre';
}

/** Type de biométrie utilisable, ou null si l'appareil n'en a pas ou rien n'est enregistré. */
export async function typeBiometrie(): Promise<TypeBiometrie | null> {
  if (!(await biometrieDisponible())) return null;
  try {
    return choisirTypeBiometrie(Platform.OS, await LocalAuthentication.supportedAuthenticationTypesAsync());
  } catch {
    return 'autre';
  }
}

export function estVisage(type: TypeBiometrie | null): boolean {
  return type === 'faceId' || type === 'visage';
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
