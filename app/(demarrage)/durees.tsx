import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import {
  DUREE_CYCLE_INITIALE,
  DUREE_REGLES_INITIALE,
  NB_ETAPES_DEMARRAGE,
  useBrouillonDemarrage,
} from '@/features/session/demarrage';
import { Bouton, Compteur, Ecran, Puce } from '@/ui';

export default function Durees() {
  const { t } = useTranslation();
  const router = useRouter();
  const { dureeCycle, dureeRegles, modifier } = useBrouillonDemarrage();
  const jours = (n: number) => t('commun.jours', { count: n });

  return (
    <Ecran
      testID="ecran-durees"
      onRetour={() => router.back()}
      surtitre={t('commun.etape', { n: 5, total: NB_ETAPES_DEMARRAGE })}
      titre={t('demarrage.durees.titre')}
      intro={t('demarrage.durees.aide')}
      pied={<Bouton testID="durees-continuer" libelle={t('commun.continuer')} onPress={() => router.push('/contraception')} />}
    >
      <View className="gap-8 px-ecran pt-4">
        <View className="gap-3">
          <Compteur
            testID="duree-cycle"
            libelle={t('demarrage.durees.cycle')}
            aide={t('demarrage.durees.cycleAide')}
            valeur={dureeCycle ?? DUREE_CYCLE_INITIALE}
            min={15}
            max={90}
            format={jours}
            desactive={dureeCycle === null}
            onChange={(v) => modifier({ dureeCycle: v })}
          />
          <View className="flex-row">
            <Puce
              testID="duree-cycle-nsp"
              libelle={t('commun.nsp')}
              selectionnee={dureeCycle === null}
              onPress={() => modifier({ dureeCycle: dureeCycle === null ? DUREE_CYCLE_INITIALE : null })}
            />
          </View>
        </View>
        <View className="gap-3">
          <Compteur
            testID="duree-regles"
            libelle={t('demarrage.durees.regles')}
            valeur={dureeRegles ?? DUREE_REGLES_INITIALE}
            min={1}
            max={15}
            format={jours}
            desactive={dureeRegles === null}
            onChange={(v) => modifier({ dureeRegles: v })}
          />
          <View className="flex-row">
            <Puce
              testID="duree-regles-nsp"
              libelle={t('commun.nsp')}
              selectionnee={dureeRegles === null}
              onPress={() => modifier({ dureeRegles: dureeRegles === null ? DUREE_REGLES_INITIALE : null })}
            />
          </View>
        </View>
      </View>
    </Ecran>
  );
}
