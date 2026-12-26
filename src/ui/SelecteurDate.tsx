import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import {
  aujourdhui as dateDuJour,
  comparerMois,
  dansIntervalle,
  decalerMois,
  grilleMois,
  moisDe,
  type DateCivile,
  type MoisCivil,
} from '@/domain/dates';

import { CoucheEtats, Decalage, useEtats } from './Etats';
import { libelleDateLong, libelleMois } from './formatDate';
import { Icone } from './Icone';
import { iconesInterface } from './icons';
import { Texte } from './Texte';

export interface PropsSelecteurDate {
  valeur: DateCivile | null;
  onChange: (date: DateCivile) => void;
  min?: DateCivile;
  max?: DateCivile;
  /** Injection du jour courant (tests) ; par défaut, la date locale du téléphone. */
  aujourdhui?: DateCivile;
  testID?: string;
}

/**
 * Calendrier mensuel hors ligne. Semaine du lundi au dimanche, cases de 48 dp
 * (marges internes de 12 dp, DECISIONS D8). Le jour choisi est plein, le jour
 * courant cerclé : la forme distingue les états, pas seulement la couleur.
 */
interface PropsCaseDate {
  date: DateCivile;
  libelle: string;
  choisi: boolean;
  estAujourdhui: boolean;
  possible: boolean;
  onChange: (date: DateCivile) => void;
}

/** Case du sélecteur, avec les états communs (D50, D51). */
function CaseDate({ date, libelle, choisi, estAujourdhui, possible, onChange }: PropsCaseDate) {
  const etats = useEtats({ echelle: 0.9 });
  return (
    <Animated.View style={[{ flex: 1 }, etats.style]}>
      <Pressable
        testID={`jour-${date}`}
        accessibilityRole="button"
        accessibilityLabel={libelle}
        accessibilityState={{ selected: choisi, disabled: !possible }}
        disabled={!possible}
        onPress={() => onChange(date)}
        {...etats.gestes}
        className="min-h-12 items-center justify-center"
      >
        <Decalage etats={etats} y={-2}>
          <View
            className={`h-11 w-11 items-center justify-center rounded-full ${
              choisi ? 'bg-indigo' : estAujourdhui ? 'border-2 border-pervenche bg-fond' : possible ? 'bg-fond' : ''
            } ${possible ? '' : 'opacity-40'}`}
          >
            <CoucheEtats etats={etats} rayon={22} sombre={choisi} />
            <Texte variante={choisi || estAujourdhui ? 'corps-fort' : 'corps'} ton={choisi ? 'sur-indigo' : 'encre'} maxFontSizeMultiplier={1.5}>
              {Number(date.slice(8, 10))}
            </Texte>
          </View>
        </Decalage>
      </Pressable>
    </Animated.View>
  );
}

export function SelecteurDate({
  valeur,
  onChange,
  min,
  max,
  aujourdhui,
  testID,
}: PropsSelecteurDate) {
  const { t } = useTranslation();
  const jour = aujourdhui ?? dateDuJour();
  const [affiche, setAffiche] = useState<MoisCivil>(() => moisDe(valeur ?? jour));

  const precedent = decalerMois(affiche, -1);
  const suivant = decalerMois(affiche, 1);
  const peutReculer = min === undefined || comparerMois(precedent, moisDe(min)) >= 0;
  const peutAvancer = max === undefined || comparerMois(suivant, moisDe(max)) <= 0;
  const joursCourts = t('dates.joursCourts', { returnObjects: true });

  return (
    <View testID={testID} className="gap-2 rounded-carte bg-surface p-2">
      <View className="flex-row items-center justify-between">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('date.moisPrecedent')}
          accessibilityState={{ disabled: !peutReculer }}
          disabled={!peutReculer}
          onPress={() => setAffiche(precedent)}
          className={`h-12 w-12 items-center justify-center rounded-bouton ${peutReculer ? '' : 'opacity-30'}`}
        >
          <Icone icone={iconesInterface.precedent} ton="indigo" />
        </Pressable>
        <View className="shrink" accessibilityLiveRegion="polite">
          <Texte variante="titre-3" className="text-center">
            {libelleMois(t, affiche)}
          </Texte>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('date.moisSuivant')}
          accessibilityState={{ disabled: !peutAvancer }}
          disabled={!peutAvancer}
          onPress={() => setAffiche(suivant)}
          className={`h-12 w-12 items-center justify-center rounded-bouton ${peutAvancer ? '' : 'opacity-30'}`}
        >
          <Icone icone={iconesInterface.suivant} ton="indigo" />
        </Pressable>
      </View>

      <View
        className="flex-row"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {joursCourts.map((initiale, i) => (
          <View key={i} className="flex-1 items-center">
            <Texte variante="petit" ton="encre-douce" maxFontSizeMultiplier={1.5}>
              {initiale}
            </Texte>
          </View>
        ))}
      </View>

      {grilleMois(affiche).map((semaine, i) => (
        <View key={i} className="flex-row">
          {semaine.map((d, j) => {
            if (d === null) return <View key={j} className="min-h-12 flex-1" />;
            const choisi = d === valeur;
            const estAujourdhui = d === jour;
            const possible = dansIntervalle(d, min, max);
            const libelle = [
              libelleDateLong(t, d),
              estAujourdhui ? t('date.aujourdhui') : null,
              possible ? null : t('date.indisponible'),
            ]
              .filter(Boolean)
              .join(', ');
            return (
              <CaseDate
                key={j}
                date={d}
                libelle={libelle}
                choisi={choisi}
                estAujourdhui={estAujourdhui}
                possible={possible}
                onChange={onChange}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}
