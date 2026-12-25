import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { NB_ETAPES_DEMARRAGE } from '@/features/session/demarrage';
import { useSession } from '@/features/session/session';
import { Bandeau, Bouton, Ecran, Icone, iconesMetier, Texte, type LucideIcon } from '@/ui';

function Point({ icone, texte }: { icone: LucideIcon; texte: string }) {
  return (
    <View className="flex-row items-center gap-4 rounded-carte bg-surface p-4" accessible accessibilityLabel={texte}>
      <View className="h-12 w-12 items-center justify-center rounded-full bg-lilas">
        <Icone icone={icone} ton="encre" />
      </View>
      <View className="flex-1">
        <Texte variante="corps">{texte}</Texte>
      </View>
    </View>
  );
}

export default function ConfidentialiteDemarrage() {
  const { t } = useTranslation();
  const router = useRouter();
  const persistante = useSession((s) => s.base?.persistante ?? true);

  return (
    <Ecran
      testID="ecran-confidentialite-demarrage"
      onRetour={() => router.back()}
      surtitre={t('commun.etape', { n: 2, total: NB_ETAPES_DEMARRAGE })}
      titre={t('demarrage.confidentialite.titre')}
      pied={<Bouton libelle={t('commun.continuer')} onPress={() => router.push('/naissance')} />}
    >
      <View className="gap-3 px-ecran pt-2">
        <Point icone={iconesMetier.flux} texte={t('demarrage.confidentialite.stocke')} />
        <Point icone={iconesMetier.verrou} texte={t('demarrage.confidentialite.ou')} />
        <Point icone={iconesMetier.masquer} texte={t('demarrage.confidentialite.jamais')} />
        <Point icone={iconesMetier.suppression} texte={t('demarrage.confidentialite.controle')} />
      </View>
      {persistante ? null : (
        <View className="px-ecran pt-4">
          <Bandeau ton="info" message={t('demarrage.confidentialite.apercuWeb')} />
        </View>
      )}
    </Ecran>
  );
}
