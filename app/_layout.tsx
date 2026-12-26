import '../global.css';
import '@/i18n';

import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { CacheApp, useProtectionCaptures, useVerrouillageAuto } from '@/features/confidentialite/protection-ecran';
import { Verrou } from '@/features/confidentialite/Verrou';
import { useSynchroRappels } from '@/features/contraception/synchro';
// Inscrit le nettoyage des exports temporaires dans l'effacement total, dès le lancement.
import '@/features/donnees/partage';
import { EcranErreurBase } from '@/features/session/EcranErreurBase';
import { useSession } from '@/features/session/session';
import { useCouleurs, usePreferences, useSchema, type ChoixTheme } from '@/ui';

void SplashScreen.preventAutoHideAsync();

/** Polices embarquées dans l'application : aucun téléchargement (DECISIONS D6). */
const polices = {
  'Bricolage-600': require('../assets/fonts/BricolageGrotesque_600SemiBold.ttf'),
  'Bricolage-700': require('../assets/fonts/BricolageGrotesque_700Bold.ttf'),
  'NotoSans-400': require('../assets/fonts/NotoSans_400Regular.ttf'),
  'NotoSans-500': require('../assets/fonts/NotoSans_500Medium.ttf'),
  'NotoSans-600': require('../assets/fonts/NotoSans_600SemiBold.ttf'),
};

const themes: Record<'system' | 'light' | 'dark', ChoixTheme> = {
  system: 'systeme',
  light: 'clair',
  dark: 'sombre',
};

/** Applique la langue et le thème enregistrés. */
function useAppliquerReglages() {
  const langue = useSession((s) => s.reglages.langue);
  const theme = useSession((s) => s.reglages.theme);
  const echelle = useSession((s) => s.reglages.echelleTexte);
  useEffect(() => {
    if (langue) usePreferences.getState().choisirLangue(langue);
  }, [langue]);
  useEffect(() => {
    usePreferences.getState().choisirEchelle(echelle);
  }, [echelle]);
  useEffect(() => {
    usePreferences.getState().choisirTheme(themes[theme]);
  }, [theme]);
}

/**
 * Web : `darkMode: 'class'` exige la classe `dark` sur la racine du document,
 * que NativeWind ne pose pas pour le thème système (DECISIONS D25).
 */
function useClasseSombreWeb() {
  const schema = useSchema();
  const theme = useSession((s) => s.reglages.theme);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', schema === 'sombre');
  }, [schema, theme]);
}

function Contenu() {
  const couleurs = useCouleurs();
  const phase = useSession((s) => s.phase);
  const verrouille = useSession((s) => s.verrouille);
  useAppliquerReglages();
  // Après useAppliquerReglages : colorScheme.set('system') retire la classe.
  useClasseSombreWeb();
  useProtectionCaptures();
  useVerrouillageAuto();
  useSynchroRappels();

  if (phase === 'erreur') return <EcranErreurBase />;

  return (
    <>
      <View
        className="flex-1"
        importantForAccessibility={verrouille ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={verrouille}
      >
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            contentStyle: { backgroundColor: couleurs.fond },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Protected guard={phase === 'demarrage'}>
            <Stack.Screen name="(demarrage)" />
          </Stack.Protected>
          <Stack.Protected guard={phase === 'pret'}>
            <Stack.Screen name="(onglets)" />
            <Stack.Screen name="tendances" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="methode" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="oubli" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="rappels" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="rapport" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="rapports/index" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="rapports/[id]" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="urgence/index" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="urgence/[id]" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="urgence/pas-voulu" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="profil" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="securite" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="donnees" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="sante" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="comprendre" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="article/[id]" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="aide" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="a-propos" options={{ animation: 'slide_from_right' }} />
          </Stack.Protected>
        </Stack>
      </View>
      {verrouille ? <Verrou /> : null}
      <CacheApp />
    </>
  );
}

export default function Racine() {
  const [chargees, erreurPolices] = useFonts(polices);
  const schema = useSchema();
  const phase = useSession((s) => s.phase);
  const pret = (chargees || erreurPolices) && phase !== 'chargement';

  useEffect(() => {
    void useSession.getState().demarrer();
  }, []);

  useEffect(() => {
    if (pret) void SplashScreen.hideAsync();
  }, [pret]);

  // L'écran de lancement reste affiché pendant l'ouverture de la base.
  if (!pret) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style={schema === 'sombre' ? 'light' : 'dark'} />
        <Contenu />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
