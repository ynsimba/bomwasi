import { useId, useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icone } from './Icone';
import { iconesInterface } from './icons';
import { classesTexte, langueActive, Texte } from './Texte';
import { useCouleurs } from './theme';

export interface PropsChamp
  extends Omit<TextInputProps, 'placeholderTextColor' | 'style' | 'className'> {
  libelle: string;
  aide?: string;
  erreur?: string | null;
}

/** Champ de saisie : rayon 6, ≥ 48 dp, erreur signalée par icône, texte et bordure. */
export function Champ({ libelle, aide, erreur, onFocus, onBlur, ...reste }: PropsChamp) {
  const { t, i18n } = useTranslation();
  const couleurs = useCouleurs();
  const [actif, setActif] = useState(false);
  const idLibelle = useId();

  const bordure = erreur
    ? 'border-2 border-terre'
    : actif
      ? 'border-2 border-indigo'
      : 'border border-encre-douce';

  return (
    <View className="gap-1">
      <Texte variante="etiquette" nativeID={idLibelle}>
        {libelle}
      </Texte>
      <TextInput
        accessibilityLabel={libelle}
        accessibilityLabelledBy={idLibelle}
        accessibilityHint={erreur ? t('champ.erreur', { message: erreur }) : aide}
        maxFontSizeMultiplier={2}
        placeholderTextColor={couleurs['encre-douce']}
        selectionColor={couleurs.indigo}
        onFocus={(e) => {
          setActif(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setActif(false);
          onBlur?.(e);
        }}
        className={`min-h-12 rounded-champ bg-surface px-3 py-2 text-encre ${classesTexte('corps', langueActive(i18n.language))} ${bordure}`}
        {...reste}
      />
      {erreur ? (
        <View className="flex-row items-start gap-2" accessibilityLiveRegion="polite">
          <Icone icone={iconesInterface.alerte} taille={22} ton="terre" />
          <View className="shrink">
            <Texte variante="petit">{erreur}</Texte>
          </View>
        </View>
      ) : aide ? (
        <Texte variante="petit" ton="encre-douce">
          {aide}
        </Texte>
      ) : null}
    </View>
  );
}
