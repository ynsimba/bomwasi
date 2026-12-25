import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View, type LayoutChangeEvent, type ScrollViewInstance } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, G, Mask, Path, Rect } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import type { NatureJour, Prediction } from '@/domain/cycle';
import { ajouterJours, ecartJours, type DateCivile } from '@/domain/dates';
import type { Flux, JourJournal } from '@/domain/types';
import { libelleJourSemaine, Texte, useCouleurs, type NomJeton } from '@/ui';

import {
  cheminComplet,
  fenetreFleuve,
  HAUTEUR_FLEUVE,
  joursFleuve,
  largeurFleuve,
  LARGEUR_JOUR,
  longueurApprochee,
  pointDuJour,
  troncons,
  zoneProchainesRegles,
} from './geometrie';
import { resumeFleuve } from './resume';

const CheminAnime = Animated.createAnimatedComponent(Path);
const TAILLE_GALET = 40;
/** Les vues animées de Reanimated ne reçoivent pas les classes NativeWind : styles explicites. */
const styleCercle = {
  position: 'absolute',
  left: 0,
  top: 0,
  width: TAILLE_GALET,
  height: TAILLE_GALET,
  borderRadius: TAILLE_GALET / 2,
} as const;
const DUREE_DESSIN = 700;
/** Le fleuve ne se dessine qu'une fois par session (SPEC §5). */
let dejaDessine = false;

export interface PropsFleuveCycle {
  prediction: Prediction | null;
  journal: readonly JourJournal[];
  jour: DateCivile;
  hormonale: boolean;
  /** Toucher un jour (passé ou aujourd'hui) ouvre la saisie de ce jour. */
  onChoisirJour: (date: DateCivile) => void;
  /** Incrémenté après chaque enregistrement : déclenche l'onde. */
  onde: number;
}

interface StyleTrait {
  couleur: NomJeton;
  largeur: number;
  opacite: number;
  pointilles?: string;
  hachures?: boolean;
}

function styleTrait(nature: NatureJour, futur: boolean): StyleTrait {
  switch (nature) {
    case 'regles':
      return { couleur: 'terre', largeur: 14, opacite: 1 };
    case 'regles_estimees':
      return { couleur: 'terre', largeur: 10, opacite: 1, pointilles: '8 7' };
    case 'fertile_estimee':
      return { couleur: 'ocre', largeur: 12, opacite: 1, hachures: true };
    case 'spotting':
      return { couleur: 'terre', largeur: 6, opacite: 1, pointilles: '1 7' };
    default:
      return { couleur: 'indigo', largeur: 6, opacite: 0.25, pointilles: futur ? '8 7' : undefined };
  }
}

