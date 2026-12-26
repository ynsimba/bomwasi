import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Texte } from '@/ui';

export interface PropsCarteQuestion {
  titre: string;
  /** Texte sous le titre. */
  intro?: string;
  children: ReactNode;
  testID?: string;
}

/**
 * Carte d'une question du démarrage (D75, D76) : fond `surface`, bord fin,
 * grand titre puis les champs et les actions, comme « Mon cycle ».
 */
export function CarteQuestion({ titre, intro, children, testID }: PropsCarteQuestion) {
  return (
    <View className="mx-ecran gap-6 rounded-carte border border-encre/10 bg-surface p-6" testID={testID}>
      <View className="gap-2">
        <Texte variante="titre-1" accessibilityRole="header">
          {titre}
        </Texte>
        {intro ? (
          <Texte variante="corps" ton="encre-douce">
            {intro}
          </Texte>
        ) : null}
      </View>
      {children}
    </View>
  );
}
