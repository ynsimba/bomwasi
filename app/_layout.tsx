import '../global.css';
import '@/i18n';

import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useCouleurs, useSchema } from '@/ui';

void SplashScreen.preventAutoHideAsync();

/** Polices embarquées dans l'application : aucun téléchargement (DECISIONS D6). */
const polices = {
  'Bricolage-600': require('../assets/fonts/BricolageGrotesque_600SemiBold.ttf'),
  'Bricolage-700': require('../assets/fonts/BricolageGrotesque_700Bold.ttf'),
  'NotoSans-400': require('../assets/fonts/NotoSans_400Regular.ttf'),
  'NotoSans-500': require('../assets/fonts/NotoSans_500Medium.ttf'),
  'NotoSans-600': require('../assets/fonts/NotoSans_600SemiBold.ttf'),
};

export default function Racine() {
  const [chargees, erreur] = useFonts(polices);
  const schema = useSchema();
  const couleurs = useCouleurs();

  useEffect(() => {
    if (chargees || erreur) void SplashScreen.hideAsync();
  }, [chargees, erreur]);

  // En cas d'échec (improbable, fichiers locaux), on continue avec la police système.
  if (!chargees && !erreur) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style={schema === 'sombre' ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            contentStyle: { backgroundColor: couleurs.fond },
          }}
        />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
