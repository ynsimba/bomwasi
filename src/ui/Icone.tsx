import { View } from 'react-native';

import type { LucideIcon } from './icons';
import type { NomJeton } from './jetons';
import { useCouleurs } from './theme';

export interface PropsIcone {
  icone: LucideIcon;
  taille?: 22 | 24;
  ton?: NomJeton;
}

/**
 * Icône décorative : trait de 1,75, taille 22 ou 24. Toujours accompagnée d'un
 * texte ou d'un libellé d'accessibilité sur son conteneur, donc masquée au
 * lecteur d'écran.
 */
export function Icone({ icone: Composant, taille = 24, ton = 'encre' }: PropsIcone) {
  const couleurs = useCouleurs();
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <Composant size={taille} strokeWidth={1.75} color={couleurs[ton]} />
    </View>
  );
}
