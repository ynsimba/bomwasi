import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { cheminArc, pointSurCercle } from '@/features/accueil/anneau';
import { ombres, Texte, useCouleurs, type NomJeton } from '@/ui';

const TAILLE = 280;
const EPAISSEUR = 56;
const TAILLE_BULLE = 72;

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

/** Anneau des tendances (D41) : bulles de valeurs, résumé au centre. */
export function AnneauTendances({ valeurs }: { valeurs: ValeursTendances }) {
  const { t } = useTranslation();
  const couleurs = useCouleurs();
  const ids = useId().replace(/[^a-zA-Z0-9]/g, '');
  const centre = TAILLE / 2;
  const rayon = centre - EPAISSEUR / 2 - 8;
  const parts = partsTendances(valeurs);
  const jours = (n: number) => `${n} ${t('accueil.anneau.jours', { count: n })}`;
  const libelle = t('tendances.anneauResume', {
    cycle: jours(valeurs.cycle),
    regles: jours(valeurs.regles),
    variation: jours(valeurs.variation),
    cycles: t('tendances.surCycles', { count: valeurs.nbCycles }),
  });

  return (
    <View className="items-center gap-5">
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
          <Circle cx={centre} cy={centre} r={rayon} stroke={couleurs.surface} strokeWidth={EPAISSEUR} fill="none" />
          {parts.map((p) => (
            <Path
              key={p.cle}
              testID={`part-${p.cle}`}
              d={cheminArc(centre, rayon, p.debut, p.fin)}
              stroke={`url(#${p.cle}${ids})`}
              strokeWidth={EPAISSEUR}
              fill="none"
            />
          ))}
        </Svg>

        <View className="absolute items-center justify-center gap-1" style={{ left: 72, right: 72, top: 72, bottom: 72 }}>
          <Texte variante="titre-3" className="text-center">
            {t('tendances.dureeCycle')}
          </Texte>
          <View className="flex-row items-center gap-1.5">
            <View className="h-2.5 w-2.5 rounded-full bg-feuille" />
            <Texte variante="petit" ton="encre-douce">
              {t('tendances.surCycles', { count: valeurs.nbCycles })}
            </Texte>
          </View>
        </View>

        {parts.map((p) => {
          const pos = pointSurCercle(centre, rayon + EPAISSEUR / 2 - 4, (p.debut + p.fin) / 2);
          return (
            <View
              key={p.cle}
              testID={`bulle-${p.cle}`}
              className="absolute items-center justify-center rounded-full bg-fond"
              style={{
                left: Math.min(Math.max(pos.x - TAILLE_BULLE / 2, 0), TAILLE - TAILLE_BULLE),
                top: Math.min(Math.max(pos.y - TAILLE_BULLE / 2, 0), TAILLE - TAILLE_BULLE),
                width: TAILLE_BULLE,
                height: TAILLE_BULLE,
                boxShadow: ombres.pastille,
              }}
            >
              <Texte variante="corps-fort" maxFontSizeMultiplier={1}>
                {p.jours}
              </Texte>
              <Texte variante="petit" maxFontSizeMultiplier={1}>
                {t('accueil.anneau.jours', { count: p.jours })}
              </Texte>
            </View>
          );
        })}
      </View>

      <View
        className="flex-row flex-wrap justify-center gap-x-5 gap-y-2 px-ecran"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {parts.map(({ cle }) => (
          <View key={cle} className="flex-row items-center gap-2">
            <View className={`h-3 w-3 rounded-full ${pastilleLegende[cle]}`} />
            <Texte variante="petit">{t(`tendances.legende.${cle}`)}</Texte>
          </View>
        ))}
      </View>
    </View>
  );
}
