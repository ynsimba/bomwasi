import { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

/** Ressort du retour à la taille normale : vif, sans rebond marqué. */
const RESSORT = { damping: 15, stiffness: 320, mass: 0.6 };

/**
 * Retour tactile commun : l'élément rétrécit légèrement à l'appui et revient
 * avec un petit ressort. Le style se pose sur une `Animated.View` qui entoure
 * le `Pressable` (les vues animées ne reçoivent pas les classes NativeWind).
 * Mouvement réduit : aucun changement de taille.
 */
export function usePression(echelleAppui = 0.97) {
  const reduit = useReducedMotion();
  const echelle = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: echelle.get() }] }));
  return {
    style,
    onPressIn: () => {
      if (!reduit) echelle.set(withTiming(echelleAppui, { duration: 90 }));
    },
    onPressOut: () => {
      echelle.set(reduit ? 1 : withSpring(1, RESSORT));
    },
  };
}
