import { useEffect, useState } from 'react';
import { Platform, Pressable, View, type LayoutChangeEvent, type NativeSyntheticEvent, type TargetedEvent } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useTranslation } from 'react-i18next';

import { Icone, iconesMetier, ombres, Texte, useCouleurs, usePression, type LucideIcon } from '@/ui';

export const ongletsPrincipaux = ['aujourdhui', 'calendrier', 'contraception', 'moi'] as const;
export type Onglet = (typeof ongletsPrincipaux)[number];

const icones: Record<Onglet, LucideIcon> = {
  aujourdhui: iconesMetier.flux,
  calendrier: iconesMetier.calendrier,
  contraception: iconesMetier.contraception,
  moi: iconesMetier.moi,
};

const estOnglet = (nom: string): nom is Onglet => (ongletsPrincipaux as readonly string[]).includes(nom);

/** Pastille glissante derrière l'icône de l'onglet actif. */
const PASTILLE = { largeur: 60, hauteur: 32 };
/** Haut de l'icône dans une entrée (py-1.5 = 6 dp), pastille centrée sur l'icône de 24 dp. */
const HAUT_PASTILLE = 6 + 12 - PASTILLE.hauteur / 2;
const RESSORT = { damping: 18, stiffness: 220, mass: 0.8 };
const DOUX = { duration: 160, easing: Easing.out(Easing.cubic) };

/**
 * Anneau de focus seulement pour le clavier : sur le web, un clic donne aussi
 * le focus au bouton, d'où le filtre `:focus-visible`.
 */
function focusClavier(e: NativeSyntheticEvent<TargetedEvent>): boolean {
  if (Platform.OS !== 'web') return true;
  const cible = e.nativeEvent.target as unknown as { matches?: (selecteur: string) => boolean };
  return cible.matches?.(':focus-visible') ?? true;
}

interface PropsEntree {
  nom: Onglet;
  actif: boolean;
  onPress: () => void;
  onMesure: (x: number, y: number, largeur: number) => void;
}

/**
 * Entrée de la barre. États : appui (rétrécit), survol au pointeur (voile
 * léger, icône qui monte), focus clavier (anneau), actif (icône qui rebondit
 * à la sélection, point sous le libellé).
 */
