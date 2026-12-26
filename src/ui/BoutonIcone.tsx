import { Pressable } from 'react-native';
import Animated from 'react-native-reanimated';

import { CoucheEtats, Decalage, useEtats } from './Etats';
import { Icone } from './Icone';
import type { LucideIcon } from './icons';
import type { NomJeton } from './jetons';

export interface PropsBoutonIcone {
  icone: LucideIcon;
  /** Libellé lu au lecteur d'écran (le bouton n'a pas de texte visible). */
  libelle: string;
  onPress: () => void;
  desactive?: boolean;
  /** Déplacement de l'icône au survol, vers où mène le bouton (en dp). */
  decalage?: { x?: number; y?: number };
  ton?: NomJeton;
  /** Échelle de l'icône au survol (compteur : 1,12). */
  echelleSurvol?: number;
  /** Fond `surface` (boutons ± du compteur), ou `rose` (compteur étendu). */
  surface?: boolean | 'rose';
  testID?: string;
}

/**
 * Bouton rond de 48 dp portant une seule icône (flèches de mois…), avec les
 * états communs (D50, D52) : voile, appui qui rétrécit, icône qui se déplace
 * vers où mène le bouton au survol, anneau de focus clavier. Désactivé : 30 %
 * d'opacité, aucun état.
 */
export function BoutonIcone({
  icone,
  libelle,
  onPress,
  desactive = false,
  decalage,
  ton = 'encre',
  echelleSurvol = 1,
  surface = false,
  testID,
}: PropsBoutonIcone) {
  const etats = useEtats({ echelle: 0.88 });
  return (
    <Animated.View style={etats.style}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={libelle}
        accessibilityState={{ disabled: desactive }}
        disabled={desactive}
        onPress={onPress}
        {...etats.gestes}
        className={`h-12 w-12 items-center justify-center rounded-full ${surface === 'rose' ? 'bg-rose-pale' : surface ? 'bg-surface' : ''} ${desactive ? 'opacity-30' : ''}`}
      >
        <CoucheEtats etats={etats} rayon={24} />
        <Decalage etats={etats} x={decalage?.x} y={decalage?.y} echelle={echelleSurvol}>
          <Icone icone={icone} taille={22} ton={ton} />
        </Decalage>
      </Pressable>
    </Animated.View>
  );
}
