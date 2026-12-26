import { Stack } from 'expo-router';

import { useSession } from '@/features/session/session';
import { useCouleurs } from '@/ui';

/** Présentation et compte d'abord ; les questions seulement une fois le compte créé (D74). */
export default function DispositionDemarrage() {
  const couleurs = useCouleurs();
  const pinActif = useSession((s) => s.pinActif);
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: couleurs.fond },
      }}
    >
      <Stack.Screen name="presentation" options={{ animation: 'fade' }} />
      <Stack.Screen name="compte" />
      <Stack.Screen name="creer-compte" />
      <Stack.Screen name="connexion" />
      <Stack.Protected guard={pinActif}>
        <Stack.Screen name="naissance" options={{ animation: 'fade' }} />
        <Stack.Screen name="dernieres-regles" />
        <Stack.Screen name="durees" />
        <Stack.Screen name="contraception" />
      </Stack.Protected>
    </Stack>
  );
}
