import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { aria, CoucheEtats, useEtats } from './Etats';
import { Icone } from './Icone';
import type { LucideIcon } from './icons';
import { ombres } from './jetons';
import { Texte } from './Texte';
import { useCouleurs } from './theme';

export interface PropsInterrupteur {
  libelle: string;
  aide?: string;
  valeur: boolean;
  onChange: (valeur: boolean) => void;
  desactive?: boolean;
  /** Icône dans une pastille ronde en tête de ligne, comme `LigneListe`. */
  icone?: LucideIcon;
  testID?: string;
}

const LARGEUR = 52;
const HAUTEUR = 32;
const PASTILLE = 24;
const MARGE = (HAUTEUR - PASTILLE) / 2;
const COURSE = LARGEUR - PASTILLE - MARGE * 2;
const RESSORT = { damping: 16, stiffness: 260, mass: 0.7 };

/**
 * Ligne pleine largeur avec interrupteur (D56) ; toute la ligne est la cible
 * (>= 48 dp) et porte le rôle « switch ». États communs (D50) : voile sur la
 * ligne, appui qui la rétrécit à peine, focus clavier ; au survol la pastille
 * grossit, à l'appui elle s'étire. Basculer : la pastille glisse avec un
 * ressort et le fond indigo apparaît en fondu (la position de la pastille
 * porte l'état, pas la seule couleur). Mouvement réduit : la pastille change
 * de côté sans ressort ni déformation.
 */
export function Interrupteur({ libelle, aide, valeur, onChange, desactive = false, icone, testID }: PropsInterrupteur) {
  const c = useCouleurs();
  const reduit = useReducedMotion();
  const etats = useEtats({ echelle: 0.985 });
  const actif = useSharedValue(valeur ? 1 : 0);
  useEffect(() => {
    const cible = valeur ? 1 : 0;
    actif.set(reduit ? withTiming(cible, { duration: 120 }) : withSpring(cible, RESSORT));
  }, [valeur, reduit, actif]);

  const { survol, appui } = etats;
  const fond = useAnimatedStyle(() => ({ opacity: actif.get() }));
  const pastille = useAnimatedStyle(() => {
    const grossit = reduit ? 0 : 0.1 * survol.get() * (1 - appui.get());
    return {
      transform: [
        { translateX: MARGE + COURSE * actif.get() },
        { scaleX: 1 + grossit + (reduit ? 0 : 0.25 * appui.get()) },
        { scaleY: 1 + grossit },
      ],
    };
  });

  return (
    <Animated.View style={desactive ? null : etats.style}>
      <Pressable
        testID={testID}
        accessibilityRole="switch"
        accessibilityLabel={libelle}
        accessibilityHint={aide}
        accessibilityState={{ checked: valeur, disabled: desactive }}
        {...aria({ checked: valeur, disabled: desactive })}
        disabled={desactive}
        onPress={() => onChange(!valeur)}
        {...(desactive ? {} : etats.gestes)}
        className={`min-h-14 flex-row items-center gap-4 px-5 py-3 ${desactive ? 'opacity-50' : ''}`}
      >
        <CoucheEtats etats={etats} rayon={0} />
        {icone ? (
          <View className="h-10 w-10 items-center justify-center rounded-full bg-fond">
            <Icone icone={icone} taille={22} ton="encre" />
          </View>
        ) : null}
        <View className="flex-1 gap-1">
          <Texte variante="corps">{libelle}</Texte>
          {aide ? (
            <Texte variante="petit" ton="encre-douce">
              {aide}
            </Texte>
          ) : null}
        </View>
        <View
          testID={testID ? `${testID}-piste` : undefined}
          style={{ width: LARGEUR, height: HAUTEUR, borderRadius: HAUTEUR / 2, backgroundColor: c['encre-douce'] }}
        >
          <Animated.View
            pointerEvents="none"
            style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: HAUTEUR / 2, backgroundColor: c.indigo }, fond]}
          />
          <Animated.View
            testID={testID ? `${testID}-pastille` : undefined}
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                left: 0,
                top: MARGE,
                width: PASTILLE,
                height: PASTILLE,
                borderRadius: PASTILLE / 2,
                backgroundColor: c.fond,
                boxShadow: ombres.pastille,
              },
              pastille,
            ]}
          />
        </View>
      </Pressable>
    </Animated.View>
  );
}
