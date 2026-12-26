import { useState } from 'react';
import { Tabs } from 'expo-router';

import { FeuilleNoter } from '@/features/journal/FeuilleNoter';
import { BarreOnglets, ongletsPrincipaux } from '@/features/navigation/BarreOnglets';
import { useSession } from '@/features/session/session';
import { useCouleurs } from '@/ui';

export default function DispositionOnglets() {
  const couleurs = useCouleurs();
  const jour = useSession((s) => s.jour);
  const [noter, setNoter] = useState(false);
  return (
    <>
    <Tabs
      tabBar={(props) => <BarreOnglets {...props} onNoter={() => setNoter(true)} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: couleurs.fond } }}
    >
      {ongletsPrincipaux.map((nom) => (
        <Tabs.Screen key={nom} name={nom} />
      ))}
    </Tabs>
    <FeuilleNoter date={noter ? jour : null} onFermer={() => setNoter(false)} />
    </>
  );
}
