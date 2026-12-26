import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Bandeau, Bouton, Degrade, Ecran, Icone, iconesInterface, iconesMetier, Logo, ombres } from '@/ui';

/**
 * « J'ai déjà un compte » sans compte sur ce téléphone : le compte local ne
 * vit que sur l'appareil où il a été créé (D74). Avec un compte, l'aiguillage
 * mène directement au code (écran Verrou).
 */
export default function Connexion() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Ecran
      testID="ecran-connexion"
      onRetour={() => router.back()}
      avantTitre={<Logo largeur={150} testID="connexion-logo" />}
      surtitre={t('demarrage.compte.existantTexte')}
      titre={t('demarrage.connexion.titre')}
      intro={t('demarrage.connexion.texte')}
      pied={
        <>
          <Bouton testID="connexion-creer" libelle={t('demarrage.connexion.creer')} onPress={() => router.replace('/creer-compte')} />
          <Bouton variante="discret" libelle={t('commun.retour')} onPress={() => router.back()} />
        </>
      }
    >
      <View
        className="h-40 w-40 items-center justify-center self-center"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View className="absolute h-36 w-36 overflow-hidden rounded-full">
          <Degrade arrets={[{ couleur: 'lilas' }, { couleur: 'peche' }]} />
        </View>
        <View className="h-20 w-20 items-center justify-center rounded-full bg-fond" style={{ boxShadow: ombres.pastille }}>
          <Icone icone={iconesInterface.themeTelephone} taille={24} ton="indigo" />
        </View>
        <View className="absolute right-2 top-4 h-12 w-12 items-center justify-center rounded-full bg-fond" style={{ boxShadow: ombres.pastille }}>
          <Icone icone={iconesMetier.verrou} taille={22} ton="terre" />
        </View>
      </View>
      <View className="px-ecran pt-4">
        <Bandeau ton="info" message={t('demarrage.connexion.aide')} />
      </View>
    </Ecran>
  );
}
