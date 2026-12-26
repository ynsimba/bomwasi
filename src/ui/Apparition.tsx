import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

export interface PropsApparition {
  /** Attente avant le fondu, en millisecondes. */
  delai?: number;
  /** Point de départ du glissement, en dp (par défaut 10 dp plus bas). */
  depuis?: { x?: number; y?: number };
  /** Durée du glissement, en millisecondes. */
  duree?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/**
 * Fondu avec glissement au montage : vers le haut par défaut, depuis le côté
 * avec `depuis={{ x }}`. Changer la `key` du composant le rejoue.
 * Mouvement réduit : le contenu est affiché tout de suite.
 */
export function Apparition({ delai = 0, depuis, duree = 420, style, children }: PropsApparition) {
  const dx = depuis?.x ?? 0;
  const dy = depuis?.y ?? (depuis ? 0 : 10);
  const reduit = useReducedMotion();
  const v = useSharedValue(reduit ? 1 : 0);
  useEffect(() => {
    if (!reduit) v.set(withDelay(delai, withTiming(1, { duration: duree, easing: Easing.out(Easing.cubic) })));
  }, [reduit, delai, duree, v]);
  const anime = useAnimatedStyle(() => ({
    opacity: v.get(),
    transform: [{ translateX: (1 - v.get()) * dx }, { translateY: (1 - v.get()) * dy }],
  }));
  return <Animated.View style={[style, anime]}>{children}</Animated.View>;
}

/**
 * Animation d'entrée (`entering`) à n'utiliser qu'avec ce filtre : en mouvement réduit, aucune.
 * Reanimated, quand il saute une entrée réglée sur `ReduceMotion.System`, laisse parfois la vue
 * à son état initial (opacité 0) : écran d'accueil vide sur Android avec « Supprimer les animations » (D72).
 */
export function useEntree() {
  const reduit = useReducedMotion();
  return <T,>(animation: T): T | undefined => (reduit ? undefined : animation);
}
