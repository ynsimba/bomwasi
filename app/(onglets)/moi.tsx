import { View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useSession } from '@/features/session/session';
import { Ecran, iconesInterface, iconesMetier, LigneListe, Texte, type LucideIcon } from '@/ui';

interface Entree {
  testID: string;
  icone: LucideIcon;
  titre: string;
  sousTitre: string;
  route: Href;
}

export default function OngletMoi() {
  const { t } = useTranslation();
  const router = useRouter();
  const pinActif = useSession((s) => s.pinActif);

  const sections: { titre: string; entrees: Entree[] }[] = [
    {
      titre: t('moi.reglages'),
      entrees: [
        { testID: 'moi-profil', icone: iconesMetier.moi, titre: t('profil.titre'), sousTitre: t('moi.profilAide'), route: '/profil' },
        {
          testID: 'moi-securite',
          icone: iconesMetier.verrou,
          titre: t('securite.titre'),
          sousTitre: t(pinActif ? 'moi.securiteActive' : 'moi.securiteInactive'),
          route: '/securite',
        },
        { testID: 'moi-donnees', icone: iconesMetier.export, titre: t('donnees.titre'), sousTitre: t('moi.donneesAide'), route: '/donnees' },
      ],
    },
    {
      titre: t('moi.informations'),
      entrees: [
        {
          testID: 'moi-comprendre',
          icone: iconesMetier.comprendre,
          titre: t('comprendre.titre'),
          sousTitre: t('moi.comprendreAide'),
          route: '/comprendre',
        },
        { testID: 'moi-aide', icone: iconesMetier.soin, titre: t('aide.titre'), sousTitre: t('moi.aideAide'), route: '/aide' },
        {
          testID: 'moi-a-propos',
          icone: iconesInterface.info,
          titre: t('aPropos.titre'),
          sousTitre: t('moi.aProposAide'),
          route: '/a-propos',
        },
      ],
    },
  ];

  return (
    <Ecran testID="ecran-moi" bords={['top']} titre={t('onglets.moi')}>
      <View className="gap-8 pt-2">
        {sections.map((s) => (
          <View key={s.titre} className="gap-2">
            <View className="px-ecran">
              <Texte variante="titre-3">{s.titre}</Texte>
            </View>
            <View className="border-t border-encre-douce/30">
              {s.entrees.map((e) => (
                <LigneListe
                  key={e.testID}
                  testID={e.testID}
                  icone={e.icone}
                  titre={e.titre}
                  sousTitre={e.sousTitre}
                  onPress={() => router.push(e.route)}
                />
              ))}
            </View>
          </View>
        ))}
      </View>
    </Ecran>
  );
}
