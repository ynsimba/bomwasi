import { Linking, View } from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { contenusMedicaux, sourcesContenus } from '@/features/contraception/contenus';
import { CarteReglage, Ecran, iconesInterface, iconesMetier, LigneListe, type LucideIcon } from '@/ui';

/** Chaque limite a son icône : soignant, prévisions, protection, confidentialité. */
const limites: readonly { cle: 'limite1' | 'limite2' | 'limite3' | 'limite4'; icone: LucideIcon }[] = [
  { cle: 'limite1', icone: iconesMetier.soin },
  { cle: 'limite2', icone: iconesMetier.calendrier },
  { cle: 'limite3', icone: iconesInterface.protege },
  { cle: 'limite4', icone: iconesMetier.verrou },
];

export default function EcranAPropos() {
  const { t } = useTranslation();
  const router = useRouter();
  const version = Constants.expoConfig?.version ?? '';
  const versionContenus = Math.max(...contenusMedicaux.map((c) => c.version));
  const nbValides = contenusMedicaux.filter((c) => c.statut === 'valide').length;
  const sources = sourcesContenus();

  return (
    <Ecran testID="ecran-a-propos" onRetour={() => router.back()} titre={t('aPropos.titre')}>
      <View className="h-2" />
      <CarteReglage
        icone={iconesInterface.alerte}
        fond="bg-peche"
        ton="terre"
        titre={t('aPropos.limites')}
        testID="carte-limites"
        lignes={limites.map(({ cle, icone }) => (
          <LigneListe key={cle} testID={`a-propos-${cle}`} icone={icone} titre={t(`aPropos.${cle}`)} />
        ))}
      />

      <CarteReglage
        icone={iconesInterface.info}
        fond="bg-lilas"
        ton="indigo"
        titre={t('aPropos.versions')}
        testID="carte-versions"
        lignes={
          <>
            <LigneListe testID="version-app" icone={iconesInterface.themeTelephone} titre={t('aPropos.versionApp')} valeur={version} />
            <LigneListe
              testID="version-contenus"
              icone={iconesMetier.comprendre}
              titre={t('aPropos.versionContenus', { version: versionContenus })}
              sousTitre={t('aPropos.etatContenus', { valides: nbValides, total: contenusMedicaux.length })}
            />
          </>
        }
      />

      <CarteReglage
        icone={iconesInterface.informations}
        fond="bg-rose-pale"
        ton="indigo"
        titre={t('aPropos.sources')}
        aide={t('aPropos.sourcesAide')}
        testID="carte-sources"
        lignes={sources.map((s) => (
          <LigneListe
            key={s.url}
            icone={iconesInterface.ouvrir}
            titre={s.source}
            sousTitre={s.url}
            onPress={() => void Linking.openURL(s.url)}
          />
        ))}
      />
    </Ecran>
  );
}
