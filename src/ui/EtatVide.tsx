import { View } from 'react-native';

import { Bouton } from './Bouton';
import { Icone } from './Icone';
import type { LucideIcon } from './icons';
import { Texte } from './Texte';

export interface PropsEtatVide {
  icone: LucideIcon;
  titre: string;
  message: string;
  action?: { libelle: string; onPress: () => void };
}

/** État vide : dit toujours ce qui se passe et quoi faire ensuite. */
export function EtatVide({ icone, titre, message, action }: PropsEtatVide) {
  return (
    <View className="items-center gap-3 px-5 py-8">
      <View className="h-16 w-16 items-center justify-center rounded-full border border-encre-douce/40 bg-surface">
        <Icone icone={icone} ton="indigo" />
      </View>
      <Texte variante="titre-3" className="text-center">
        {titre}
      </Texte>
      <Texte variante="corps" ton="encre-douce" className="text-center">
        {message}
      </Texte>
      {action ? (
        <View className="self-stretch pt-2">
          <Bouton variante="secondaire" libelle={action.libelle} onPress={action.onPress} />
        </View>
      ) : null}
    </View>
  );
}
