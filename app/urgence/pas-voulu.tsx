import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { BlocMedical } from '@/features/contraception/BlocMedical';
import { useParagraphesMedicaux } from '@/features/contraception/contenus';
import { Bouton, Ecran, Texte } from '@/ui';

/** Écran sobre : aucun récit demandé, rien n'est enregistré (SPEC §7, point 7). */
export default function UrgencePasVoulu() {
  const { t } = useTranslation();
  const router = useRouter();
  const paragraphe = useParagraphesMedicaux();
  return (
    <Ecran
      testID="ecran-pas-voulu"
      onRetour={() => router.back()}
      titre={t('urgence.pasVouluTitre')}
      pied={<Bouton testID="pas-voulu-retour" variante="secondaire" libelle={t('commun.retour')} onPress={() => router.back()} />}
    >
      <View className="gap-6 pt-2">
        <BlocMedical paragraphes={[paragraphe('urgence.pasVoulu'), paragraphe('urgence.pep'), paragraphe('urgence.ist')]} />
        <View className="px-ecran">
          <Texte variante="petit" ton="encre-douce">
            {t('urgence.rienEnregistre')}
          </Texte>
        </View>
      </View>
    </Ecran>
  );
}
