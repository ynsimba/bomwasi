import { Pressable, View } from 'react-native';

import { Degrade, type ArretDegrade } from './Degrade';
import { Icone } from './Icone';
import type { LucideIcon } from './icons';
import { ombres } from './jetons';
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
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={titre}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      className="min-h-48 flex-1 justify-between overflow-hidden rounded-carte p-4 active:opacity-80"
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
  );
}
