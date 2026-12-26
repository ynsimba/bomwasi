import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { articleMedical, idsArticles, langueContenu, rechercherArticles } from '@/features/contraception/contenus';
import { Bandeau, CarteReglage, Champ, Ecran, EtatVide, iconesInterface, iconesMetier, LigneListe } from '@/ui';

/** Articles courts disponibles hors ligne, avec recherche locale (aucune requête réseau). */
export default function EcranComprendre() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const [requete, setRequete] = useState('');
  const langue = langueContenu(i18n.language);
  const articles = useMemo(() => idsArticles.map((id) => articleMedical(id, langue)), [langue]);
  const resultats = rechercherArticles(articles, requete);
  const brouillon = articles.some((a) => a.corps.statut === 'brouillon' || a.titre.statut === 'brouillon');

  return (
    <Ecran testID="ecran-comprendre" onRetour={() => router.back()} titre={t('comprendre.titre')} intro={t('comprendre.intro')}>
      <View className="h-2" />
      <CarteReglage icone={iconesInterface.recherche} fond="bg-peche" ton="terre" titre={t('comprendre.rechercher')}>
        <Champ
          testID="comprendre-recherche"
          libelle={t('comprendre.rechercher')}
          afficherLibelle={false}
          value={requete}
          onChangeText={setRequete}
          autoCorrect={false}
          returnKeyType="search"
        />
      </CarteReglage>

      {brouillon ? (
        <View className="mb-4">
          <Bandeau marge ton="non-valide" testID="bandeau-non-valide" message={t('contenu.nonValideDetail')} />
        </View>
      ) : null}

      {resultats.length === 0 ? (
        <EtatVide
          icone={iconesInterface.recherche}
          titre={t('comprendre.aucunTitre')}
          message={t('comprendre.aucun', { requete })}
          action={{
            libelle: t('comprendre.effacer'),
            onPress: () => setRequete(''),
          }}
        />
      ) : (
        <View accessibilityLiveRegion="polite">
          <CarteReglage
            icone={iconesInterface.informations}
            fond="bg-lilas"
            ton="indigo"
            titre={t('comprendre.articles', { count: resultats.length })}
            testID="carte-articles"
            lignes={resultats.map((a) => (
              <LigneListe
                key={a.id}
                testID={`article-${a.id}`}
                icone={iconesMetier.comprendre}
                titre={a.titre.texte}
                onPress={() =>
                  router.push({
                    pathname: '/article/[id]',
                    params: { id: a.id },
                  })
                }
              />
            ))}
          />
        </View>
      )}
    </Ecran>
  );
}
