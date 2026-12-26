import { useEffect, useId } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { cheminArc, pointSurCercle } from '@/features/accueil/anneau';
import { Apparition, libelleNombre, ombres, Texte, useCouleurs, type NomJeton } from '@/ui';

const TAILLE = 280;
const EPAISSEUR = 60;
/** Plus petite que l'épaisseur : la bulle tient dans la piste sans masquer les petites parts. */
const TAILLE_BULLE = 56;
const RAYON = TAILLE / 2 - EPAISSEUR / 2 - 8;
/** Demi-écart entre deux parts, en degrés. */
const ECART = 1.5;
/** Tour complet du tracé à l'arrivée sur l'écran. */
const DUREE_TRACE = 1100;
const DUREE_TRANSITION = 550;
const TRANSITION = Easing.inOut(Easing.cubic);
const REBOND = Easing.out(Easing.back(2));

const PathAnime = Animated.createAnimatedComponent(Path);

export interface ValeursTendances {
  /** Durée médiane du cycle, en jours. */
  cycle: number;
  /** Durée médiane des règles, en jours. */
  regles: number;
  /** Écart entre le cycle le plus court et le plus long. */
  variation: number;
  nbCycles: number;
}

export interface PartAnneau {
  cle: 'cycle' | 'variation' | 'regles';
  jours: number;
  debut: number;
  fin: number;
}

/**
 * Parts de l'anneau, en degrés depuis midi : règles, puis variation, puis le
 * reste du cycle. Chaque part garde au moins 48° pour rester visible sous sa bulle.
 */
export function partsTendances({ cycle, regles, variation }: ValeursTendances): PartAnneau[] {
  const brutes = [
    { cle: 'regles' as const, jours: regles, poids: Math.max(regles, 1) },
    { cle: 'variation' as const, jours: variation, poids: variation },
    { cle: 'cycle' as const, jours: cycle, poids: Math.max(cycle - regles - variation, 1) },
  ].filter((p) => p.poids > 0);
  const total = brutes.reduce((s, p) => s + p.poids, 0);
  const minimum = 48;
  // Les petites parts reçoivent d'abord le minimum, le reste est réparti au prorata.
  const petites = brutes.map((p) => (p.poids / total) * 360 < minimum);
  const reste = 360 - minimum * petites.filter(Boolean).length;
  const poidsGrands = brutes.reduce((s, p, i) => (petites[i] ? s : s + p.poids), 0);
  const angles = brutes.map((p, i) => (petites[i] ? minimum : (p.poids / poidsGrands) * reste));
  let curseur = 0;
  return brutes.map((p, i) => {
    const etendue = angles[i] ?? 0;
    const part = { cle: p.cle, jours: p.jours, debut: curseur, fin: curseur + etendue };
    curseur += etendue;
    return part;
  });
}

const couleursParts: Record<PartAnneau['cle'], readonly [NomJeton, NomJeton]> = {
  cycle: ['bleu', 'pervenche'],
  variation: ['rose', 'lilas'],
  regles: ['terre', 'rose'],
};

const pastilleLegende: Record<PartAnneau['cle'], string> = {
  cycle: 'bg-pervenche',
  variation: 'bg-rose',
  regles: 'bg-terre',
};

/** Bornes affichées d'une part : un léger écart la sépare de ses voisines. */
function bornes(p: PartAnneau, seule: boolean): [number, number] {
  return seule ? [p.debut, p.fin] : [p.debut + ECART, p.fin - ECART];
}

/** Bornes qui glissent vers leurs nouvelles valeurs quand les données changent. */
function useBornesAnimees([debut, fin]: [number, number], reduit: boolean): [SharedValue<number>, SharedValue<number>] {
  const a = useSharedValue(debut);
  const b = useSharedValue(fin);
  useEffect(() => {
    if (reduit) {
      a.set(debut);
      b.set(fin);
      return;
    }
    a.set(withTiming(debut, { duration: DUREE_TRANSITION, easing: TRANSITION }));
    b.set(withTiming(fin, { duration: DUREE_TRANSITION, easing: TRANSITION }));
  }, [debut, fin, reduit, a, b]);
  return [a, b];
}

interface PropsPart {
  part: PartAnneau;
  seule: boolean;
  trace: SharedValue<number>;
  reduit: boolean;
  stroke: string;
}

/** Part de l'anneau, découverte par le tracé (sens horaire depuis midi). */
function PartAnimee({ part, seule, trace, reduit, stroke }: PropsPart) {
  const [a, b] = useBornesAnimees(bornes(part, seule), reduit);
  const proprietes = useAnimatedProps(() => {
    const fin = Math.max(a.get(), Math.min(b.get(), trace.get()));
    return { d: cheminArc(TAILLE / 2, RAYON, a.get(), fin), strokeOpacity: trace.get() > a.get() ? 1 : 0 };
  });
  return <PathAnime testID={`part-${part.cle}`} animatedProps={proprietes} stroke={stroke} strokeWidth={EPAISSEUR} fill="none" />;
}

/**
 * Bulle centrée sur la piste, au milieu de sa part. Elle surgit quand le tracé
 * atteint ce milieu et glisse si la part change.
 */
