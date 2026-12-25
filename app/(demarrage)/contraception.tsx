import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { typesMethode } from '@/domain/types';
import { NB_ETAPES_DEMARRAGE, useBrouillonDemarrage } from '@/features/session/demarrage';
import { Bouton, Ecran, Puce } from '@/ui';

export default function ContraceptionDemarrage() {
  const { t } = useTranslation();
  const router = useRouter();
  const methode = useBrouillonDemarrage((s) => s.methode);
  const modifier = useBrouillonDemarrage((s) => s.modifier);

  return (
    <Ecran
      testID="ecran-contraception-demarrage"
      onRetour={() => router.back()}
      surtitre={t('commun.etape', { n: 6, total: NB_ETAPES_DEMARRAGE })}
      titre={t('demarrage.contraception.titre')}
      intro={t('demarrage.contraception.aide')}
      pied={<Bouton testID="contraception-continuer" libelle={t('commun.continuer')} onPress={() => router.push('/protection')} />}
    >
      <View accessibilityRole="radiogroup" className="gap-2 px-ecran pt-4">
        {typesMethode.map((m) => (
          <Puce
            key={m}
            testID={`methode-${m}`}
            mode="radio"
            libelle={t(`methodes.${m}`)}
            selectionnee={methode === m}
            onPress={() => modifier({ methode: m })}
          />
        ))}
      </View>
    </Ecran>
  );
}
