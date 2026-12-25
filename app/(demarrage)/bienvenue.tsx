import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Embleme } from '@/features/accueil/Embleme';
import { NB_ETAPES_DEMARRAGE, useBrouillonDemarrage } from '@/features/session/demarrage';
import { langues } from '@/i18n';
import { Bouton, Ecran, Puce, Texte, usePreferences } from '@/ui';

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
      <View className="gap-3 px-ecran">
        <Texte variante="etiquette">{t('demarrage.bienvenue.langue')}</Texte>
        <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
          {langues.map((l) => (
            <Puce
              key={l}
              testID={`langue-${l}`}
              mode="radio"
              libelle={t(`langue.${l}`)}
              selectionnee={langue === l}
              onPress={() => {
                modifier({ langue: l });
                choisirLangue(l);
              }}
            />
          ))}
        </View>
      </View>
    </Ecran>
  );
}
