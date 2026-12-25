import { ActivityIndicator, Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { Icone } from './Icone';
import type { LucideIcon } from './icons';
import { Texte, type TonTexte } from './Texte';
import { useCouleurs } from './theme';

export type VarianteBouton = 'principal' | 'secondaire' | 'discret';

export interface PropsBouton {
  libelle: string;
  onPress: () => void;
  variante?: VarianteBouton;
  icone?: LucideIcon;
  desactive?: boolean;
  chargement?: boolean;
  aide?: string;
  testID?: string;
}

const fonds: Record<VarianteBouton, string> = {
  principal: 'bg-indigo border border-indigo',
  secondaire: 'bg-surface border border-indigo',
  discret: 'bg-transparent border border-transparent',
};

const tonsTexte: Record<VarianteBouton, TonTexte> = {
  principal: 'sur-indigo',
  secondaire: 'indigo',
  discret: 'indigo',
};

/** Bouton : hauteur ≥ 48 dp, rayon 14, échelle 0,98 à l'appui (sauf mouvement réduit). */
export function Bouton({
  libelle,
  onPress,
  variante = 'principal',
  icone,
  desactive = false,
  chargement = false,
  aide,
  testID,
}: PropsBouton) {
  const { t } = useTranslation();
  const couleurs = useCouleurs();
  const mouvementReduit = useReducedMotion();
  const echelle = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: echelle.get() }] }));
  const inactif = desactive || chargement;
  const ton = tonsTexte[variante];

  return (
    <Animated.View style={style}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={libelle}
        accessibilityHint={chargement ? t('commun.chargement') : aide}
        accessibilityState={{ disabled: inactif, busy: chargement }}
        disabled={inactif}
        onPress={onPress}
        onPressIn={() => {
          if (!mouvementReduit) echelle.set(withTiming(0.98, { duration: 90 }));
        }}
        onPressOut={() => {
          echelle.set(withTiming(1, { duration: mouvementReduit ? 0 : 140 }));
        }}
        className={`min-h-12 flex-row items-center justify-center gap-2 rounded-bouton px-5 py-3 ${fonds[variante]} ${desactive ? 'opacity-50' : ''}`}
      >
        {chargement ? (
          <ActivityIndicator color={couleurs[ton]} />
        ) : icone ? (
          <Icone icone={icone} taille={22} ton={ton} />
        ) : null}
        <View className="shrink">
          <Texte variante="corps-fort" ton={ton} className="text-center">
            {libelle}
          </Texte>
        </View>
      </Pressable>
    </Animated.View>
  );
}
