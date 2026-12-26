import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { CoucheEtats, Decalage, useEtats, type Etats } from './Etats';
import { Icone } from './Icone';
import { iconesInterface, type LucideIcon } from './icons';
import { Texte } from './Texte';

export interface PropsLigneListe {
  titre: string;
  sousTitre?: string;
  valeur?: string;
  icone?: LucideIcon;
  /** Visuel animé à la place de l'icône (reçoit les états de la ligne pour réagir au survol et à l'appui). */
  visuel?: (etats: Etats) => ReactNode;
  /** Sans `onPress`, la ligne est informative et n'est pas interactive. */
  onPress?: () => void;
  aide?: string;
  testID?: string;
}

/** Ligne d'un groupe `CarteListe` : icône dans une pastille ronde, chevron si elle mène ailleurs. */
export function LigneListe({
  titre,
  sousTitre,
  valeur,
  icone,
  visuel,
  onPress,
  aide,
  testID,
}: PropsLigneListe) {
  const etats = useEtats({ echelle: 0.985 });
  const contenu: ReactNode = (
    <>
      {visuel || icone ? (
        <View className="h-10 w-10 items-center justify-center rounded-full bg-fond">
          {visuel ? visuel(etats) : icone ? <Icone icone={icone} taille={22} ton="encre" /> : null}
        </View>
      ) : null}
      <View className="flex-1 gap-0.5">
        <Texte variante="corps">{titre}</Texte>
        {sousTitre ? (
          <Texte variante="petit" ton="encre-douce">
            {sousTitre}
          </Texte>
        ) : null}
      </View>
      {valeur ? (
        <View className="max-w-[45%]">
          <Texte variante="etiquette" ton="encre-douce" className="text-right">
            {valeur}
          </Texte>
        </View>
      ) : null}
      {onPress ? (
        <Decalage etats={etats} x={3}>
          <Icone icone={iconesInterface.suivant} taille={22} ton="encre-douce" />
        </Decalage>
      ) : null}
    </>
  );

  const classes = 'min-h-14 flex-row items-center gap-4 px-5 py-3';

  if (!onPress) {
    return (
      <View testID={testID} className={classes} accessible accessibilityLabel={[titre, sousTitre, valeur].filter(Boolean).join(', ')}>
        {contenu}
      </View>
    );
  }

  return (
    <Animated.View style={etats.style}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={[titre, sousTitre, valeur].filter(Boolean).join(', ')}
        accessibilityHint={aide}
        onPress={onPress}
        {...etats.gestes}
        className={classes}
      >
        <CoucheEtats etats={etats} rayon={0} />
        {contenu}
      </Pressable>
    </Animated.View>
  );
}
