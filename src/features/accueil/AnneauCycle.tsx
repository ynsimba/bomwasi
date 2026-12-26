import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import type { Prediction } from '@/domain/cycle';
import type { DateCivile } from '@/domain/dates';
import { resumeFleuve } from '@/features/fleuve/resume';
import { ombres, Texte, useCouleurs } from '@/ui';

import { anglesPlage, angleDuJour, centreAnneau, cheminArc, pointSurCercle, segmentsAnneau, type PlageJours } from './anneau';

const TAILLE_MAX = 320;
const EPAISSEUR_PISTE = 40;
const EPAISSEUR_ARC = 28;
const TAILLE_PASTILLE = 56;
const TAILLE_DEPART = 30;
/** Tracé des arcs à l'arrivée sur l'écran. */
const DUREE_TRACE = 900;
/** Passage d'un état à l'autre quand les données changent (jour noté, nouveau jour). */
const DUREE_TRANSITION = 550;
const DUREE_PULSATION = 1800;
const SORTIE = Easing.out(Easing.cubic);
const TRANSITION = Easing.inOut(Easing.cubic);
const REBOND = Easing.out(Easing.back(2));

const PathAnime = Animated.createAnimatedComponent(Path);
const CercleAnime = Animated.createAnimatedComponent(Circle);

export interface PropsAnneauCycle {
  prediction: Prediction | null;
  jour: DateCivile;
  hormonale: boolean;
  /** Change à chaque retour sur l'écran : l'anneau se retrace. */
  passage?: number;
  /** Faux quand l'écran n'est pas affiché : la pulsation s'arrête. */
  actif?: boolean;
}

/**
 * Dit si l'effet en cours vient d'un nouveau passage (premier rendu ou retour
 * sur l'écran) ou d'un simple changement de données.
 */
function useNouveauPassage(passage: number): () => boolean {
  const dernier = useRef<number | null>(null);
  return () => {
    const nouveau = dernier.current !== passage;
    dernier.current = passage;
    return nouveau;
  };
}

interface PropsArc {
  centre: number;
  rayon: number;
  angles: [number, number];
  passage: number;
  reduit: boolean;
  delai: number;
  stroke: string;
  strokeWidth: number;
  strokeDasharray?: string;
  /** Gros point au début de l'arc (règles, période fertile). */
  depart?: { couleur: string; bord: string };
  testID?: string;
}

/**
 * Arc qui se trace depuis son début à chaque passage et glisse vers ses
 * nouvelles bornes quand les données changent.
 */
function ArcAnime({ centre, rayon, angles: [debut, fin], passage, reduit, delai, stroke, strokeWidth, strokeDasharray, depart, testID }: PropsArc) {
  const a = useSharedValue(debut);
  const b = useSharedValue(reduit ? fin : debut);
  const point = useSharedValue(reduit ? 1 : 0);
  const nouveauPassage = useNouveauPassage(passage);

  useEffect(() => {
    const nouveau = nouveauPassage();
    if (reduit) {
      a.set(debut);
      b.set(fin);
      point.set(1);
    } else if (nouveau) {
      a.set(debut);
      b.set(debut);
      point.set(0);
      b.set(withDelay(delai, withTiming(fin, { duration: DUREE_TRACE, easing: SORTIE })));
      point.set(withDelay(delai, withTiming(1, { duration: 320, easing: REBOND })));
    } else {
      a.set(withTiming(debut, { duration: DUREE_TRANSITION, easing: TRANSITION }));
      b.set(withTiming(fin, { duration: DUREE_TRANSITION, easing: TRANSITION }));
    }
    // nouveauPassage lit une ref : seul le changement de `passage` compte.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debut, fin, passage, reduit, delai, a, b, point]);

  const proprietesArc = useAnimatedProps(() => ({ d: cheminArc(centre, rayon, a.get(), b.get()) }));
  const proprietesDepart = useAnimatedProps(() => {
    const p = pointSurCercle(centre, rayon, a.get());
    return { cx: p.x, cy: p.y, r: 15 * point.get() };
  });

  return (
    <>
      <PathAnime
        testID={testID}
        animatedProps={proprietesArc}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeDasharray={strokeDasharray}
        strokeLinecap="round"
        fill="none"
      />
      {depart ? <CercleAnime animatedProps={proprietesDepart} fill={depart.couleur} stroke={depart.bord} strokeWidth={4} /> : null}
    </>
  );
}

interface PropsHalo {
  x: SharedValue<number>;
  y: SharedValue<number>;
  taille: number;
  couleur: string;
  actif: boolean;
  reduit: boolean;
}

/** Onde qui s'élargit et s'efface en boucle derrière un repère. */
function Halo({ x, y, taille, couleur, actif, reduit }: PropsHalo) {
  const onde = useSharedValue(0);
  useEffect(() => {
    if (reduit || !actif) {
      cancelAnimation(onde);
      onde.set(0);
      return;
    }
    onde.set(
      withDelay(
        DUREE_TRACE + 300,
        withRepeat(withSequence(withTiming(1, { duration: DUREE_PULSATION, easing: SORTIE }), withTiming(0, { duration: 0 })), -1),
      ),
    );
    return () => cancelAnimation(onde);
  }, [actif, reduit, onde]);

  const style = useAnimatedStyle(() => ({
    opacity: onde.get() === 0 ? 0 : 0.45 * (1 - onde.get()),
    transform: [{ translateX: x.get() - taille / 2 }, { translateY: y.get() - taille / 2 }, { scale: 1 + onde.get() * 0.8 }],
  }));
  if (reduit) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: 0, top: 0, width: taille, height: taille, borderRadius: taille / 2, backgroundColor: couleur }, style]}
    />
  );
}

