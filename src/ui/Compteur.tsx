import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Apparition } from './Apparition';
import { BoutonIcone } from './BoutonIcone';
import { iconesInterface } from './icons';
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
  /** `false` quand le titre de la carte pose déjà la question ; le libellé reste lu au lecteur d'écran. */
  afficherLibelle?: boolean;
  /** Occupe toute la largeur : boutons aux extrémités, valeur au centre, boutons rose pâle (Mon cycle). */
  etendu?: boolean;
  testID?: string;
}

/** Valeur entière ajustable, utilisable au lecteur d'écran (gestes haut / bas). */
export function Compteur({
  libelle,
  aide,
  valeur,
  min,
  max,
  onChange,
  format,
  desactive = false,
  afficherLibelle = true,
  etendu = false,
  testID,
}: PropsCompteur) {
  const { t } = useTranslation();
  const changer = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  // Sens du dernier changement : la valeur monte quand elle augmente, descend quand elle diminue.
  const [suivi, setSuivi] = useState({ valeur, sens: 0 });
  if (suivi.valeur !== valeur) setSuivi({ valeur, sens: valeur > suivi.valeur ? 1 : -1 });
  const sens = suivi.valeur === valeur ? suivi.sens : 0;
  return (
    <View className="gap-2" testID={testID}>
      {afficherLibelle ? <Texte variante="etiquette">{libelle}</Texte> : null}
      {aide ? (
        <Texte variante="petit" ton="encre-douce">
          {aide}
        </Texte>
      ) : null}
      <View className={`flex-row items-center gap-4 ${desactive ? 'opacity-50' : ''}`}>
        <BoutonIcone
          testID={testID ? `${testID}-moins` : undefined}
          libelle={`${t('commun.diminuer')} : ${libelle}`}
          icone={iconesInterface.moins}
          ton="indigo"
          surface={etendu ? 'rose' : true}
          echelleSurvol={1.12}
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
          className={etendu ? 'flex-1 items-center' : 'min-w-28 items-center'}
        >
          <Apparition key={valeur} depuis={{ y: 10 * sens }} duree={220}>
            <Texte variante="titre-3">{format(valeur)}</Texte>
          </Apparition>
        </View>
        <BoutonIcone
          testID={testID ? `${testID}-plus` : undefined}
          libelle={`${t('commun.augmenter')} : ${libelle}`}
          icone={iconesInterface.plus}
          ton="indigo"
          surface={etendu ? 'rose' : true}
          echelleSurvol={1.12}
          onPress={() => changer(valeur + 1)}
          desactive={desactive || valeur >= max}
        />
      </View>
    </View>
  );
}
