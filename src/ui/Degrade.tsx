import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import type { NomJeton } from './jetons';
import { useCouleurs } from './theme';

export interface ArretDegrade {
  couleur: NomJeton;
  /** 0 à 1, 1 par défaut. */
  opacite?: number;
}

export interface PropsDegrade {
  arrets: readonly ArretDegrade[];
  sens?: 'diagonale' | 'vertical' | 'horizontal';
  rayon?: number;
}

const extremites = {
  diagonale: { x1: '0', y1: '0', x2: '1', y2: '1' },
  vertical: { x1: '0', y1: '0', x2: '0', y2: '1' },
  horizontal: { x1: '0', y1: '0', x2: '1', y2: '0' },
} as const;

/**
 * Fond dégradé qui remplit son parent (D41). Dessiné en SVG pour être
 * identique sur Android, iOS et le web ; couleurs issues des jetons.
 */
export function Degrade({ arrets, sens = 'diagonale', rayon = 0 }: PropsDegrade) {
  const couleurs = useCouleurs();
  const id = `degrade${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const pas = arrets.length > 1 ? 1 / (arrets.length - 1) : 1;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} {...extremites[sens]}>
            {arrets.map((a, i) => (
              <Stop key={i} offset={String(i * pas)} stopColor={couleurs[a.couleur]} stopOpacity={a.opacite ?? 1} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" rx={rayon} ry={rayon} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