function EntreeOnglet({ nom, actif, onPress, onMesure }: PropsEntree) {
  const { t } = useTranslation();
  const couleurs = useCouleurs();
  const reduit = useReducedMotion();
  const pression = usePression(0.94);
  const [focus, setFocus] = useState(false);
  const survol = useSharedValue(0);
  const rebond = useSharedValue(1);
  const libelle = t(`onglets.${nom}`);

  useEffect(() => {
    if (actif && !reduit) rebond.set(withSequence(withTiming(1.18, { duration: 140 }), withSpring(1, RESSORT)));
  }, [actif, reduit, rebond]);

  const styleVoile = useAnimatedStyle(() => ({ opacity: survol.get() * 0.08 }));
  const styleIcone = useAnimatedStyle(() => ({
    transform: [{ translateY: reduit ? 0 : -2 * survol.get() }, { scale: rebond.get() }],
  }));

  return (
    <Animated.View
      style={[{ flexGrow: 1, flexBasis: 'auto' }, pression.style]}
      onLayout={(e: LayoutChangeEvent) => onMesure(e.nativeEvent.layout.x, e.nativeEvent.layout.y, e.nativeEvent.layout.width)}
    >
      <Pressable
        testID={`onglet-${nom}`}
        accessibilityRole="tab"
        accessibilityLabel={libelle}
        accessibilityState={{ selected: actif }}
        onPress={onPress}
        onPressIn={pression.onPressIn}
        onPressOut={pression.onPressOut}
        onHoverIn={() => survol.set(withTiming(1, DOUX))}
        onHoverOut={() => survol.set(withTiming(0, DOUX))}
        onFocus={(e) => setFocus(focusClavier(e))}
        onBlur={() => setFocus(false)}
        className="min-h-14 items-center justify-center gap-1 px-1 py-1.5"
      >
        {/* Survol : voile très léger sur toute l'entrée. */}
        <Animated.View
          pointerEvents="none"
          style={[{ position: 'absolute', left: 2, right: 2, top: 2, bottom: 2, borderRadius: 18, backgroundColor: couleurs.encre }, styleVoile]}
        />
        {focus ? <View pointerEvents="none" className="absolute inset-0.5 rounded-2xl border-2 border-pervenche" /> : null}
        <Animated.View style={styleIcone}>
          <Icone icone={icones[nom]} taille={24} ton={actif ? 'encre' : 'encre-douce'} />
        </Animated.View>
        <Texte variante="petit" ton={actif ? 'encre' : 'encre-douce'} numberOfLines={1} maxFontSizeMultiplier={1.3}>
          {libelle}
        </Texte>
        {/* Actif : point sous le libellé, qui surgit à la sélection. */}
        <View className="h-1 items-center justify-center">
          {actif ? (
            <Animated.View entering={ZoomIn.springify().damping(12).reduceMotion(ReduceMotion.System)}>
              <View testID={`onglet-${nom}-point`} className="h-1 w-1 rounded-full bg-terre" />
            </Animated.View>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

/** Bouton rond central « Noter » : appui, survol (monte, le + pivote), focus clavier. */
function BoutonNoter({ onNoter }: { onNoter: () => void }) {
  const { t } = useTranslation();
  const reduit = useReducedMotion();
  const pression = usePression(0.92);
  const [focus, setFocus] = useState(false);
  const survol = useSharedValue(0);
  const styleSurvol = useAnimatedStyle(() => ({ transform: [{ translateY: reduit ? 0 : -3 * survol.get() }] }));
  const stylePlus = useAnimatedStyle(() => ({ transform: [{ rotate: `${reduit ? 0 : 90 * survol.get()}deg` }] }));

  return (
    <View className="items-center justify-end px-1 pb-3">
      <Animated.View style={[{ marginTop: -28 }, styleSurvol]}>
        <Animated.View style={pression.style}>
          <Pressable
            testID="onglet-noter"
            accessibilityRole="button"
            accessibilityLabel={t('accueil.noter')}
            onPress={onNoter}
            onPressIn={pression.onPressIn}
            onPressOut={pression.onPressOut}
            onHoverIn={() => survol.set(withTiming(1, DOUX))}
            onHoverOut={() => survol.set(withTiming(0, DOUX))}
            onFocus={(e) => setFocus(focusClavier(e))}
            onBlur={() => setFocus(false)}
            className={`h-16 w-16 items-center justify-center rounded-full bg-indigo ${focus ? 'border-4 border-pervenche' : ''}`}
            style={{ boxShadow: ombres.pastille }}
          >
            <Animated.View style={stylePlus}>
              <Icone icone={iconesMetier.ajouter} taille={24} ton="sur-indigo" />
            </Animated.View>
          </Pressable>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/**
 * Barre d'onglets (D41, D49) : deux onglets de chaque côté d'un bouton rond
 * « Noter » au centre. Chaque entrée prend la largeur de son libellé (jamais
 * tronqué) ; cibles de 56 dp, bouton central de 64 dp.
 * Une pastille glisse derrière l'icône de l'onglet actif ; l'actif est aussi
 * marqué par la couleur, le point et l'état lu au lecteur d'écran (jamais la
 * couleur seule). Mouvement réduit : la pastille saute, rien ne rebondit.
 */
export function BarreOnglets({ state, navigateToTab, insets, onNoter }: BottomTabBarProps & { onNoter: () => void }) {
  const couleurs = useCouleurs();
  const reduit = useReducedMotion();
  const entrees = state.routes.flatMap((route, index) => (estOnglet(route.name) ? [{ route, index, nom: route.name }] : []));
  const milieu = Math.ceil(entrees.length / 2);

  // Position de chaque entrée dans la barre, pour placer la pastille.
  const [mesures, setMesures] = useState<Record<string, { x: number; y: number; largeur: number }>>({});
  const actif = entrees.find((e) => e.index === state.index);
  const cible = actif ? mesures[actif.route.key] : undefined;

  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const visible = useSharedValue(0);
  useEffect(() => {
    if (!cible) return;
    const nx = cible.x + cible.largeur / 2 - PASTILLE.largeur / 2;
    const ny = cible.y + HAUT_PASTILLE;
    if (visible.get() === 0 || reduit) {
      // Première mesure : la pastille apparaît en place.
      x.set(nx);
      y.set(ny);
      visible.set(reduit ? 1 : withTiming(1, { duration: 220 }));
    } else {
      x.set(withSpring(nx, RESSORT));
      y.set(withSpring(ny, RESSORT));
    }
  }, [cible, reduit, x, y, visible]);
  const stylePastille = useAnimatedStyle(() => ({
    opacity: visible.get(),
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: 0.8 + 0.2 * visible.get() }],
  }));

  const entree = ({ route, index, nom }: (typeof entrees)[number]) => (
    <EntreeOnglet
      key={route.key}
      nom={nom}
      actif={state.index === index}
      onPress={() => {
        if (state.index !== index) navigateToTab(route.key);
      }}
      onMesure={(mx, my, largeur) =>
        setMesures((m) => {
          const avant = m[route.key];
          return avant && avant.x === mx && avant.y === my && avant.largeur === largeur ? m : { ...m, [route.key]: { x: mx, y: my, largeur } };
        })
      }
    />
  );

  return (
    <View
      accessibilityRole="tablist"
      className="flex-row items-end bg-fond px-1"
      style={{ paddingBottom: insets.bottom, boxShadow: ombres.douce }}
    >
      {/* Pastille de l'onglet actif, derrière les icônes. */}
      <Animated.View
        pointerEvents="none"
        testID="onglet-pastille"
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            width: PASTILLE.largeur,
            height: PASTILLE.hauteur,
            borderRadius: PASTILLE.hauteur / 2,
            backgroundColor: couleurs.lilas,
          },
          stylePastille,
        ]}
      />
      {entrees.slice(0, milieu).map(entree)}
      <BoutonNoter onNoter={onNoter} />
      {entrees.slice(milieu).map(entree)}
    </View>
  );
}
