import { Stack } from 'expo-router';

import { useCouleurs } from '@/ui';

export default function DispositionDemarrage() {
  const couleurs = useCouleurs();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: couleurs.fond },
      }}
    />
  );
}
