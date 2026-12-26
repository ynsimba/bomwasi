import { Fragment, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeOut,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { Icone } from './Icone';
import { iconesInterface } from './icons';
import { aria, CoucheEtats, Decalage, useEtats } from './Etats';
import { Texte } from './Texte';
import { useEntree } from './Apparition';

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
 * Option de la liste, avec les états communs (D50, D53) : voile, appui,
 * focus clavier ; au survol, la puce (rond ou case) grossit un peu ; la coche
 * surgit quand l'option est choisie.
 */
function LigneOption({ option, choisie, multiple, onPress }: { option: OptionListe; choisie: boolean; multiple: boolean; onPress: () => void }) {
  const siMouvement = useEntree();
  const etats = useEtats({ echelle: 0.985 });
  return (
    <Animated.View style={etats.style}>
      <Pressable
        testID={option.testID}
        accessibilityRole={multiple ? 'checkbox' : 'radio'}
        accessibilityLabel={option.libelle}
        accessibilityState={{ checked: choisie }}
        {...aria({ checked: choisie })}
        onPress={onPress}
        {...etats.gestes}
        className="min-h-12 flex-row items-center gap-3 px-5 py-3"
      >
        <CoucheEtats etats={etats} rayon={0} />
        <View className="flex-1">
          <Texte variante={choisie ? 'corps-fort' : 'corps'}>{option.libelle}</Texte>
        </View>
        <Decalage etats={etats} echelle={1.12}>
          <View
            className={`h-7 w-7 items-center justify-center ${multiple ? 'rounded-lg' : 'rounded-full'} ${
              choisie ? 'bg-indigo' : 'border-2 border-encre/30'
            }`}
          >
            {choisie ? (
              <Animated.View entering={siMouvement(ZoomIn.springify().damping(12).reduceMotion(ReduceMotion.System))}>
                <Icone icone={iconesInterface.valide} taille={22} ton="sur-indigo" />
              </Animated.View>
            ) : null}
          </View>
        </Decalage>
      </Pressable>
    </Animated.View>
  );
}

/**
 * Liste déroulante qui s'ouvre sous le champ, sans fenêtre supplémentaire :
 * elle fonctionne aussi dans une feuille. En choix unique, la liste se
 * referme après un choix.
 */
export function ListeDeroulante({ libelle, options, selection, onChoisir, multiple = false, testID }: PropsListeDeroulante) {
  const siMouvement = useEntree();
  const { t } = useTranslation();
  const [ouverte, setOuverte] = useState(false);
  const choisies = options.filter((o) => selection.includes(o.valeur));
  const resume = choisies.length > 0 ? choisies.map((o) => o.libelle).join(', ') : t('commun.choisirListe');
  const etats = useEtats({ echelle: 0.98 });
  const reduit = useReducedMotion();
  const rotation = useSharedValue(0);
  useEffect(() => {
    const cible = ouverte ? 180 : 0;
    rotation.set(reduit ? cible : withTiming(cible, { duration: 220, easing: Easing.out(Easing.cubic) }));
  }, [ouverte, reduit, rotation]);
  const styleChevron = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.get()}deg` }] }));

  return (
    <View className="gap-2">
      <Texte variante="etiquette">{libelle}</Texte>
      <Animated.View style={etats.style}>
      <Pressable
        testID={testID}
        {...etats.gestes}
        accessibilityRole="button"
        accessibilityLabel={`${libelle}, ${resume}`}
        accessibilityState={{ expanded: ouverte }}
        onPress={() => setOuverte((o) => !o)}
        className="min-h-14 flex-row items-center gap-3 rounded-3xl bg-surface px-5 py-3"
      >
        <CoucheEtats etats={etats} rayon={24} />
        <View className="flex-1">
          <Texte variante="corps" ton={choisies.length > 0 ? 'encre' : 'encre-douce'} numberOfLines={2}>
            {resume}
          </Texte>
        </View>
        <Decalage etats={etats} y={2}>
          <Animated.View style={styleChevron}>
            <Icone icone={iconesInterface.deroulant} taille={22} ton="encre" />
          </Animated.View>
        </Decalage>
      </Pressable>
      </Animated.View>

      {ouverte ? (
        <Animated.View
          entering={siMouvement(FadeInDown.duration(220).reduceMotion(ReduceMotion.System))}
          exiting={FadeOut.duration(120).reduceMotion(ReduceMotion.System)}
        >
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
                <LigneOption
                  option={o}
                  choisie={choisie}
                  multiple={multiple}
                  onPress={() => {
                    onChoisir(o.valeur);
                    if (!multiple) setOuverte(false);
                  }}
                />
              </Fragment>
            );
          })}
        </View>
        </Animated.View>
      ) : null}
    </View>
  );
}
