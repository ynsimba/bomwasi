import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { BlocMedical } from '@/features/contraception/BlocMedical';
import { articleMedical, idsArticles, langueContenu, type IdArticle } from '@/features/contraception/contenus';
import { Ecran, EtatVide, iconesMetier, Texte } from '@/ui';

function estIdArticle(id: string | undefined): id is IdArticle {
  return (idsArticles as readonly string[]).includes(id ?? '');
}

export default function EcranArticle() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  if (!estIdArticle(id)) {
    return (
      <Ecran testID="ecran-article" onRetour={() => router.back()} titre={t('comprendre.titre')}>
        <EtatVide icone={iconesMetier.comprendre} titre={t('comprendre.introuvableTitre')} message={t('comprendre.introuvable')} />
      </Ecran>
    );
  }

  const article = articleMedical(id, langueContenu(i18n.language));
  // Le premier paragraphe porte le bandeau « Non validé » ; les suivants se lisent à la suite.
  const [premier = '', ...suite] = article.corps.texte.split(/\n\s*\n/);

  return (
    <Ecran testID="ecran-article" onRetour={() => router.back()} titre={article.titre.texte}>
      <View className="gap-6 pt-2">
        <BlocMedical paragraphes={[{ ...article.corps, texte: premier }]} />
        {suite.map((texte) => (
          <View key={texte} className="px-ecran">
            <Texte variante="corps">{texte}</Texte>
          </View>
        ))}
      </View>
    </Ecran>
  );
}
