import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { moisDe } from '@/domain/dates';
import { libelleHeure } from '@/domain/rappels';
import { grouperParMois } from '@/domain/rapports';
import type { Rapport } from '@/domain/types';
import { useSession } from '@/features/session/session';
import { Bouton, CarteListe, Ecran, EtatVide, Icone, iconesInterface, libelleJourSemaine, libelleMois, LigneListe, Texte } from '@/ui';

/** Pastille de la ligne : bouclier coché (protégé) ou bouclier d'alerte (non protégé) ; le libellé le dit aussi. */
function Pastille({ protege }: { protege: boolean }) {
  return (
    <View className={`h-10 w-10 items-center justify-center rounded-full ${protege ? 'bg-lilas' : 'bg-peche'}`}>
      <Icone icone={protege ? iconesInterface.protege : iconesInterface.nonProtege} taille={22} ton={protege ? 'indigo' : 'terre'} />
    </View>
  );
}

/** Mois affichés d'abord, puis à chaque appui sur « Mois précédents » : l'écran reste léger après des années. */
const MOIS_PAR_PAGE = 12;

/** Historique des rapports notés (D65) : date, heure, partenaire, protégé ou non ; regroupés par mois. */
export default function HistoriqueRapports() {
  const { t } = useTranslation();
  const router = useRouter();
  const rapports = useSession((s) => s.rapports);
  const groupes = useMemo(() => grouperParMois(rapports), [rapports]);
  const [nbMois, setNbMois] = useState(MOIS_PAR_PAGE);

  const ligne = (r: Rapport) => (
    <LigneListe
      key={r.id}
      testID={`historique-${r.id}`}
      visuel={() => <Pastille protege={r.protege} />}
      titre={t('historique.ligne', {
        date: libelleJourSemaine(t, r.date),
        heure: libelleHeure(r.heure),
      })}
      sousTitre={[
        t(r.protege ? 'historique.protege' : 'historique.nonProtege'),
        r.partenaire ? t('historique.avec', { nom: r.partenaire }) : null,
      ]
        .filter(Boolean)
        .join(' · ')}
      onPress={() => router.push({ pathname: '/rapports/[id]', params: { id: r.id } })}
    />
  );

  return (
    <Ecran
      testID="ecran-historique-rapports"
      onRetour={() => router.back()}
      titre={t('historique.titre')}
      intro={t('historique.intro')}
      pied={
        groupes.length > 0 ? (
          <Bouton
            testID="historique-noter"
            icone={iconesInterface.plus}
            libelle={t('historique.noter')}
            onPress={() => router.push('/rapport')}
          />
        ) : undefined
      }
    >
      {groupes.length === 0 ? (
        <EtatVide
          icone={iconesInterface.historique}
          titre={t('historique.videTitre')}
          message={t('historique.vide')}
          action={{
            libelle: t('historique.noter'),
            onPress: () => router.push('/rapport'),
          }}
        />
      ) : (
        <View className="gap-6 pt-2">
          {groupes.slice(0, nbMois).map((g) => (
            <View key={g.mois} className="gap-3" testID={`historique-mois-${g.mois}`}>
              <View className="px-ecran">
                <Texte variante="titre-3" accessibilityRole="header">
                  {libelleMois(t, moisDe(`${g.mois}-01`))}
                </Texte>
              </View>
              <CarteListe>{g.rapports.map(ligne)}</CarteListe>
            </View>
          ))}
          {groupes.length > nbMois ? (
            <View className="px-ecran">
              <Bouton
                testID="historique-plus-anciens"
                variante="secondaire"
                libelle={t('historique.plusAnciens')}
                onPress={() => setNbMois((n) => n + MOIS_PAR_PAGE)}
              />
            </View>
          ) : null}
        </View>
      )}
    </Ecran>
  );
}
