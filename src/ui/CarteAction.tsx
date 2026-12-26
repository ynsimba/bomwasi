import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Degrade, type ArretDegrade } from './Degrade';
import { Icone } from './Icone';
import type { LucideIcon } from './icons';
import { ombres } from './jetons';
import { usePression } from './Pression';
import { Texte } from './Texte';

export interface PropsCarteAction {
  titre: string;
  icone: LucideIcon;
  arrets: readonly ArretDegrade[];
  onPress: () => void;
  testID?: string;
  accessibilityHint?: string;
}

/** Carte d'accès en dégradé : titre en haut, pastille d'icône en bas à droite. */
export function CarteAction({ titre, icone, arrets, onPress, testID, accessibilityHint }: PropsCarteAction) {
  const pression = usePression();
  return (
    <Animated.View style={[{ flex: 1 }, pression.style]}>
    <Pressable
      testID={testID}
      onPressIn={pression.onPressIn}
      onPressOut={pression.onPressOut}
      accessibilityRole="button"
      accessibilityLabel={titre}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      className="min-h-48 flex-1 justify-between overflow-hidden rounded-carte p-4 active:opacity-90"
    >
      <Degrade arrets={arrets} sens="vertical" rayon={28} />
      <Texte variante="titre-3">{titre}</Texte>
      <View
        className="h-12 w-12 items-center justify-center self-end rounded-full bg-fond"
        style={{ boxShadow: ombres.pastille }}
      >
        <Icone icone={icone} taille={22} ton="encre" />
      </View>
    </Pressable>
    </Animated.View>
  );
}
