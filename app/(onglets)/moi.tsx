import { View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useSession } from '@/features/session/session';
import { CarteReglage, Ecran, iconesInterface, iconesMetier, LigneListe, type LucideIcon } from '@/ui';
import type { NomJeton } from '@/ui/jetons';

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

  const sections: { titre: string; icone: LucideIcon; fond: string; ton: NomJeton; entrees: Entree[] }[] = [
    {
      titre: t('moi.reglages'),
      icone: iconesInterface.reglages,
      fond: 'bg-lilas',
      ton: 'indigo',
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
      titre: t('moi.sante'),
      icone: iconesInterface.sante,
      fond: 'bg-rose-pale',
      ton: 'terre',
      entrees: [
        { testID: 'moi-sante', icone: iconesInterface.constantes, titre: t('sante.titre'), sousTitre: t('moi.santeAide'), route: '/sante' },
      ],
    },
    {
      titre: t('moi.informations'),
      icone: iconesInterface.informations,
      fond: 'bg-peche',
      ton: 'terre',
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
      <View className="h-2" />
      {sections.map((s) => (
        <CarteReglage
          key={s.titre}
          icone={s.icone}
          fond={s.fond}
          ton={s.ton}
          titre={s.titre}
          lignes={s.entrees.map((e) => (
            <LigneListe
              key={e.testID}
              testID={e.testID}
              icone={e.icone}
              titre={e.titre}
              sousTitre={e.sousTitre}
              onPress={() => router.push(e.route)}
            />
          ))}
        />
      ))}
    </Ecran>
  );
}
