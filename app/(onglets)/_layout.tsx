import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Icone, iconesMetier, Texte, useCouleurs, type LucideIcon } from '@/ui';

type Onglet = 'aujourdhui' | 'calendrier' | 'contraception' | 'moi';

const icones: Record<Onglet, LucideIcon> = {
  aujourdhui: iconesMetier.flux,
  calendrier: iconesMetier.calendrier,
  contraception: iconesMetier.contraception,
  moi: iconesMetier.moi,
};

export default function DispositionOnglets() {
  const { t } = useTranslation();
  const couleurs = useCouleurs();
  const options = (nom: Onglet) => ({
    title: t(`onglets.${nom}`),
    tabBarAccessibilityLabel: t(`onglets.${nom}`),
    tabBarButtonTestID: `onglet-${nom}`,
    tabBarIcon: ({ focused }: { focused: boolean }) => (
      <Icone icone={icones[nom]} taille={24} ton={focused ? 'indigo' : 'encre-douce'} />
    ),
    tabBarLabel: ({ focused }: { focused: boolean }) => (
      <Texte variante="petit" ton={focused ? 'indigo' : 'encre-douce'} numberOfLines={1}>
        {t(`onglets.${nom}`)}
      </Texte>
    ),
  });

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: couleurs.fond },
        tabBarStyle: {
          backgroundColor: couleurs.surface,
          borderTopColor: couleurs['encre-douce'],
          borderTopWidth: 1,
          minHeight: 64,
          paddingTop: 6,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarItemStyle: { minHeight: 48 },
      }}
    >
      <Tabs.Screen name="aujourdhui" options={options('aujourdhui')} />
      <Tabs.Screen name="calendrier" options={options('calendrier')} />
      <Tabs.Screen name="contraception" options={options('contraception')} />
      <Tabs.Screen name="moi" options={options('moi')} />
    </Tabs>
  );
}
