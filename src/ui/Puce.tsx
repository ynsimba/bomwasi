import { Pressable } from 'react-native';
import Animated, { ReduceMotion, ZoomIn } from 'react-native-reanimated';

import { Icone } from './Icone';
import { iconesInterface } from './icons';
import { aria, CoucheEtats, useEtats } from './Etats';
import { Texte } from './Texte';
import { useEntree } from './Apparition';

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
  const siMouvement = useEntree();
  const etats = useEtats({ echelle: 0.95, montee: 1 });
  return (
    <Animated.View style={etats.style}>
    <Pressable
      testID={testID}
      {...etats.gestes}
      accessibilityRole={mode === 'radio' ? 'radio' : 'checkbox'}
      accessibilityLabel={libelle}
      accessibilityState={{ checked: selectionnee }}
      {...aria({ checked: selectionnee })}
      onPress={onPress}
      className={`min-h-12 flex-row items-center gap-2 rounded-bouton border px-4 py-2 ${
        selectionnee ? 'border-indigo bg-indigo' : 'border-encre/15 bg-surface'
      }`}
    >
      <CoucheEtats etats={etats} rayon={999} sombre={selectionnee} />
      {selectionnee ? (
        <Animated.View entering={siMouvement(ZoomIn.springify().damping(12).reduceMotion(ReduceMotion.System))}>
          <Icone icone={iconesInterface.valide} taille={22} ton="sur-indigo" />
        </Animated.View>
      ) : null}
      <Texte variante="etiquette" ton={selectionnee ? 'sur-indigo' : 'encre'}>
        {libelle}
      </Texte>
    </Pressable>
    </Animated.View>
  );
}
