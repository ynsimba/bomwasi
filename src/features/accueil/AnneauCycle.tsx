import { useEffect, useId, useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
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
const DUREE_APPARITION = 600;
/** L'anneau n'apparaît en mouvement qu'une fois par session. */
let dejaAnime = false;

export interface PropsAnneauCycle {
  prediction: Prediction | null;
  jour: DateCivile;
  hormonale: boolean;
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
 * Anneau du cycle (D41) : le tour complet est le cycle en cours, midi le
 * premier jour des règles. Règles en rose, période fertile estimée en bleu
 * (jamais avec une méthode hormonale), début possible des règles suivantes
 * en pointillés, pastille du jour. Le centre donne une fourchette.
 */
export function AnneauCycle({ prediction, jour, hormonale }: PropsAnneauCycle) {
  const { t } = useTranslation();
  const couleurs = useCouleurs();
  const reduit = useReducedMotion();
  const ids = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [largeur, setLargeur] = useState(TAILLE_MAX);
  const taille = Math.min(largeur - 40, TAILLE_MAX);
  const centre = taille / 2;
  const rayon = centre - EPAISSEUR_PISTE / 2 - 4;
  const rayonPoints = rayon - EPAISSEUR_PISTE / 2 - 14;

  const visible = useSharedValue(reduit || dejaAnime ? 1 : 0);
  useEffect(() => {
    if (reduit || dejaAnime) {
      visible.set(1);
      return;
    }
    dejaAnime = true;
    visible.set(withTiming(1, { duration: DUREE_APPARITION, easing: Easing.out(Easing.cubic) }));
  }, [reduit, visible]);
  const styleApparition = useAnimatedStyle(() => ({
    opacity: visible.get(),
    transform: [{ rotate: `${(1 - visible.get()) * -24}deg` }, { scale: 0.96 + visible.get() * 0.04 }],
  }));

  const resume = resumeFleuve(t, prediction, hormonale);
  const libelle = [resume.titre, resume.detail, resume.fiabilite].filter(Boolean).join('. ');
  const segments = prediction ? segmentsAnneau(prediction) : null;

  const arc = (p: PlageJours | null, epaisseur: number, r: number) => {
    if (!p || !segments) return null;
    const [a, b] = anglesPlage(p, segments.total, r, epaisseur);
    return { d: cheminArc(centre, r, a, b), debut: pointSurCercle(centre, r, a) };
  };
  const regles = arc(segments?.regles ?? null, EPAISSEUR_ARC, rayon);
  const fertile = arc(segments?.fertilite ?? null, EPAISSEUR_ARC, rayon);
  const estimees = arc(segments?.reglesEstimees ?? null, 10, rayon);
  const pointsRegles = arc(segments?.regles ?? null, 4, rayonPoints);
  const pointsFertile = arc(segments?.fertilite ?? null, 4, rayonPoints);
  const pastille = segments
    ? pointSurCercle(centre, rayon, angleDuJour(segments.aujourdhui + 0.5, segments.total))
    : null;

  return (
    <View className="items-center gap-3" onLayout={(e: LayoutChangeEvent) => setLargeur(e.nativeEvent.layout.width)}>
      <View
        testID="anneau"
        accessible
        accessibilityRole="summary"
        accessibilityLabel={libelle}
        style={{ width: taille, height: taille }}
      >
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: taille, height: taille }, styleApparition]}>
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
            {pointsRegles ? (
              <Path d={pointsRegles.d} stroke={couleurs.rose} strokeWidth={4} strokeLinecap="round" strokeDasharray="0.1 14" fill="none" />
            ) : null}
            {pointsFertile ? (
              <Path d={pointsFertile.d} stroke={couleurs.pervenche} strokeWidth={4} strokeLinecap="round" strokeDasharray="0.1 14" fill="none" />
            ) : null}
            {estimees ? (
              <Path testID="anneau-estimees" d={estimees.d} stroke={couleurs.rose} strokeWidth={6} strokeLinecap="round" strokeDasharray="8 8" fill="none" />
            ) : null}
            {regles ? (
              <Path testID="anneau-regles" d={regles.d} stroke={`url(#rose${ids})`} strokeWidth={EPAISSEUR_ARC} strokeLinecap="round" fill="none" />
            ) : null}
            {fertile ? (
              <Path testID="anneau-fertile" d={fertile.d} stroke={`url(#bleu${ids})`} strokeWidth={EPAISSEUR_ARC} strokeLinecap="round" fill="none" />
            ) : null}
            {regles ? <Circle cx={regles.debut.x} cy={regles.debut.y} r={15} fill={couleurs.terre} stroke={couleurs.fond} strokeWidth={4} /> : null}
            {fertile ? <Circle cx={fertile.debut.x} cy={fertile.debut.y} r={15} fill={couleurs.bleu} stroke={couleurs.fond} strokeWidth={4} /> : null}
          </Svg>
        </Animated.View>

        <View
          className="absolute items-center justify-center"
          style={{ left: EPAISSEUR_PISTE + 24, right: EPAISSEUR_PISTE + 24, top: EPAISSEUR_PISTE + 24, bottom: EPAISSEUR_PISTE + 24 }}
        >
          <Centre prediction={prediction} jour={jour} />
        </View>

        {pastille && segments ? (
          <View
            testID="anneau-pastille"
            className="absolute items-center justify-center rounded-full bg-fond"
            style={{
              left: pastille.x - TAILLE_PASTILLE / 2,
              top: pastille.y - TAILLE_PASTILLE / 2,
              width: TAILLE_PASTILLE,
              height: TAILLE_PASTILLE,
              boxShadow: ombres.pastille,
            }}
          >
            <Texte variante="titre-2" maxFontSizeMultiplier={1}>
              {segments.aujourdhui}
            </Texte>
          </View>
        ) : null}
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