/** Le contenu apparaît en fondu léger ; changer sa clé le refait apparaître. */
function Apparition({ reduit, delai, children }: { reduit: boolean; delai: number; children: ReactNode }) {
  const v = useSharedValue(reduit ? 1 : 0);
  useEffect(() => {
    if (!reduit) v.set(withDelay(delai, withTiming(1, { duration: 420, easing: SORTIE })));
  }, [reduit, delai, v]);
  const style = useAnimatedStyle(() => ({ opacity: v.get(), transform: [{ translateY: (1 - v.get()) * 10 }] }));
  return <Animated.View style={[{ alignItems: 'center' }, style]}>{children}</Animated.View>;
}

function Centre({ prediction, jour }: { prediction: Prediction | null; jour: DateCivile }) {
  const { t } = useTranslation();
  const c = centreAnneau(prediction, jour);
  if (c.type === 'vide') {
    return (
      <View className="items-center gap-2 px-2">
        <Texte variante="titre-3" className="text-center">
          {t('fleuve.vide')}
        </Texte>
        <Texte variante="petit" ton="encre-douce" className="text-center">
          {t('accueil.anneau.videDetail')}
        </Texte>
      </View>
    );
  }
  const etiquette = t(`accueil.anneau.${c.type}`);
  const valeur = c.type === 'dans' ? (c.min === c.max ? String(c.min) : `${c.min}–${c.max}`) : String(c.type === 'dici' ? c.max : c.jours);
  const nombre = c.type === 'dans' ? c.max : c.type === 'dici' ? c.max : c.jours;
  const confiance = prediction ? t(`accueil.anneau.confiance.${prediction.confiance}`) : null;
  return (
    <View className="items-center gap-1 px-2">
      <Texte variante="corps" className="text-center">
        {etiquette}
      </Texte>
      <View className="flex-row flex-wrap items-baseline justify-center gap-x-2">
        <Texte variante="grand" ton={c.type === 'retard' ? 'indigo' : 'encre'} maxFontSizeMultiplier={1.25} testID="anneau-valeur">
          {valeur}
        </Texte>
        <Texte variante="titre-2" ton={c.type === 'retard' ? 'indigo' : 'encre'} maxFontSizeMultiplier={1.25}>
          {t('accueil.anneau.jours', { count: nombre })}
        </Texte>
      </View>
      {confiance ? (
        <View className="mt-1 rounded-full bg-lilas px-3 py-1">
          <Texte variante="petit" maxFontSizeMultiplier={1.4}>
            {confiance}
          </Texte>
        </View>
      ) : null}
    </View>
  );
}

/**
 * Anneau du cycle (D41, D44) : le tour complet est le cycle en cours, midi le
 * premier jour des règles. Règles en rose, période fertile estimée en bleu
 * (jamais avec une méthode hormonale), début possible des règles suivantes
 * en pointillés, pastille du jour. Le centre donne une fourchette.
 *
 * À chaque arrivée sur l'écran, les arcs se tracent et la pastille du jour
 * parcourt le cycle depuis midi ; quand les données changent, tout glisse vers
 * le nouvel état. Sans données, un balayage fait le tour puis le point de
 * départ pulse. Mouvement réduit : état final immédiat, sans pulsation.
 */
