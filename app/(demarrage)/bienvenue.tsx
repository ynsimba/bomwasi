import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Embleme } from '@/features/accueil/Embleme';
import { NB_ETAPES_DEMARRAGE, useBrouillonDemarrage } from '@/features/session/demarrage';
import { Bouton, ChoixLangue, Ecran, Texte, usePreferences } from '@/ui';

export default function Bienvenue() {
  const { t } = useTranslation();
  const router = useRouter();
  const langue = useBrouillonDemarrage((s) => s.langue);
  const modifier = useBrouillonDemarrage((s) => s.modifier);
  const choisirLangue = usePreferences((s) => s.choisirLangue);

  return (
    <Ecran
      testID="ecran-bienvenue"
      surtitre={t('commun.etape', { n: 1, total: NB_ETAPES_DEMARRAGE })}
      titre={t('app.nom')}
      intro={t('demarrage.bienvenue.promesse')}
      pied={
        <Bouton
          testID="commencer"
          libelle={t('demarrage.bienvenue.commencer')}
          onPress={() => router.push('/confidentialite')}
        />
      }
    >
      <View className="py-6">
        <Embleme />
      </View>
      <View className="gap-3">
        <View className="px-ecran">
          <Texte variante="titre-3" accessibilityRole="header">
            {t('demarrage.bienvenue.langue')}
          </Texte>
        </View>
        <ChoixLangue
          valeur={langue}
          onChoisir={(l) => {
            modifier({ langue: l });
            choisirLangue(l);
          }}
        />
      </View>
    </Ecran>
  );
}