function BulleAnimee({ part, seule, reduit }: { part: PartAnneau; seule: boolean; reduit: boolean }) {
  const { t } = useTranslation();
  const couleurs = useCouleurs();
  const [debut, fin] = bornes(part, seule);
  const milieu = (debut + fin) / 2;
  const angle = useSharedValue(milieu);
  const surgit = useSharedValue(reduit ? 1 : 0);
  useEffect(() => {
    if (reduit) surgit.set(1);
    else surgit.set(withDelay((milieu / 360) * DUREE_TRACE, withTiming(1, { duration: 360, easing: REBOND })));
    // Une seule fois, à l'arrivée : ensuite la bulle suit sa part sans resurgir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduit, surgit]);
  useEffect(() => {
    angle.set(reduit ? milieu : withTiming(milieu, { duration: DUREE_TRANSITION, easing: TRANSITION }));
  }, [milieu, reduit, angle]);
  const style = useAnimatedStyle(() => {
    const p = pointSurCercle(TAILLE / 2, RAYON, angle.get());
    return {
      opacity: Math.min(1, surgit.get()),
      transform: [{ translateX: p.x - TAILLE_BULLE / 2 }, { translateY: p.y - TAILLE_BULLE / 2 }, { scale: surgit.get() }],
    };
  });
  return (
    <Animated.View
      testID={`bulle-${part.cle}`}
      style={[
        {
          position: 'absolute',
          left: 0,
          top: 0,
          width: TAILLE_BULLE,
          height: TAILLE_BULLE,
          borderRadius: TAILLE_BULLE / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: couleurs.fond,
          boxShadow: ombres.pastille,
        },
        style,
      ]}
    >
      <Texte variante="corps-fort" className="text-center" maxFontSizeMultiplier={1.25}>
        {libelleNombre(t, part.jours)}
      </Texte>
      <Texte variante="petit" className="-mt-0.5 text-center" maxFontSizeMultiplier={1.25}>
        {t('accueil.anneau.jours', { count: part.jours })}
      </Texte>
    </Animated.View>
  );
}

/**
 * Anneau des tendances (D41, D45) : parts séparées par un léger écart, bulles
 * centrées sur la piste au milieu de chaque part, résumé au centre.
 * À l'arrivée, l'anneau se trace depuis midi et chaque bulle surgit quand le
 * tracé l'atteint ; quand les valeurs changent, parts et bulles glissent.
 */
export function AnneauTendances({ valeurs }: { valeurs: ValeursTendances }) {
  const { t } = useTranslation();
  const couleurs = useCouleurs();
  const reduit = useReducedMotion();
  const ids = useId().replace(/[^a-zA-Z0-9]/g, '');
  const centre = TAILLE / 2;
  const parts = partsTendances(valeurs);
  const seule = parts.length === 1;
  const jours = (n: number) => `${libelleNombre(t, n)} ${t('accueil.anneau.jours', { count: n })}`;
  const libelle = t('tendances.anneauResume', {
    cycle: jours(valeurs.cycle),
    regles: jours(valeurs.regles),
    variation: jours(valeurs.variation),
    cycles: t('tendances.surCycles', { count: valeurs.nbCycles }),
  });

  const trace = useSharedValue(reduit ? 360 : 0);
  useEffect(() => {
    if (reduit) trace.set(360);
    else trace.set(withTiming(360, { duration: DUREE_TRACE, easing: TRANSITION }));
  }, [reduit, trace]);

  // Le centre tient dans le trou de l'anneau, bulles comprises.
  const trou = RAYON - EPAISSEUR / 2 - 6;

  return (
    <View className="items-center gap-6">
      <View testID="anneau-tendances" accessible accessibilityRole="summary" accessibilityLabel={libelle} style={{ width: TAILLE, height: TAILLE }}>
        <Svg width={TAILLE} height={TAILLE}>
          <Defs>
            {parts.map((p) => (
              <LinearGradient key={p.cle} id={`${p.cle}${ids}`} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={couleurs[couleursParts[p.cle][0]]} />
                <Stop offset="1" stopColor={couleurs[couleursParts[p.cle][1]]} />
              </LinearGradient>
            ))}
          </Defs>
          <Circle cx={centre} cy={centre} r={RAYON} stroke={couleurs.surface} strokeWidth={EPAISSEUR} fill="none" />
          {parts.map((p) => (
            <PartAnimee key={p.cle} part={p} seule={seule} trace={trace} reduit={reduit} stroke={`url(#${p.cle}${ids})`} />
          ))}
        </Svg>

        <View
          className="absolute items-center justify-center"
          style={{ left: centre - trou, top: centre - trou, width: trou * 2, height: trou * 2 }}
        >
          <Apparition delai={300} style={{ alignItems: 'center', gap: 4 }}>
            <Texte variante="titre-3" className="text-center">
              {t('tendances.dureeCycle')}
            </Texte>
            <View className="flex-row items-center justify-center gap-1.5">
              <View className="h-2.5 w-2.5 rounded-full bg-feuille" />
              <Texte variante="petit" ton="encre-douce" className="text-center">
                {t('tendances.surCycles', { count: valeurs.nbCycles })}
              </Texte>
            </View>
          </Apparition>
        </View>

        {parts.map((p) => (
          <BulleAnimee key={p.cle} part={p} seule={seule} reduit={reduit} />
        ))}
      </View>

      <View
        className="w-full flex-row px-ecran"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {parts.map(({ cle }, i) => (
          <Apparition key={cle} delai={DUREE_TRACE * 0.6 + i * 90} style={{ flex: 1 }}>
            <View className="items-center gap-1.5 px-1">
              <View className={`h-3 w-3 rounded-full ${pastilleLegende[cle]}`} />
              <Texte variante="petit" className="text-center">
                {t(`tendances.legende.${cle}`)}
              </Texte>
            </View>
          </Apparition>
        ))}
      </View>
    </View>
  );
}
