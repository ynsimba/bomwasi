import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { useTranslation } from 'react-i18next';

import { ajouterJours, estDateCivile, type DateCivile } from '@/domain/dates';
import { heureArrondie, nettoyerPartenaire } from '@/domain/rapports';
import { raisonsRapport, type RaisonRapport, type Rapport } from '@/domain/types';
import { estHeure, etatUrgence, heuresEcoulees, rappelsPonctuelsRapport } from '@/domain/urgence';
import { demanderPermission } from '@/features/contraception/notifications';
import { CartePartenaire, CarteQuand } from '@/features/contraception/SaisieRapport';
import { useSession } from '@/features/session/session';
import { Bandeau, Bouton, CarteListe, CarteReglage, Ecran, iconesInterface, iconesMetier, LigneListe, Puce } from '@/ui';

/** Au-delà, le parcours oriente de toute façon vers un soignant. */
const JOURS_MAX_SAISIE = 60;

/**
 * Rapport non protégé : date, heure, partenaire et raison facultatifs. Aucun récit demandé.
 * Venant de « Noter un rapport », la date, l'heure et le partenaire sont préremplis (D65).
 * L'état est recalculé à chaque ouverture de l'écran suivant.
 */
export default function UrgenceSaisie() {
  const { t } = useTranslation();
  const router = useRouter();
  const jour = useSession((s) => s.jour);
  const ecrire = useSession((s) => s.ecrire);
  const params = useLocalSearchParams<{ date?: string; heure?: string; partenaire?: string }>();
  const min = ajouterJours(jour, -JOURS_MAX_SAISIE);
  const [date, setDate] = useState<DateCivile>(() =>
    params.date && estDateCivile(params.date) && params.date >= min && params.date <= jour ? params.date : jour,
  );
  const [heure, setHeure] = useState(() => (params.heure && estHeure(params.heure) ? params.heure : heureArrondie(new Date())));
  const [partenaire, setPartenaire] = useState(() => nettoyerPartenaire(params.partenaire) ?? '');
  const [raison, setRaison] = useState<RaisonRapport | null>(null);
  const [erreur, setErreur] = useState<'futur' | 'enregistrement' | null>(null);

  const continuer = async () => {
    const maintenant = new Date();
    const rapport: Rapport = {
      id: randomUUID(),
      date,
      heure,
      raison,
      priseUrgence: null,
      protege: false,
      partenaire: nettoyerPartenaire(partenaire),
    };
    if (etatUrgence(heuresEcoulees(rapport, maintenant)) === 'invalide') {
      setErreur('futur');
      return;
    }
    setErreur(null);
    const ponctuels = rappelsPonctuelsRapport(rapport, maintenant);
    try {
      await ecrire((d) => d.enregistrerRapport(rapport, ponctuels));
      // Les rappels viennent d'être programmés : l'autorisation est demandée maintenant (SPEC §9), jamais avant.
      if (ponctuels.some((r) => r.type === 'point')) await demanderPermission().catch(() => undefined);
      router.replace({ pathname: '/urgence/[id]', params: { id: rapport.id } });
    } catch {
      setErreur('enregistrement');
    }
  };

  return (
    <Ecran
      testID="ecran-urgence"
      onRetour={() => router.back()}
      titre={t('urgence.titre')}
      intro={t('urgence.intro')}
      pied={<Bouton testID="urgence-continuer" libelle={t('urgence.voir')} onPress={() => void continuer()} />}
    >
      <View className="h-2" />
      <CarteQuand
        prefixe="urgence"
        date={date}
        onDate={setDate}
        heure={heure}
        onHeure={setHeure}
        min={min}
        max={jour}
        aujourdhui={jour}
      />
      <CartePartenaire testID="urgence-partenaire" valeur={partenaire} onChange={setPartenaire} />

      <CarteReglage
        icone={iconesInterface.info}
        fond="bg-lilas"
        ton="indigo"
        titre={t('urgence.raison')}
        aide={t('urgence.raisonAide')}
        testID="carte-urgence-raison"
      >
        <View accessibilityRole="radiogroup" className="gap-2">
          {raisonsRapport.map((r) => (
            <Puce
              key={r}
              testID={`raison-${r}`}
              mode="radio"
              libelle={t(`urgence.raisons.${r}`)}
              selectionnee={raison === r}
              onPress={() => setRaison(raison === r ? null : r)}
            />
          ))}
        </View>
      </CarteReglage>

      {erreur ? (
        <View className="mb-4">
          <Bandeau
            marge
            ton="attention"
            testID="urgence-erreur"
            message={t(erreur === 'futur' ? 'urgence.heureFuture' : 'commun.erreur')}
          />
        </View>
      ) : null}

      <CarteListe>
        <LigneListe
          testID="lien-pas-voulu"
          icone={iconesMetier.soin}
          titre={t('urgence.pasVoulu')}
          sousTitre={t('urgence.pasVouluAide')}
          onPress={() => router.push('/urgence/pas-voulu')}
        />
      </CarteListe>
    </Ecran>
  );
}
