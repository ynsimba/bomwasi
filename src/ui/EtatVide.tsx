import { View } from 'react-native';
import Animated, { ReduceMotion, ZoomIn } from 'react-native-reanimated';

import { Bouton } from './Bouton';
import { Icone } from './Icone';
import type { LucideIcon } from './icons';
import { Texte } from './Texte';
import { useEntree } from './Apparition';

export interface PropsEtatVide {
  icone: LucideIcon;
  titre: string;
  message: string;
  action?: { libelle: string; onPress: () => void };
}

/** État vide : dit toujours ce qui se passe et quoi faire ensuite. */
export function EtatVide({ icone, titre, message, action }: PropsEtatVide) {
  const siMouvement = useEntree();
  return (
    <View className="items-center gap-3 px-5 py-8">
      <Animated.View entering={siMouvement(ZoomIn.delay(150).springify().damping(14).reduceMotion(ReduceMotion.System))}>
        <View className="h-20 w-20 items-center justify-center rounded-full bg-lilas">
          <Icone icone={icone} ton="encre" />
        </View>
      </Animated.View>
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
