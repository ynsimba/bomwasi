import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Icone } from './Icone';
import { iconesInterface, type LucideIcon } from './icons';
import { Texte } from './Texte';

export interface PropsLigneListe {
  titre: string;
  sousTitre?: string;
  valeur?: string;
  icone?: LucideIcon;
  /** Sans `onPress`, la ligne est informative et n'est pas interactive. */
  onPress?: () => void;
  aide?: string;
  testID?: string;
}

/** Ligne pleine largeur, séparée par un filet de 1 px (pas de carte). */
export function LigneListe({
  titre,
  sousTitre,
  valeur,
  icone,
  onPress,
  aide,
  testID,
}: PropsLigneListe) {
  const contenu: ReactNode = (
    <>
      {icone ? <Icone icone={icone} ton="indigo" /> : null}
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
      {onPress ? <Icone icone={iconesInterface.suivant} taille={22} ton="encre-douce" /> : null}
    </>
  );

  const classes = 'min-h-14 flex-row items-center gap-4 border-b border-encre-douce/30 px-5 py-3';

  if (!onPress) {
    return (
      <View testID={testID} className={classes} accessible accessibilityLabel={[titre, sousTitre, valeur].filter(Boolean).join(', ')}>
        {contenu}
      </View>
    );
  }

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={[titre, sousTitre, valeur].filter(Boolean).join(', ')}
      accessibilityHint={aide}
      onPress={onPress}
      className={`${classes} active:bg-indigo/10`}
    >
      {contenu}
    </Pressable>
  );
}
