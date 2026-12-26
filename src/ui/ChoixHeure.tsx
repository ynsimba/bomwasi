import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Compteur } from './Compteur';
import { Texte } from './Texte';

export interface PropsChoixHeure {
  libelle: string;
  /** « HH:mm » */
  valeur: string;
  onChange: (valeur: string) => void;
  /** Pas des minutes (1, 5, 15…). */
  pasMinutes?: number;
  /** `false` dans une carte qui a déjà ses marges. */
  marge?: boolean;
  /** `false` quand le titre de la carte nomme déjà l'heure (le libellé reste lu au lecteur d'écran par les compteurs). */
  afficherLibelle?: boolean;
  testID?: string;
}

const deux = (n: number) => String(n).padStart(2, '0');

/** Heure saisie avec deux compteurs accessibles (heures, minutes), sans clavier. */
export function ChoixHeure({ libelle, valeur, onChange, pasMinutes = 5, marge = true, afficherLibelle = true, testID }: PropsChoixHeure) {
  const { t } = useTranslation();
  const [h = 0, m = 0] = valeur.split(':').map(Number);
  const pas = Math.max(1, pasMinutes);
  const indexMinutes = Math.round(m / pas);
  const maxIndex = Math.floor(59 / pas);
  return (
    <View className={`gap-3 ${marge ? 'px-ecran' : ''}`} testID={testID}>
      {afficherLibelle ? <Texte variante="corps-fort">{libelle}</Texte> : null}
      <Compteur
        testID={testID ? `${testID}-heures` : undefined}
        libelle={t('heure.heures')}
        valeur={h}
        min={0}
        max={23}
        format={(v) => t('heure.valeurHeures', { count: v })}
        onChange={(v) => onChange(`${deux(v)}:${deux(m)}`)}
      />
      <Compteur
        testID={testID ? `${testID}-minutes` : undefined}
        libelle={t('heure.minutes')}
        valeur={Math.min(indexMinutes, maxIndex)}
        min={0}
        max={maxIndex}
        format={(v) => t('heure.valeurMinutes', { count: v * pas })}
        onChange={(v) => onChange(`${deux(h)}:${deux(v * pas)}`)}
      />
    </View>
  );
}
