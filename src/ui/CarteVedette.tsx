import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Degrade, type ArretDegrade } from './Degrade';
import { Icone } from './Icone';
import type { LucideIcon } from './icons';
import { usePression } from './Pression';
import { Texte } from './Texte';

export interface PropsCarteVedette {
  titre: string;
  texte?: string;
  /** Petit libellé au-dessus du titre. */
  surtitre?: string;
  arrets: readonly ArretDegrade[];
  /** Icône du bouton rond foncé en bas à droite. */
  icone: LucideIcon;
  onPress: () => void;
  /** Ce que fait la carte, lu après le titre et le texte. */
  libelleAction?: string;
  testID?: string;
  testIDTitre?: string;
}

/** Grande carte en dégradé, toute la surface est touchable (D41). */
export function CarteVedette({ titre, texte, surtitre, arrets, icone, onPress, libelleAction, testID, testIDTitre }: PropsCarteVedette) {
  const pression = usePression(0.98);
  return (
    <Animated.View style={pression.style}>
    <Pressable
      testID={testID}
      onPressIn={pression.onPressIn}
      onPressOut={pression.onPressOut}
      accessibilityRole="button"
      accessibilityLabel={[surtitre, titre, texte, libelleAction].filter(Boolean).join('. ')}
      onPress={onPress}
      className="mx-ecran min-h-32 flex-row items-end gap-4 overflow-hidden rounded-carte p-5 active:opacity-90"
    >
      <Degrade arrets={arrets} sens="horizontal" rayon={28} />
      <View className="flex-1 gap-1">
        {surtitre ? <Texte variante="petit">{surtitre}</Texte> : null}
        <Texte variante="titre-2" testID={testIDTitre}>
          {titre}
        </Texte>
        {texte ? <Texte variante="petit">{texte}</Texte> : null}
      </View>
      <View className="h-14 w-14 items-center justify-center rounded-full bg-indigo">
        <Icone icone={icone} taille={24} ton="sur-indigo" />
      </View>
    </Pressable>
    </Animated.View>
  );
}
