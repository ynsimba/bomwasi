import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { DateCivile } from '@/domain/dates';
import { LONGUEUR_MAX_PARTENAIRE } from '@/domain/rapports';
import { CarteReglage, Champ, ChoixHeure, iconesInterface, iconesMetier, SelecteurDate } from '@/ui';

export interface PropsCarteQuand {
  date: DateCivile;
  onDate: (date: DateCivile) => void;
  heure: string;
  onHeure: (heure: string) => void;
  min: DateCivile;
  max: DateCivile;
  aujourdhui: DateCivile;
  /** Préfixe des identifiants de test : `<prefixe>-date`, `<prefixe>-heure`. */
  prefixe: string;
}

/** « Quand ? » : date et heure approximative d'un rapport (noter un rapport, saisie d'urgence ; D65, D70). */
export function CarteQuand({ date, onDate, heure, onHeure, min, max, aujourdhui, prefixe }: PropsCarteQuand) {
  const { t } = useTranslation();
  return (
    <CarteReglage
      icone={iconesMetier.calendrier}
      fond="bg-peche"
      ton="terre"
      titre={t('rapport.quandTitre')}
      aide={t('rapport.quandAide')}
      testID={`carte-${prefixe}-quand`}
    >
      <View className="gap-5">
        <SelecteurDate testID={`${prefixe}-date`} valeur={date} onChange={onDate} min={min} max={max} aujourdhui={aujourdhui} />
        <ChoixHeure testID={`${prefixe}-heure`} libelle={t('rapport.heure')} valeur={heure} onChange={onHeure} marge={false} afficherLibelle={false} />
      </View>
    </CarteReglage>
  );
}

export interface PropsCartePartenaire {
  valeur: string;
  onChange: (valeur: string) => void;
  testID: string;
}

/** « Avec qui ? » : prénom ou surnom du partenaire, facultatif, gardé sur le téléphone. */
export function CartePartenaire({ valeur, onChange, testID }: PropsCartePartenaire) {
  const { t } = useTranslation();
  return (
    <CarteReglage
      icone={iconesInterface.partenaire}
      fond="bg-rose-pale"
      ton="indigo"
      titre={t('rapport.partenaireTitre')}
      aide={t('rapport.partenaireAide')}
    >
      <Champ
        testID={testID}
        libelle={t('rapport.partenaire')}
        value={valeur}
        onChangeText={onChange}
        maxLength={LONGUEUR_MAX_PARTENAIRE}
        autoCapitalize="words"
        autoCorrect={false}
        autoComplete="off"
        importantForAutofill="no"
        returnKeyType="done"
      />
    </CarteReglage>
  );
}
