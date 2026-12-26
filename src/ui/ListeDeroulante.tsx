import { Fragment, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icone } from './Icone';
import { iconesInterface } from './icons';
import { Texte } from './Texte';

export interface OptionListe {
  valeur: string;
  libelle: string;
  testID?: string;
}

export interface PropsListeDeroulante {
  libelle: string;
  options: readonly OptionListe[];
  /** Valeurs choisies : une au plus en choix unique. */
  selection: readonly string[];
  onChoisir: (valeur: string) => void;
  /** Choix multiple : la liste reste ouverte et chaque option se coche. */
  multiple?: boolean;
  testID?: string;
}

/**
 * Liste déroulante qui s'ouvre sous le champ, sans fenêtre supplémentaire :
 * elle fonctionne aussi dans une feuille. En choix unique, la liste se
 * referme après un choix.
 */
export function ListeDeroulante({ libelle, options, selection, onChoisir, multiple = false, testID }: PropsListeDeroulante) {
  const { t } = useTranslation();
  const [ouverte, setOuverte] = useState(false);
  const choisies = options.filter((o) => selection.includes(o.valeur));
  const resume = choisies.length > 0 ? choisies.map((o) => o.libelle).join(', ') : t('commun.choisirListe');

  return (
    <View className="gap-2">
      <Texte variante="etiquette">{libelle}</Texte>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`${libelle}, ${resume}`}
        accessibilityState={{ expanded: ouverte }}
        onPress={() => setOuverte((o) => !o)}
        className="min-h-14 flex-row items-center gap-3 rounded-3xl bg-surface px-5 py-3 active:opacity-70"
      >
        <View className="flex-1">
          <Texte variante="corps" ton={choisies.length > 0 ? 'encre' : 'encre-douce'} numberOfLines={2}>
            {resume}
          </Texte>
        </View>
        <View style={{ transform: [{ rotate: ouverte ? '180deg' : '0deg' }] }}>
          <Icone icone={iconesInterface.deroulant} taille={22} ton="encre" />
        </View>
      </Pressable>

      {ouverte ? (
        <View
          testID={testID ? `${testID}-options` : undefined}
          accessibilityRole={multiple ? 'list' : 'radiogroup'}
          accessibilityLabel={libelle}
          className="overflow-hidden rounded-3xl bg-surface"
        >
          {options.map((o, i) => {
            const choisie = selection.includes(o.valeur);
            return (
              <Fragment key={o.valeur}>
                {i > 0 ? <View className="mx-5 h-px bg-encre/10" /> : null}
                <Pressable
                  testID={o.testID}
                  accessibilityRole={multiple ? 'checkbox' : 'radio'}
                  accessibilityLabel={o.libelle}
                  accessibilityState={{ checked: choisie }}
                  onPress={() => {
                    onChoisir(o.valeur);
                    if (!multiple) setOuverte(false);
                  }}
                  className="min-h-12 flex-row items-center gap-3 px-5 py-3 active:bg-encre/5"
                >
                  <View className="flex-1">
                    <Texte variante={choisie ? 'corps-fort' : 'corps'}>{o.libelle}</Texte>
                  </View>
                  <View
                    className={`h-7 w-7 items-center justify-center ${multiple ? 'rounded-lg' : 'rounded-full'} ${
                      choisie ? 'bg-indigo' : 'border-2 border-encre/30'
                    }`}
                  >
                    {choisie ? <Icone icone={iconesInterface.valide} taille={22} ton="sur-indigo" /> : null}
                  </View>
                </Pressable>
              </Fragment>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
