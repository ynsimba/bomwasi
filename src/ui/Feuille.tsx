import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Icone } from './Icone';
import { iconesInterface } from './icons';
import { CoucheEtats, useEtats } from './Etats';
import { Texte } from './Texte';
import { useEntree } from './Apparition';

export interface PropsFeuille {
  visible: boolean;
  titre: string;
  onFermer: () => void;
  children: ReactNode;
  testID?: string;
}

const DUREE_ENTREE = 260;

/**
 * Feuille montante : rayon 28 en haut, entrée en 260 ms (immédiate si le
 * mouvement est réduit dans le système), fermeture par le voile, la croix ou
 * le bouton retour d'Android.
 */
export function Feuille({ visible, titre, onFermer, children, testID }: PropsFeuille) {
  const siMouvement = useEntree();
  const { t } = useTranslation();
  const marges = useSafeAreaInsets();
  const etatsFermer = useEtats({ echelle: 0.9 });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onFermer}
    >
      <View className="flex-1 justify-end" testID={testID}>
        {/* Les vues animées ne reçoivent pas les classes NativeWind : la vue animée porte l'entrée, la vue interne le style. */}
        <Animated.View
          entering={siMouvement(FadeIn.duration(DUREE_ENTREE).reduceMotion(ReduceMotion.System))}
          style={StyleSheet.absoluteFill}
        >
          <Pressable
            className="flex-1 bg-voile/60"
            accessibilityRole="button"
            accessibilityLabel={t('commun.fermer')}
            onPress={onFermer}
          />
        </Animated.View>
        <Animated.View
          entering={siMouvement(SlideInDown.duration(DUREE_ENTREE).reduceMotion(ReduceMotion.System))}
          accessibilityViewIsModal
          style={{ maxHeight: '92%' }}
        >
          <View
            className="shrink rounded-t-feuille bg-fond"
            style={{ paddingBottom: marges.bottom + 20 }}
          >
          <View className="items-center pt-3">
            <View className="h-1.5 w-12 rounded-full bg-encre/15" />
          </View>
          <View className="flex-row items-center justify-between gap-2 pb-2 pl-5 pr-3 pt-2">
            <View className="shrink">
              <Texte variante="titre-3">{titre}</Texte>
            </View>
            <Animated.View style={etatsFermer.style}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('commun.fermer')}
                onPress={onFermer}
                {...etatsFermer.gestes}
                className="h-12 w-12 items-center justify-center rounded-full bg-surface"
              >
                <CoucheEtats etats={etatsFermer} rayon={24} />
                <Icone icone={iconesInterface.fermer} />
              </Pressable>
            </Animated.View>
          </View>
          <ScrollView className="grow-0" contentContainerClassName="px-5 pb-2 gap-4">
            {children}
          </ScrollView>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
