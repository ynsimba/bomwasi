import { useState, type ReactNode } from 'react';
import { Platform, View, type NativeSyntheticEvent, type TargetedEvent } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useCouleurs } from './theme';

const RESSORT = { damping: 15, stiffness: 320, mass: 0.6 };
const DOUX = { duration: 160, easing: Easing.out(Easing.cubic) };

/**
 * Anneau de focus seulement pour le clavier : sur le web, un clic donne aussi
 * le focus au bouton, d'où le filtre `:focus-visible`.
 */
export function focusClavier(e: NativeSyntheticEvent<TargetedEvent>): boolean {
  if (Platform.OS !== 'web') return true;
  const cible = e.nativeEvent.target as unknown as { matches?: (selecteur: string) => boolean };
  return cible.matches?.(':focus-visible') ?? true;
}

export interface EtatAccessible {
  checked?: boolean;
  selected?: boolean;
  disabled?: boolean;
  expanded?: boolean;
}

/**
 * Attributs ARIA équivalents à `accessibilityState` (D57) : react-native-web
 * ne traduit pas `accessibilityState`, un lecteur d'écran du navigateur ne
 * saurait donc pas qu'une puce est cochée. À étaler sur le `Pressable`, à
 * côté d'`accessibilityState` qui reste la source pour iOS et Android.
 */
export function aria(etat: EtatAccessible) {
  return {
    ...(etat.checked !== undefined ? { 'aria-checked': etat.checked } : null),
    ...(etat.selected !== undefined ? { 'aria-selected': etat.selected } : null),
    ...(etat.disabled !== undefined ? { 'aria-disabled': etat.disabled } : null),
    ...(etat.expanded !== undefined ? { 'aria-expanded': etat.expanded } : null),
  };
}

export interface OptionsEtats {
  /** Échelle à l'appui. */
  echelle?: number;
  /** Montée au survol, en dp. */
  montee?: number;
}

export interface Etats {
  /** Style de la vue animée qui entoure le `Pressable` : appui et survol. */
  style: ReturnType<typeof useAnimatedStyle>;
  survol: SharedValue<number>;
  appui: SharedValue<number>;
  focus: boolean;
  /** À étaler sur le `Pressable`. */
  gestes: {
    onPressIn: () => void;
    onPressOut: () => void;
    onHoverIn: () => void;
    onHoverOut: () => void;
    onFocus: (e: NativeSyntheticEvent<TargetedEvent>) => void;
    onBlur: () => void;
  };
}

/**
 * États interactifs communs (D50), mêmes que la barre d'onglets (D49) :
 * appui (rétrécit, revient avec un ressort), survol au pointeur (monte),
 * focus clavier. Le voile et l'anneau sont dessinés par `CoucheEtats`,
 * l'élément final qui réagit par `Decalage`. Mouvement réduit : ni taille
 * ni montée ; voile et anneau restent.
 */
export function useEtats({ echelle = 0.97, montee = 0 }: OptionsEtats = {}): Etats {
  const reduit = useReducedMotion();
  const appui = useSharedValue(0);
  const survol = useSharedValue(0);
  const [focus, setFocus] = useState(false);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: reduit ? 0 : -montee * survol.get() }, { scale: reduit ? 1 : 1 - (1 - echelle) * appui.get() }],
  }));
  return {
    style,
    survol,
    appui,
    focus,
    gestes: {
      onPressIn: () => appui.set(withTiming(1, { duration: 90 })),
      onPressOut: () => appui.set(reduit ? withTiming(0, { duration: 120 }) : withSpring(0, RESSORT)),
      onHoverIn: () => survol.set(withTiming(1, DOUX)),
      onHoverOut: () => survol.set(withTiming(0, DOUX)),
      onFocus: (e) => setFocus(focusClavier(e)),
      onBlur: () => setFocus(false),
    },
  };
}

export interface PropsCoucheEtats {
  etats: Etats;
  /** Rayon des coins de l'élément. */
  rayon: number;
  /** Voile clair sur un fond sombre (bouton principal), foncé sinon. */
  sombre?: boolean;
}

/**
 * Couches d'état posées dans le `Pressable` : voile (6 % au survol, 10 % à
 * l'appui) et anneau de focus clavier. Ne capte aucun toucher.
 */
export function CoucheEtats({ etats, rayon, sombre = false }: PropsCoucheEtats) {
  const couleurs = useCouleurs();
  const { survol, appui } = etats;
  const style = useAnimatedStyle(() => ({ opacity: Math.max(survol.get() * 0.06, appui.get() * 0.1) }));
  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[
          { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: rayon, backgroundColor: sombre ? couleurs.fond : couleurs.encre },
          style,
        ]}
      />
      {etats.focus ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: rayon, borderWidth: 3, borderColor: couleurs.pervenche }}
        />
      ) : null}
    </>
  );
}

export interface PropsDecalage {
  etats: Etats;
  x?: number;
  y?: number;
  /** Échelle atteinte au survol (puce qui grossit). */
  echelle?: number;
  children: ReactNode;
}

/** Élément qui réagit au survol : se déplace (flèche, chevron, pastille d'icône) ou grossit (puce). */
export function Decalage({ etats, x = 0, y = 0, echelle = 1, children }: PropsDecalage) {
  const reduit = useReducedMotion();
  const { survol } = etats;
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: reduit ? 0 : x * survol.get() },
      { translateY: reduit ? 0 : y * survol.get() },
      { scale: reduit ? 1 : 1 + (echelle - 1) * survol.get() },
    ],
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}
