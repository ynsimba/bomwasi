import { Linking, View } from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { contenusMedicaux, sourcesContenus } from '@/features/contraception/contenus';
import { Ecran, iconesInterface, LigneListe, Texte } from '@/ui';

export default function EcranAPropos() {
  const { t } = useTranslation();
  const router = useRouter();
  const version = Constants.expoConfig?.version ?? '';
  const versionContenus = Math.max(...contenusMedicaux.map((c) => c.version));
  const nbValides = contenusMedicaux.filter((c) => c.statut === 'valide').length;
  const sources = sourcesContenus();

  return (
    <Ecran testID="ecran-a-propos" onRetour={() => router.back()} titre={t('aPropos.titre')}>
      <View className="gap-8 pt-4">
        <View className="gap-3 px-ecran">
          <Texte variante="titre-3">{t('aPropos.limites')}</Texte>
          {(['limite1', 'limite2', 'limite3', 'limite4'] as const).map((cle) => (
            <Texte key={cle} variante="corps">
              {t(`aPropos.${cle}`)}
            </Texte>
          ))}
        </View>

        <View className="gap-2">
          <View className="px-ecran">
            <Texte variante="titre-3">{t('aPropos.versions')}</Texte>
          </View>
          <View className="border-t border-encre-douce/30">
            <LigneListe testID="version-app" titre={t('aPropos.versionApp')} valeur={version} />
            <LigneListe
              testID="version-contenus"
              titre={t('aPropos.versionContenus', { version: versionContenus })}
              sousTitre={t('aPropos.etatContenus', { valides: nbValides, total: contenusMedicaux.length })}
            />
          </View>
        </View>

        <View className="gap-2">
          <View className="gap-1 px-ecran">
            <Texte variante="titre-3">{t('aPropos.sources')}</Texte>
            <Texte variante="petit" ton="encre-douce">
              {t('aPropos.sourcesAide')}
            </Texte>
          </View>
          <View className="border-t border-encre-douce/30">
            {sources.map((s) => (
              <LigneListe
                key={s.url}
                icone={iconesInterface.info}
                titre={s.source}
                sousTitre={s.url}
                onPress={() => void Linking.openURL(s.url)}
              />
            ))}
          </View>
        </View>
      </View>
    </Ecran>
  );
}