export function FleuveCycle({ prediction, journal, jour, hormonale, onChoisirJour, onde }: PropsFleuveCycle) {
  const { t } = useTranslation();
  const couleurs = useCouleurs();
  const mouvementReduit = useReducedMotion();
  const defilement = useRef<ScrollViewInstance>(null);
  const [largeurVue, setLargeurVue] = useState(0);
  // null : la sélection suit aujourd'hui.
  const [selectionLibre, setSelection] = useState<DateCivile | null>(null);
  const selection = selectionLibre ?? jour;

  const fluxParDate = useMemo(() => new Map<DateCivile, Flux | null>(journal.map((j) => [j.date, j.flux])), [journal]);
  const fenetre = useMemo(() => fenetreFleuve(prediction, jour), [prediction, jour]);
  const jours = useMemo(() => joursFleuve(fenetre, fluxParDate, prediction, jour), [fenetre, fluxParDate, prediction, jour]);
  const parties = useMemo(() => troncons(jours), [jours]);
  const courbe = useMemo(() => cheminComplet(jours), [jours]);
  const longueur = useMemo(() => longueurApprochee(jours), [jours]);
  const zone = zoneProchainesRegles(prediction, fenetre);
  const largeur = largeurFleuve(jours.length);
  const indexJour = ecartJours(fenetre.debut, jour);
  const galet = pointDuJour(indexJour);
  const resume = resumeFleuve(t, prediction, hormonale);

  // Dessin de gauche à droite, une fois par session.
  const progression = useSharedValue(dejaDessine || mouvementReduit ? 1 : 0);
  useEffect(() => {
    if (dejaDessine || mouvementReduit) {
      progression.set(1);
      return;
    }
    dejaDessine = true;
    progression.set(withTiming(1, { duration: DUREE_DESSIN, easing: Easing.out(Easing.cubic) }));
  }, [mouvementReduit, progression]);
  const propsMasque = useAnimatedProps(() => ({ strokeDashoffset: longueur * (1 - progression.get()) }));

  // Galet : ressort sans rebond visible.
  const galetX = useSharedValue(galet.x);
  const galetY = useSharedValue(galet.y);
  useEffect(() => {
    if (mouvementReduit) {
      galetX.set(galet.x);
      galetY.set(galet.y);
      return;
    }
    const ressort = { damping: 26, stiffness: 180, overshootClamping: true };
    galetX.set(withSpring(galet.x, ressort));
    galetY.set(withSpring(galet.y, ressort));
  }, [galet.x, galet.y, galetX, galetY, mouvementReduit]);
  const styleGalet = useAnimatedStyle(() => ({
    transform: [{ translateX: galetX.get() - TAILLE_GALET / 2 }, { translateY: galetY.get() - TAILLE_GALET / 2 }],
  }));

  // Onde unique après un enregistrement.
  const ondeEchelle = useSharedValue(1);
  const ondeOpacite = useSharedValue(0);
  const ondePrecedente = useRef(onde);
  useEffect(() => {
    if (onde === ondePrecedente.current) return;
    ondePrecedente.current = onde;
    if (mouvementReduit) return;
    ondeEchelle.set(1);
    ondeOpacite.set(withSequence(withTiming(0.35, { duration: 60 }), withTiming(0, { duration: 600 })));
    ondeEchelle.set(withTiming(2.8, { duration: 660, easing: Easing.out(Easing.quad) }));
  }, [onde, mouvementReduit, ondeEchelle, ondeOpacite]);
  const styleOnde = useAnimatedStyle(() => ({
    opacity: ondeOpacite.get(),
    transform: [
      { translateX: galetX.get() - TAILLE_GALET / 2 },
      { translateY: galetY.get() - TAILLE_GALET / 2 },
      { scale: ondeEchelle.get() },
    ],
  }));

  // Repère de sélection (navigation au lecteur d'écran).
  const indexSelection = ecartJours(fenetre.debut, selection);
  const pointSelection = pointDuJour(indexSelection);

  // Aujourd'hui centré à l'ouverture.
  useEffect(() => {
    if (largeurVue > 0) {
      defilement.current?.scrollTo({ x: Math.max(0, galet.x - largeurVue / 2), animated: false });
    }
  }, [largeurVue, galet.x]);

  const natureDe = (date: DateCivile) => jours.find((j) => j.date === date)?.nature ?? 'autre';
  const descriptionSelection = t('fleuve.selection', {
    date: libelleJourSemaine(t, selection),
    nature: t(`fleuve.natures.${natureDe(selection)}`),
  });
  const deplacer = (pas: number) => {
    const suivante = ajouterJours(selection, pas);
    if (suivante < fenetre.debut || suivante > fenetre.fin) return;
    setSelection(suivante);
  };

  return (
    <View className="gap-3">
      <View className="gap-1 px-ecran">
        <Texte variante="titre-2">{resume.titre}</Texte>
        <Texte variante="corps" ton={resume.tonDetail}>
          {resume.detail}
        </Texte>
        {resume.fiabilite ? (
          <Texte variante="petit" ton="encre-douce">
            {resume.fiabilite}
          </Texte>
        ) : null}
      </View>

      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={`${resume.titre}. ${resume.detail}`}
        accessibilityValue={{ text: descriptionSelection }}
        accessibilityActions={[
          { name: 'decrement', label: t('fleuve.jourPrecedent') },
          { name: 'increment', label: t('fleuve.jourSuivant') },
          { name: 'activate', label: t('fleuve.noterCeJour') },
        ]}
        onAccessibilityAction={(e) => {
          const action = e.nativeEvent.actionName;
          if (action === 'decrement') deplacer(-1);
          else if (action === 'increment') deplacer(1);
          else if (action === 'activate' && selection <= jour) onChoisirJour(selection);
        }}
        onLayout={(e: LayoutChangeEvent) => setLargeurVue(e.nativeEvent.layout.width)}
        testID="fleuve"
      >
        <ScrollView
          ref={defilement}
          horizontal
          showsHorizontalScrollIndicator={false}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          <View style={{ width: largeur, height: HAUTEUR_FLEUVE }}>
            <Svg width={largeur} height={HAUTEUR_FLEUVE}>
              <Defs>
                <Mask id="dessin" maskUnits="userSpaceOnUse" x={0} y={0} width={largeur} height={HAUTEUR_FLEUVE}>
                  <CheminAnime
                    d={courbe}
                    stroke="white"
                    strokeWidth={48}
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={`${longueur} ${longueur}`}
                    animatedProps={propsMasque}
                  />
                </Mask>
              </Defs>
              {zone ? (
                <Rect
                  x={zone.x1}
                  y={8}
                  width={zone.x2 - zone.x1}
                  height={HAUTEUR_FLEUVE - 16}
                  rx={14}
                  fill="none"
                  stroke={couleurs.terre}
                  strokeWidth={1.5}
                  strokeDasharray="6 6"
                />
              ) : null}
              <G mask="url(#dessin)">
                {parties.map((p) => {
                  const s = styleTrait(p.nature, p.futur);
                  return (
                    <G key={p.cle}>
                      <Path
                        d={p.d}
                        stroke={couleurs[s.couleur]}
                        strokeOpacity={s.opacite}
                        strokeWidth={s.largeur}
                        strokeDasharray={s.pointilles}
                        strokeLinecap={s.pointilles ? 'round' : 'butt'}
                        fill="none"
                      />
                      {s.hachures ? (
                        <Path d={p.d} stroke={couleurs.fond} strokeWidth={s.largeur} strokeDasharray="3 5" fill="none" />
                      ) : null}
                    </G>
                  );
                })}
              </G>
            </Svg>

            {jours.map((j) => (
              <Pressable
                key={j.date}
                disabled={j.futur}
                onPress={() => onChoisirJour(j.date)}
                style={{ position: 'absolute', left: j.x - LARGEUR_JOUR / 2, top: 0, width: LARGEUR_JOUR, height: HAUTEUR_FLEUVE }}
              />
            ))}

            {selection !== jour ? (
              <View
                pointerEvents="none"
                className="absolute h-11 w-11 rounded-full border-2 border-indigo"
                style={{ transform: [{ translateX: pointSelection.x - 22 }, { translateY: pointSelection.y - 22 }] }}
              />
            ) : null}

            <Animated.View pointerEvents="none" style={[styleCercle, { backgroundColor: couleurs.indigo }, styleOnde]} />
            <Animated.View
              pointerEvents="none"
              style={[styleCercle, { backgroundColor: couleurs.indigo, alignItems: 'center', justifyContent: 'center' }, styleGalet]}
            >
              {prediction ? (
                <Texte variante="corps-fort" ton="sur-indigo" maxFontSizeMultiplier={1.2}>
                  {String(prediction.jourCycle)}
                </Texte>
              ) : null}
            </Animated.View>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}
