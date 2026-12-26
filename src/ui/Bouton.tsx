import { ActivityIndicator, Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { Icone } from './Icone';
import { CoucheEtats, Decalage, useEtats } from './Etats';
import type { LucideIcon } from './icons';
import { Texte, type TonTexte } from './Texte';
import { useCouleurs } from './theme';

export type VarianteBouton = 'principal' | 'secondaire' | 'discret';

export interface PropsBouton {
  libelle: string;
  onPress: () => void;
  variante?: VarianteBouton;
  icone?: LucideIcon;
  desactive?: boolean;
  chargement?: boolean;
  aide?: string;
  testID?: string;
}

const fonds: Record<VarianteBouton, string> = {
  principal: 'bg-indigo',
  secondaire: 'bg-surface',
  discret: 'bg-transparent',
};

const tonsTexte: Record<VarianteBouton, TonTexte> = {
  principal: 'sur-indigo',
  secondaire: 'encre',
  discret: 'encre',
};

/** Bouton en pilule : hauteur ≥ 48 dp ; appui, survol, focus clavier (D50). */
export function Bouton({
  libelle,
  onPress,
  variante = 'principal',
  icone,
  desactive = false,
  chargement = false,
  aide,
  testID,
}: PropsBouton) {
  const { t } = useTranslation();
  const couleurs = useCouleurs();
  const etats = useEtats({ echelle: 0.97, montee: 1 });
  const inactif = desactive || chargement;
  const ton = tonsTexte[variante];

  return (
    <Animated.View style={etats.style}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={libelle}
        accessibilityHint={chargement ? t('commun.chargement') : aide}
        accessibilityState={{ disabled: inactif, busy: chargement }}
        disabled={inactif}
        onPress={onPress}
        {...etats.gestes}
        className={`min-h-14 flex-row items-center justify-center gap-2 rounded-bouton px-6 py-3 ${fonds[variante]} ${desactive ? 'opacity-50' : ''}`}
      >
        <CoucheEtats etats={etats} rayon={999} sombre={variante === 'principal'} />
        {chargement ? (
          <ActivityIndicator color={couleurs[ton]} />
        ) : icone ? (
          <Decalage etats={etats} x={2}>
            <Icone icone={icone} taille={22} ton={ton} />
          </Decalage>
        ) : null}
        <View className="shrink">
          <Texte variante="corps-fort" ton={ton} className="text-center">
            {libelle}
          </Texte>
        </View>
      </Pressable>
    </Animated.View>
  );
}
