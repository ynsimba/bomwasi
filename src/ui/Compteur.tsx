import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icone } from './Icone';
import { iconesInterface, type LucideIcon } from './icons';
import { Texte } from './Texte';

export interface PropsCompteur {
  libelle: string;
  aide?: string;
  valeur: number;
  min: number;
  max: number;
  onChange: (valeur: number) => void;
  /** Texte affiché et lu pour la valeur. */
  format: (valeur: number) => string;
  desactive?: boolean;
  testID?: string;
}

function Touche({
  libelle,
  icone,
  onPress,
  desactive,
  testID,
}: {
  libelle: string;
  icone: LucideIcon;
  onPress: () => void;
  desactive: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={libelle}
      accessibilityState={{ disabled: desactive }}
      disabled={desactive}
      onPress={onPress}
      className={`h-12 w-12 items-center justify-center rounded-bouton border border-indigo active:bg-indigo/10 ${desactive ? 'opacity-40' : ''}`}
    >
      <Icone icone={icone} taille={22} ton="indigo" />
    </Pressable>
  );
}

/** Valeur entière ajustable, utilisable au lecteur d'écran (gestes haut / bas). */
export function Compteur({ libelle, aide, valeur, min, max, onChange, format, desactive = false, testID }: PropsCompteur) {
  const { t } = useTranslation();
  const changer = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  return (
    <View className="gap-2" testID={testID}>
      <Texte variante="etiquette">{libelle}</Texte>
      {aide ? (
        <Texte variante="petit" ton="encre-douce">
          {aide}
        </Texte>
      ) : null}
      <View className={`flex-row items-center gap-4 ${desactive ? 'opacity-50' : ''}`}>
        <Touche
          testID={testID ? `${testID}-moins` : undefined}
          libelle={`${t('commun.diminuer')} : ${libelle}`}
          icone={iconesInterface.moins}
          onPress={() => changer(valeur - 1)}
          desactive={desactive || valeur <= min}
        />
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={libelle}
          accessibilityValue={{ text: format(valeur) }}
          accessibilityState={{ disabled: desactive }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => {
            if (desactive) return;
            changer(valeur + (e.nativeEvent.actionName === 'increment' ? 1 : -1));
          }}
          className="min-w-28 items-center"
        >
          <Texte variante="titre-3">{format(valeur)}</Texte>
        </View>
        <Touche
          testID={testID ? `${testID}-plus` : undefined}
          libelle={`${t('commun.augmenter')} : ${libelle}`}
          icone={iconesInterface.plus}
          onPress={() => changer(valeur + 1)}
          desactive={desactive || valeur >= max}
        />
      </View>
    </View>
  );
}
