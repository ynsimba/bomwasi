import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Tabs } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useTranslation } from 'react-i18next';

import { FeuilleNoter } from '@/features/journal/FeuilleNoter';
import { useSession } from '@/features/session/session';
import { Icone, iconesMetier, ombres, Texte, useCouleurs, usePression, type LucideIcon } from '@/ui';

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
 * Barre d'onglets (D41) : deux onglets de chaque côté d'un bouton rond « Noter »
 * au centre. Chaque entrée prend la largeur de son libellé (jamais tronqué).
 * Cibles de 56 dp de haut ; le bouton central fait 64 dp.
 */
function BarreOnglets({ state, navigateToTab, insets, onNoter }: BottomTabBarProps & { onNoter: () => void }) {
  const { t } = useTranslation();
  const pressionNoter = usePression(0.92);
  const entrees = state.routes.flatMap((route, index) => (estOnglet(route.name) ? [{ route, index, nom: route.name }] : []));
  const milieu = Math.ceil(entrees.length / 2);

  const onglet = ({ route, index, nom }: (typeof entrees)[number]) => {
    const actif = state.index === index;
    const libelle = t(`onglets.${nom}`);
    return (
      <Pressable
        key={route.key}
        testID={`onglet-${nom}`}
        accessibilityRole="tab"
        accessibilityLabel={libelle}
        accessibilityState={{ selected: actif }}
        onPress={() => {
          if (!actif) navigateToTab(route.key);
        }}
        className="min-h-14 grow basis-auto items-center justify-center gap-1 px-1 py-1.5 active:opacity-70"
      >
        <Icone icone={icones[nom]} taille={24} ton={actif ? 'encre' : 'encre-douce'} />
        <Texte variante="petit" ton={actif ? 'encre' : 'encre-douce'} numberOfLines={1} maxFontSizeMultiplier={1.3}>
          {libelle}
        </Texte>
      </Pressable>
    );
  };

  return (
    <View
      accessibilityRole="tablist"
      className="flex-row items-end bg-fond px-1"
      style={{ paddingBottom: insets.bottom, boxShadow: ombres.douce }}
    >
      {entrees.slice(0, milieu).map(onglet)}
      <View className="items-center justify-end px-1 pb-2">
        <Animated.View style={[{ marginTop: -28 }, pressionNoter.style]}>
          <Pressable
            testID="onglet-noter"
            accessibilityRole="button"
            accessibilityLabel={t('accueil.noter')}
            onPress={onNoter}
            onPressIn={pressionNoter.onPressIn}
            onPressOut={pressionNoter.onPressOut}
            className="h-16 w-16 items-center justify-center rounded-full bg-indigo"
            style={{ boxShadow: ombres.pastille }}
          >
            <Icone icone={iconesMetier.ajouter} taille={24} ton="sur-indigo" />
          </Pressable>
        </Animated.View>
      </View>
      {entrees.slice(milieu).map(onglet)}
    </View>
  );
}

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
      {onglets.map((nom) => (
        <Tabs.Screen key={nom} name={nom} />
      ))}
    </Tabs>
    <FeuilleNoter date={noter ? jour : null} onFermer={() => setNoter(false)} />
    </>
  );
}
