import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';

import type { Etats } from './Etats';
import { Icone } from './Icone';
import { iconesMetier } from './icons';
import type { NomJeton } from './jetons';
import { useEntree } from './Apparition';

/** Balancement amorti d'une cloche, en degrés. */
function secousse() {
  'worklet';
  return withSequence(
    withTiming(-16, { duration: 90 }),
    withTiming(14, { duration: 110 }),
    withTiming(-10, { duration: 100 }),
    withTiming(7, { duration: 90 }),
    withTiming(-3, { duration: 80 }),
    withTiming(0, { duration: 80 }),
  );
}

export interface PropsCloche {
  /** Un rappel est programmé : la cloche sonne à l'arrivée et porte un point. */
  active: boolean;
  /** États de l'élément touchable qui la contient : elle sonne au survol et à l'appui. */
  etats?: Etats;
  taille?: 22 | 24;
  ton?: NomJeton;
  /** Décalage du point par rapport au coin haut droit du conteneur, en dp. */
  retraitPoint?: number;
}

/**
 * Cloche des rappels (D51), dynamique : avec un rappel programmé, elle sonne
 * à l'arrivée et un point `terre` surgit ; elle sonne aussi au survol et à
 * l'appui de son conteneur. Pivot en haut, comme une vraie cloche. Le point
 * n'est jamais la seule information : le libellé dit le prochain rappel.
 * Mouvement réduit : immobile, le point reste.
 */
export function Cloche({ active, etats, taille = 22, ton = 'encre', retraitPoint = 0 }: PropsCloche) {
  const siMouvement = useEntree();
  const reduit = useReducedMotion();
  const angle = useSharedValue(0);

  useEffect(() => {
    if (active && !reduit) angle.set(withDelay(450, secousse()));
  }, [active, reduit, angle]);

  const survol = etats?.survol;
  const appui = etats?.appui;
  useAnimatedReaction(
    () => (survol && appui ? Math.max(survol.get(), appui.get()) > 0.5 : false),
    (maintenant, avant) => {
      if (maintenant && !avant && !reduit) angle.set(secousse());
    },
  );

  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.get()}deg` }] }));

  return (
    <>
      <Animated.View testID="cloche" style={[{ transformOrigin: '50% 12%' }, style]}>
        <Icone icone={iconesMetier.rappel} taille={taille} ton={ton} />
      </Animated.View>
      {active ? (
        <Animated.View
          entering={siMouvement(ZoomIn.delay(350).springify().damping(12).reduceMotion(ReduceMotion.System))}
          style={{ position: 'absolute', top: retraitPoint, right: retraitPoint }}
          pointerEvents="none"
        >
          <View testID="cloche-active" className="h-3 w-3 rounded-full border-2 border-fond bg-terre" />
        </Animated.View>
      ) : null}
    </>
  );
}
