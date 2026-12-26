import { useEffect, useRef, type ReactNode } from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { aria, CoucheEtats, Decalage, useEtats } from './Etats';
import { Icone } from './Icone';
import type { LucideIcon } from './icons';
import { ombres } from './jetons';
import { Texte } from './Texte';
import { useCouleurs } from './theme';

export interface OptionSegment<V extends string | number> {
  valeur: V;
  libelle: string;
  icone?: LucideIcon;
  /** Visuel au-dessus du libellé à la place d'une icône (ex. « Aa » à la taille de l'option). */
  visuel?: (choisi: boolean) => ReactNode;
  testID?: string;
}

export interface PropsChoixSegmente<V extends string | number> {
  /** Nom du groupe lu au lecteur d'écran. */
  libelle: string;
  options: readonly OptionSegment<V>[];
  valeur: V;
  onChoisir: (valeur: V) => void;
  /** `colonne` : options empilées (libellés longs), la pastille glisse verticalement. */
  sens?: 'ligne' | 'colonne';
  testID?: string;
}

const RESSORT = { damping: 18, stiffness: 240, mass: 0.8 };

interface Mesure {
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
}

function Segment<V extends string | number>({
  option,
  choisi,
  colonne,
  onChoisir,
  onMesure,
}: {
  option: OptionSegment<V>;
  choisi: boolean;
  colonne: boolean;
  onChoisir: () => void;
  onMesure: (m: Mesure) => void;
}) {
  const reduit = useReducedMotion();
  const etats = useEtats({ echelle: 0.95 });
  // L'icône rebondit une fois quand le segment devient le choix (pas au montage).
  const rebond = useSharedValue(1);
  const premier = useRef(true);
  useEffect(() => {
    if (premier.current) {
      premier.current = false;
      return;
    }
    if (choisi && !reduit) rebond.set(withSequence(withTiming(1.2, { duration: 130 }), withSpring(1, RESSORT)));
  }, [choisi, reduit, rebond]);
  const styleRebond = useAnimatedStyle(() => ({ transform: [{ scale: rebond.get() }] }));

  const visuel = option.visuel ? (
    option.visuel(choisi)
  ) : option.icone ? (
    <Icone icone={option.icone} taille={22} ton={choisi ? 'sur-indigo' : 'encre'} />
  ) : null;

  return (
    <Animated.View
      style={[colonne ? null : { flex: 1 }, etats.style]}
      onLayout={(e: LayoutChangeEvent) => {
        const { x, y, width, height } = e.nativeEvent.layout;
        onMesure({ x, y, largeur: width, hauteur: height });
      }}
    >
      <Pressable
        testID={option.testID}
        accessibilityRole="radio"
        accessibilityLabel={option.libelle}
        accessibilityState={{ checked: choisi }}
        {...aria({ checked: choisi })}
        onPress={onChoisir}
        {...etats.gestes}
        className={
          colonne
            ? 'min-h-12 flex-row items-center gap-3 rounded-3xl px-4 py-3'
            : 'min-h-12 flex-1 items-center justify-center gap-1 rounded-3xl px-2 py-2'
        }
      >
        {choisi ? null : <CoucheEtats etats={etats} rayon={24} />}
        {visuel ? (
          <Decalage etats={etats} y={-2}>
            <Animated.View style={styleRebond}>{visuel}</Animated.View>
          </Decalage>
        ) : null}
        {colonne ? (
          <View className="flex-1">
            <Texte variante="corps" ton={choisi ? 'sur-indigo' : 'encre'}>
              {option.libelle}
            </Texte>
          </View>
        ) : (
          <Texte variante="petit" ton={choisi ? 'sur-indigo' : 'encre'} className="text-center">
            {option.libelle}
          </Texte>
        )}
      </Pressable>
    </Animated.View>
  );
}

/**
 * Choix unique en segments (D58) : une pastille indigo glisse avec un ressort
 * sous l'option choisie, dont le texte passe en clair et l'icône rebondit
 * (la pastille entoure l'option : jamais la couleur seule). Chaque segment a
 * les états communs (D50) : voile, appui, icône qui monte au survol, focus
 * clavier. Seule la position de la pastille est animée (transform) ; sa
 * taille suit celle du segment sans transition. Mouvement réduit : la
 * pastille saute, rien ne rebondit.
 */
export function ChoixSegmente<V extends string | number>({
  libelle,
  options,
  valeur,
  onChoisir,
  sens = 'ligne',
  testID,
}: PropsChoixSegmente<V>) {
  const colonne = sens === 'colonne';
  const c = useCouleurs();
  const reduit = useReducedMotion();
  const mesures = useRef(new Map<V, Mesure>());
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const largeur = useSharedValue(0);
  const hauteur = useSharedValue(0);
  const visible = useSharedValue(0);

  const placer = (cible: V, anime: boolean) => {
    const m = mesures.current.get(cible);
    if (!m) return;
    x.set(anime && !reduit ? withSpring(m.x, RESSORT) : m.x);
    y.set(anime && !reduit ? withSpring(m.y, RESSORT) : m.y);
    largeur.set(m.largeur);
    hauteur.set(m.hauteur);
    visible.set(1);
  };

  useEffect(() => {
    placer(valeur, true);
    // `placer` ne lit que des références stables : seule la valeur choisie déclenche le glissement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valeur]);

  const pastille = useAnimatedStyle(() => ({
    opacity: visible.get(),
    width: largeur.get(),
    height: hauteur.get(),
    transform: [{ translateX: x.get() }, { translateY: y.get() }],
  }));

  return (
    <View testID={testID} accessibilityRole="radiogroup" accessibilityLabel={libelle} className={`${colonne ? '' : 'flex-row'} gap-1 rounded-[28px] bg-fond p-1`}>
      <Animated.View
        pointerEvents="none"
        testID={testID ? `${testID}-pastille` : undefined}
        style={[{ position: 'absolute', left: 0, top: 0, borderRadius: 24, backgroundColor: c.indigo, boxShadow: ombres.pastille }, pastille]}
      />
      {options.map((option) => (
        <Segment
          key={String(option.valeur)}
          option={option}
          choisi={option.valeur === valeur}
          colonne={colonne}
          onChoisir={() => onChoisir(option.valeur)}
          onMesure={(m) => {
            mesures.current.set(option.valeur, m);
            // Mesure (première, ou après un changement de taille du texte) : la pastille se cale sans glisser.
            if (option.valeur === valeur) placer(valeur, false);
          }}
        />
      ))}
    </View>
  );
}
