import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Degrade, type ArretDegrade } from './Degrade';
import { Icone } from './Icone';
import type { LucideIcon } from './icons';
import { CoucheEtats, Decalage, useEtats } from './Etats';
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
  const etats = useEtats({ echelle: 0.98, montee: 2 });
  return (
    <Animated.View style={etats.style}>
    <Pressable
      testID={testID}
      {...etats.gestes}
      accessibilityRole="button"
      accessibilityLabel={[surtitre, titre, texte, libelleAction].filter(Boolean).join('. ')}
      onPress={onPress}
      className="mx-ecran min-h-32 flex-row items-end gap-4 overflow-hidden rounded-carte p-5"
    >
      <Degrade arrets={arrets} sens="horizontal" rayon={28} />
      <CoucheEtats etats={etats} rayon={28} />
      <View className="flex-1 gap-1">
        {surtitre ? <Texte variante="petit">{surtitre}</Texte> : null}
        <Texte variante="titre-2" testID={testIDTitre}>
          {titre}
        </Texte>
        {texte ? <Texte variante="petit">{texte}</Texte> : null}
      </View>
      <View className="h-14 w-14 items-center justify-center rounded-full bg-indigo">
        <Decalage etats={etats} x={2} y={-2}>
          <Icone icone={icone} taille={24} ton="sur-indigo" />
        </Decalage>
      </View>
    </Pressable>
    </Animated.View>
  );
}