export function AnneauCycle({ prediction, jour, hormonale, passage = 0, actif = true }: PropsAnneauCycle) {
  const { t } = useTranslation();
  const couleurs = useCouleurs();
  const reduit = useReducedMotion();
  const ids = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [largeur, setLargeur] = useState(TAILLE_MAX);
  const taille = Math.min(largeur - 40, TAILLE_MAX);
  const centre = taille / 2;
  const rayon = centre - EPAISSEUR_PISTE / 2 - 4;
  const rayonPoints = rayon - EPAISSEUR_PISTE / 2 - 14;

  const resume = resumeFleuve(t, prediction, hormonale);
  const libelle = [resume.titre, resume.detail, resume.fiabilite].filter(Boolean).join('. ');
  const segments = prediction ? segmentsAnneau(prediction) : null;
  const vide = segments === null;
  const cleCentre = `${passage}-${JSON.stringify(centreAnneau(prediction, jour))}`;

  const angles = (p: PlageJours | null, epaisseur: number, r: number): [number, number] | null =>
    p && segments ? anglesPlage(p, segments.total, r, epaisseur) : null;
  const regles = angles(segments?.regles ?? null, EPAISSEUR_ARC, rayon);
  const fertile = angles(segments?.fertilite ?? null, EPAISSEUR_ARC, rayon);
  const estimees = angles(segments?.reglesEstimees ?? null, 10, rayon);
  const pointsRegles = angles(segments?.regles ?? null, 4, rayonPoints);
  const pointsFertile = angles(segments?.fertilite ?? null, 4, rayonPoints);
  const angleAujourdhui = segments ? angleDuJour(segments.aujourdhui + 0.5, segments.total) : 0;

  // Pastille du jour : parcourt le cycle depuis midi, puis suit les changements.
  const anglePastille = useSharedValue(reduit ? angleAujourdhui : 0);
  const pastilleX = useSharedValue(centre);
  const pastilleY = useSharedValue(centre - rayon);
  const nouveauPassagePastille = useNouveauPassage(passage);
  useEffect(() => {
    const nouveau = nouveauPassagePastille();
    if (reduit) {
      anglePastille.set(angleAujourdhui);
    } else if (nouveau) {
      anglePastille.set(0);
      anglePastille.set(withTiming(angleAujourdhui, { duration: DUREE_TRACE + 300, easing: SORTIE }));
    } else {
      anglePastille.set(withTiming(angleAujourdhui, { duration: DUREE_TRANSITION, easing: TRANSITION }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [angleAujourdhui, passage, reduit, anglePastille]);
  const stylePastille = useAnimatedStyle(() => {
    const p = pointSurCercle(centre, rayon, anglePastille.get());
    pastilleX.set(p.x);
    pastilleY.set(p.y);
    return { transform: [{ translateX: p.x - TAILLE_PASTILLE / 2 }, { translateY: p.y - TAILLE_PASTILLE / 2 }] };
  });

  // Sans données : balayage du tour, puis point de départ à midi qui pulse.
  const balayage = useSharedValue(0);
  const departVide = useSharedValue(reduit ? 1 : 0);
  const midiX = useSharedValue(centre);
  const midiY = useSharedValue(centre - rayon);
  useEffect(() => {
    midiX.set(centre);
    midiY.set(centre - rayon);
  }, [centre, rayon, midiX, midiY]);
  useEffect(() => {
    if (!vide) return;
    if (reduit) {
      departVide.set(1);
      return;
    }
    balayage.set(0);
    departVide.set(0);
    balayage.set(withSequence(withTiming(1, { duration: DUREE_TRACE + 300, easing: TRANSITION }), withTiming(2, { duration: 450 })));
    departVide.set(withDelay(DUREE_TRACE + 300, withTiming(1, { duration: 320, easing: REBOND })));
  }, [vide, passage, reduit, balayage, departVide]);
  const proprietesBalayage = useAnimatedProps(() => ({
    d: cheminArc(centre, rayon, 0, Math.min(balayage.get(), 1) * 360),
    strokeOpacity: balayage.get() <= 1 ? 0.55 : 0.55 * (2 - balayage.get()),
  }));
  const styleDepartVide = useAnimatedStyle(() => ({
    opacity: departVide.get(),
    transform: [{ translateX: centre - TAILLE_DEPART / 2 }, { translateY: centre - rayon - TAILLE_DEPART / 2 }, { scale: departVide.get() }],
  }));

  const commun = { centre, passage, reduit };

  return (
    <View className="items-center gap-3" onLayout={(e: LayoutChangeEvent) => setLargeur(e.nativeEvent.layout.width)}>
      <View testID="anneau" accessible accessibilityRole="summary" accessibilityLabel={libelle} style={{ width: taille, height: taille }}>
        <View style={{ position: 'absolute', left: 0, top: 0, width: taille, height: taille }}>
          <Svg width={taille} height={taille}>
            <Defs>
              <LinearGradient id={`rose${ids}`} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={couleurs.terre} />
                <Stop offset="1" stopColor={couleurs.rose} />
              </LinearGradient>
              <LinearGradient id={`bleu${ids}`} x1="1" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={couleurs.pervenche} />
                <Stop offset="1" stopColor={couleurs.bleu} />
              </LinearGradient>
            </Defs>
            <Circle cx={centre} cy={centre} r={rayon} stroke={couleurs.surface} strokeWidth={EPAISSEUR_PISTE} fill="none" />
            <Circle
              cx={centre}
              cy={centre}
              r={rayonPoints}
              stroke={couleurs['encre-douce']}
              strokeOpacity={0.35}
              strokeWidth={4}
              strokeLinecap="round"
              strokeDasharray="0.1 14"
              fill="none"
            />
            {vide && !reduit ? (
              <PathAnime
                testID="anneau-balayage"
                animatedProps={proprietesBalayage}
                stroke={`url(#rose${ids})`}
                strokeWidth={EPAISSEUR_ARC}
                strokeLinecap="round"
                fill="none"
              />
            ) : null}
            {pointsRegles ? (
              <ArcAnime {...commun} rayon={rayonPoints} angles={pointsRegles} delai={0} stroke={couleurs.rose} strokeWidth={4} strokeDasharray="0.1 14" />
            ) : null}
            {pointsFertile ? (
              <ArcAnime
                {...commun}
                rayon={rayonPoints}
                angles={pointsFertile}
                delai={250}
                stroke={couleurs.pervenche}
                strokeWidth={4}
                strokeDasharray="0.1 14"
              />
            ) : null}
            {estimees ? (
              <ArcAnime
                {...commun}
                testID="anneau-estimees"
                rayon={rayon}
                angles={estimees}
                delai={450}
                stroke={couleurs.rose}
                strokeWidth={6}
                strokeDasharray="8 8"
              />
            ) : null}
            {regles ? (
              <ArcAnime
                {...commun}
                testID="anneau-regles"
                rayon={rayon}
                angles={regles}
                delai={0}
                stroke={`url(#rose${ids})`}
                strokeWidth={EPAISSEUR_ARC}
                depart={{ couleur: couleurs.terre, bord: couleurs.fond }}
              />
            ) : null}
            {fertile ? (
              <ArcAnime
                {...commun}
                testID="anneau-fertile"
                rayon={rayon}
                angles={fertile}
                delai={250}
                stroke={`url(#bleu${ids})`}
                strokeWidth={EPAISSEUR_ARC}
                depart={{ couleur: couleurs.bleu, bord: couleurs.fond }}
              />
            ) : null}
          </Svg>
        </View>

        <View
          className="absolute items-center justify-center"
          style={{ left: EPAISSEUR_PISTE + 24, right: EPAISSEUR_PISTE + 24, top: EPAISSEUR_PISTE + 24, bottom: EPAISSEUR_PISTE + 24 }}
        >
          <Apparition key={cleCentre} reduit={reduit} delai={vide ? 0 : 200}>
            <Centre prediction={prediction} jour={jour} />
          </Apparition>
        </View>

        {segments ? (
          <>
            <Halo x={pastilleX} y={pastilleY} taille={TAILLE_PASTILLE} couleur={couleurs.rose} actif={actif} reduit={reduit} />
            <Animated.View
              testID="anneau-pastille"
              style={[
                {
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: TAILLE_PASTILLE,
                  height: TAILLE_PASTILLE,
                  borderRadius: TAILLE_PASTILLE / 2,
                  backgroundColor: couleurs.fond,
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: ombres.pastille,
                },
                stylePastille,
              ]}
            >
              <Texte variante="titre-2" maxFontSizeMultiplier={1}>
                {segments.aujourdhui}
              </Texte>
            </Animated.View>
          </>
        ) : (
          <>
            <Halo x={midiX} y={midiY} taille={TAILLE_DEPART} couleur={couleurs.rose} actif={actif} reduit={reduit} />
            <Animated.View
              testID="anneau-depart"
              pointerEvents="none"
              style={[
                {
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: TAILLE_DEPART,
                  height: TAILLE_DEPART,
                  borderRadius: TAILLE_DEPART / 2,
                  backgroundColor: couleurs.terre,
                  borderWidth: 4,
                  borderColor: couleurs.fond,
                },
                styleDepartVide,
              ]}
            />
          </>
        )}
      </View>
      {hormonale ? (
        <View className="px-ecran">
          <Texte variante="petit" ton="encre-douce" className="text-center">
            {t('fleuve.hormonale')}
          </Texte>
        </View>
      ) : null}
    </View>
  );
}
