import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Texte } from '@/ui';

import type { ParagrapheMedical } from './contenus';

export interface PropsBlocMedical {
  paragraphes: readonly ParagrapheMedical[];
  /** Faux dans une carte qui a déjà ses marges (D70). */
  marge?: boolean;
  testID?: string;
}

/**
 * Textes issus de content/medical. Un texte affiché en français faute de traduction le signale.
 * Aucun bandeau « Non validé » (D78) : le build de production refuse toujours les brouillons.
 */
export function BlocMedical({ paragraphes, marge = true, testID }: PropsBlocMedical) {
  const { t } = useTranslation();
  const repli = paragraphes.some((p) => p.repli);
  const px = marge ? 'px-ecran' : '';
  return (
    <View className="gap-3" testID={testID}>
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
