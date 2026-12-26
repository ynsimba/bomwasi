import { useState } from 'react';
import { View } from 'react-native';
import Animated, { ReduceMotion, ZoomIn } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Apparition, Bouton, CarteReglage, Ecran, Icone, iconesInterface, iconesMetier, Texte } from '@/ui';

/**
 * Noter un rapport (D64) : une seule question, « étais-tu protégée ? ».
 * Oui : félicitations, rien n'est enregistré. Non (ou doute) : parcours
 * d'urgence existant, qui enregistre le rapport et programme les rappels.
 */
export default function EcranRapport() {
  const { t } = useTranslation();
  const router = useRouter();
  const [protegee, setProtegee] = useState(false);

  if (protegee) {
    return (
      <Ecran testID="ecran-rapport" onRetour={() => router.back()} titre={t('rapport.titre')}>
        <View className="items-center gap-5 px-ecran pt-10" testID="rapport-bravo" accessibilityLiveRegion="polite">
          <Animated.View entering={ZoomIn.springify().damping(11).reduceMotion(ReduceMotion.System)}>
            <View className="h-24 w-24 items-center justify-center rounded-full bg-lilas">
              <Icone icone={iconesInterface.valide} taille={24} ton="indigo" />
            </View>
          </Animated.View>
          <Apparition delai={180}>
            <Texte variante="titre-2" className="text-center">
              {t('rapport.bravoTitre')}
            </Texte>
          </Apparition>
          <Apparition delai={280}>
            <Texte variante="corps" ton="encre-douce" className="text-center">
              {t('rapport.bravo')}
            </Texte>
          </Apparition>
          <View className="w-full pt-4">
            <Bouton testID="rapport-terminer" libelle={t('rapport.terminer')} onPress={() => router.back()} />
          </View>
        </View>
      </Ecran>
    );
  }

  return (
    <Ecran testID="ecran-rapport" onRetour={() => router.back()} titre={t('rapport.titre')}>
      <View className="h-2" />
      <CarteReglage icone={iconesMetier.soin} fond="bg-lilas" ton="indigo" titre={t('rapport.question')} aide={t('rapport.questionAide')}>
        <View className="gap-3">
          <Bouton testID="rapport-oui" libelle={t('rapport.oui')} onPress={() => setProtegee(true)} />
          <Bouton testID="rapport-non" variante="secondaire" libelle={t('rapport.non')} onPress={() => router.replace('/urgence')} />
        </View>
      </CarteReglage>
    </Ecran>
  );
}
