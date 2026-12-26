import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Degrade, type ArretDegrade } from './Degrade';
import { Icone } from './Icone';
import type { LucideIcon } from './icons';
import { ombres } from './jetons';
import { CoucheEtats, Decalage, useEtats } from './Etats';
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
  const etats = useEtats({ echelle: 0.97, montee: 2 });
  return (
    <Animated.View style={[{ flex: 1 }, etats.style]}>
    <Pressable
      testID={testID}
      {...etats.gestes}
      accessibilityRole="button"
      accessibilityLabel={titre}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      className="min-h-48 flex-1 justify-between overflow-hidden rounded-carte p-4"
    >
      <Degrade arrets={arrets} sens="vertical" rayon={28} />
      <CoucheEtats etats={etats} rayon={28} />
      <Texte variante="titre-3">{titre}</Texte>
      <View className="self-end">
        <Decalage etats={etats} y={-3}>
          <View className="h-12 w-12 items-center justify-center rounded-full bg-fond" style={{ boxShadow: ombres.pastille }}>
            <Icone icone={icone} taille={22} ton="encre" />
          </View>
        </Decalage>
      </View>
    </Pressable>
    </Animated.View>
  );
}
