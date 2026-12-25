import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { Icone, iconesMetier, ombres, useCouleurs } from '@/ui';

import { cheminArc } from './anneau';

const TAILLE = 220;

/** Visuel décoratif de l'accueil du démarrage : l'anneau du cycle en miniature (D41). */
export function Embleme() {
  const couleurs = useCouleurs();
  const ids = useId().replace(/[^a-zA-Z0-9]/g, '');
  const c = TAILLE / 2;
  const r = c - 22;
  return (
    <View
      className="items-center justify-center self-center"
      style={{ width: TAILLE, height: TAILLE }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="embleme"
    >
      <Svg width={TAILLE} height={TAILLE} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id={`r${ids}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={couleurs.terre} />
            <Stop offset="1" stopColor={couleurs.rose} />
          </LinearGradient>
          <LinearGradient id={`b${ids}`} x1="1" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={couleurs.pervenche} />
            <Stop offset="1" stopColor={couleurs.bleu} />
          </LinearGradient>
        </Defs>
        <Circle cx={c} cy={c} r={r} stroke={couleurs.surface} strokeWidth={32} fill="none" />
        <Circle
          cx={c}
          cy={c}
          r={r - 30}
          stroke={couleurs['encre-douce']}
          strokeOpacity={0.35}
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray="0.1 12"
          fill="none"
        />
        <Path d={cheminArc(c, r, 8, 92)} stroke={`url(#r${ids})`} strokeWidth={22} strokeLinecap="round" fill="none" />
        <Path d={cheminArc(c, r, 150, 250)} stroke={`url(#b${ids})`} strokeWidth={22} strokeLinecap="round" fill="none" />
      </Svg>
      <View className="h-20 w-20 items-center justify-center rounded-full bg-fond" style={{ boxShadow: ombres.pastille }}>
        <Icone icone={iconesMetier.flux} taille={24} ton="terre" />
      </View>
    </View>
  );
}
