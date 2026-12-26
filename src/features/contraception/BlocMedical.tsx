import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Bandeau, Texte } from '@/ui';

import type { ParagrapheMedical } from './contenus';

export interface PropsBlocMedical {
  paragraphes: readonly ParagrapheMedical[];
  /** Faux quand l'écran affiche déjà un seul bandeau pour tous ses blocs. */
  bandeau?: boolean;
  /** Faux dans une carte qui a déjà ses marges (D70). */
  marge?: boolean;
  testID?: string;
}

/**
 * Textes issus de content/medical. Un brouillon porte le bandeau « Non validé » (SPEC §8) ;
 * un texte affiché en français faute de traduction le signale.
 */
export function BlocMedical({ paragraphes, bandeau = true, marge = true, testID }: PropsBlocMedical) {
  const { t } = useTranslation();
  const brouillon = bandeau && paragraphes.some((p) => p.statut === 'brouillon');
  const repli = paragraphes.some((p) => p.repli);
  const px = marge ? 'px-ecran' : '';
  return (
    <View className="gap-3" testID={testID}>
      {brouillon ? <Bandeau marge={marge} ton="non-valide" message={t('contenu.nonValideDetail')} testID="bandeau-non-valide" /> : null}
      {repli ? (
        <View className={px}>
          <Texte variante="petit" ton="encre-douce">
            {t('contenu.repliFrancais')}
          </Texte>
        </View>
      ) : null}
      {paragraphes.map((p) => (
        <View key={p.id} className={px} testID={`medical-${p.id}`}>
          <Texte variante="corps">{p.texte}</Texte>
        </View>
      ))}
    </View>
  );
}
