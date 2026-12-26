import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

export interface PropsApparition {
  /** Attente avant le fondu, en millisecondes. */
  delai?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/**
 * Fondu léger vers le haut au montage. Changer la `key` du composant le rejoue.
 * Mouvement réduit : le contenu est affiché tout de suite.
 */
export function Apparition({ delai = 0, style, children }: PropsApparition) {
  const reduit = useReducedMotion();
  const v = useSharedValue(reduit ? 1 : 0);
  useEffect(() => {
    if (!reduit) v.set(withDelay(delai, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) })));
  }, [reduit, delai, v]);
  const anime = useAnimatedStyle(() => ({ opacity: v.get(), transform: [{ translateY: (1 - v.get()) * 10 }] }));
  return <Animated.View style={[style, anime]}>{children}</Animated.View>;
}
