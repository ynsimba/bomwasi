import { Pressable } from 'react-native';
import Animated from 'react-native-reanimated';

import { Icone } from './Icone';
import { iconesInterface } from './icons';
import { usePression } from './Pression';
import { Texte } from './Texte';

export interface PropsPuce {
  libelle: string;
  selectionnee: boolean;
  onPress: () => void;
  /** `case` : choix multiple ; `radio` : choix unique. */
  mode?: 'case' | 'radio';
  testID?: string;
}

/**
 * Puce de sélection. L'état sélectionné est porté par la couleur ET par une
 * coche visible, et annoncé au lecteur d'écran.
 */
export function Puce({ libelle, selectionnee, onPress, mode = 'case', testID }: PropsPuce) {
  const pression = usePression(0.95);
  return (
    <Animated.View style={pression.style}>
    <Pressable
      testID={testID}
      onPressIn={pression.onPressIn}
      onPressOut={pression.onPressOut}
      accessibilityRole={mode === 'radio' ? 'radio' : 'checkbox'}
      accessibilityLabel={libelle}
      accessibilityState={{ checked: selectionnee }}
      onPress={onPress}
      className={`min-h-12 flex-row items-center gap-2 rounded-bouton border px-4 py-2 ${
        selectionnee ? 'border-indigo bg-indigo' : 'border-encre/15 bg-surface'
      }`}
    >
      {selectionnee ? <Icone icone={iconesInterface.valide} taille={22} ton="sur-indigo" /> : null}
      <Texte variante="etiquette" ton={selectionnee ? 'sur-indigo' : 'encre'}>
        {libelle}
      </Texte>
    </Pressable>
    </Animated.View>
  );
}
