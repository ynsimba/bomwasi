import { Pressable, View } from 'react-native';
import { Tabs } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useTranslation } from 'react-i18next';

import { Icone, iconesMetier, Texte, useCouleurs, type LucideIcon } from '@/ui';

const onglets = ['aujourdhui', 'calendrier', 'contraception', 'moi'] as const;
type Onglet = (typeof onglets)[number];

const icones: Record<Onglet, LucideIcon> = {
  aujourdhui: iconesMetier.flux,
  calendrier: iconesMetier.calendrier,
  contraception: iconesMetier.contraception,
  moi: iconesMetier.moi,
};

const estOnglet = (nom: string): nom is Onglet => (onglets as readonly string[]).includes(nom);

/**
 * Barre d'onglets : chaque entrée prend la largeur de son libellé (14 px minimum,
 * jamais tronqué), filet de 1 px, aucune ombre. Cibles de 56 dp de haut.
 */
function BarreOnglets({ state, navigateToTab, insets }: BottomTabBarProps) {
  const { t } = useTranslation();
  return (
    <View
      accessibilityRole="tablist"
      className="flex-row border-t border-encre-douce/30 bg-surface px-1"
      style={{ paddingBottom: insets.bottom }}
    >
      {state.routes.map((route, index) => {
        if (!estOnglet(route.name)) return null;
        const actif = state.index === index;
        const libelle = t(`onglets.${route.name}`);
        return (
          <Pressable
            key={route.key}
            testID={`onglet-${route.name}`}
            accessibilityRole="tab"
            accessibilityLabel={libelle}
            accessibilityState={{ selected: actif }}
            onPress={() => {
              if (!actif) navigateToTab(route.key);
            }}
            className="min-h-14 grow basis-auto items-center justify-center gap-0.5 px-2 py-1.5 active:bg-indigo/10"
          >
            <Icone icone={icones[route.name]} taille={24} ton={actif ? 'indigo' : 'encre-douce'} />
            <Texte variante="petit" ton={actif ? 'indigo' : 'encre-douce'} numberOfLines={1} maxFontSizeMultiplier={1.3}>
              {libelle}
            </Texte>
            <View className={`h-0.5 w-6 rounded-full ${actif ? 'bg-indigo' : 'bg-transparent'}`} />
          </Pressable>
        );
      })}
    </View>
  );
}

export default function DispositionOnglets() {
  const couleurs = useCouleurs();
  return (
    <Tabs
      tabBar={(props) => <BarreOnglets {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: couleurs.fond } }}
    >
      {onglets.map((nom) => (
        <Tabs.Screen key={nom} name={nom} />
      ))}
    </Tabs>
  );
}
