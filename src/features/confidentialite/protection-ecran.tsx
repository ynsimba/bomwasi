import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, StyleSheet, View, type AppStateStatus } from 'react-native';
import * as ScreenCapture from 'expo-screen-capture';
import { useTranslation } from 'react-i18next';

import { doitVerrouiller } from '@/domain/verrou';
import { useSession } from '@/features/session/session';
import { Icone, iconesMetier } from '@/ui';

const CLE_CAPTURE = 'bomwasi';

/** Bloque captures et enregistrements d'écran (FLAG_SECURE sur Android), activé par défaut. */
export function useProtectionCaptures(): void {
  const bloquer = useSession((s) => s.reglages.bloquerCaptures);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const appliquer = async () => {
      try {
        if (bloquer) {
          await ScreenCapture.preventScreenCaptureAsync(CLE_CAPTURE);
          if (Platform.OS === 'ios') await ScreenCapture.enableAppSwitcherProtectionAsync();
        } else {
          await ScreenCapture.allowScreenCaptureAsync(CLE_CAPTURE);
          if (Platform.OS === 'ios') await ScreenCapture.disableAppSwitcherProtectionAsync();
        }
      } catch {
        // Module indisponible : le cache de premier plan reste actif.
      }
    };
    void appliquer();
  }, [bloquer]);
}

/** Verrouille au retour selon le délai choisi, et met à jour la date du jour. */
export function useVerrouillageAuto(): void {
  const passage = useRef<number | null>(null);
  useEffect(() => {
    const abonnement = AppState.addEventListener('change', (etat: AppStateStatus) => {
      const s = useSession.getState();
      if (etat === 'background') {
        passage.current = Date.now();
      } else if (etat === 'active') {
        s.rafraichirJour();
        if (doitVerrouiller(passage.current, Date.now(), s.reglages.delaiVerrouillage)) s.verrouiller();
        passage.current = null;
      }
    });
    return () => abonnement.remove();
  }, []);
}

/** Masque le contenu dès que l'application quitte le premier plan (aperçu du sélecteur d'applications). */
export function CacheApp() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(AppState.currentState !== 'active' && AppState.currentState != null);
  useEffect(() => {
    const abonnement = AppState.addEventListener('change', (etat) => setVisible(etat !== 'active'));
    return () => abonnement.remove();
  }, []);
  if (!visible || Platform.OS === 'web') return null;
  return (
    <View
      style={StyleSheet.absoluteFill}
      className="items-center justify-center bg-fond"
      accessible
      accessibilityLabel={t('verrou.masque')}
    >
      <Icone icone={iconesMetier.verrou} taille={24} ton="indigo" />
    </View>
  );
}
