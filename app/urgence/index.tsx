import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { useTranslation } from 'react-i18next';

import { ajouterJours, estDateCivile, type DateCivile } from '@/domain/dates';
import { heureArrondie, LONGUEUR_MAX_PARTENAIRE, nettoyerPartenaire } from '@/domain/rapports';
import { raisonsRapport, type RaisonRapport, type Rapport } from '@/domain/types';
import { estHeure, etatUrgence, heuresEcoulees, rappelsPonctuelsRapport } from '@/domain/urgence';
import { demanderPermission } from '@/features/contraception/notifications';
import { useSession } from '@/features/session/session';
import { Bandeau, Bouton, CarteListe, Champ, ChoixHeure, Ecran, iconesMetier, LigneListe, SelecteurDate, Puce, Texte } from '@/ui';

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
      <View className="gap-8 pt-4">
        <View className="gap-3 px-ecran">
          <Texte variante="corps-fort">{t('urgence.date')}</Texte>
          <SelecteurDate
            testID="urgence-date"
            valeur={date}
            onChange={setDate}
            min={min}
            max={jour}
            aujourdhui={jour}
          />
        </View>

        <ChoixHeure testID="urgence-heure" libelle={t('urgence.heure')} valeur={heure} onChange={setHeure} />

        <View className="px-ecran">
          <Champ
            testID="urgence-partenaire"
            libelle={t('rapport.partenaire')}
            aide={t('rapport.partenaireAide')}
            value={partenaire}
            onChangeText={setPartenaire}
            maxLength={LONGUEUR_MAX_PARTENAIRE}
            autoCapitalize="words"
            autoCorrect={false}
            autoComplete="off"
            importantForAutofill="no"
            returnKeyType="done"
          />
        </View>

        <View className="gap-3 px-ecran">
          <View className="gap-1">
            <Texte variante="corps-fort">{t('urgence.raison')}</Texte>
            <Texte variante="petit" ton="encre-douce">
              {t('urgence.raisonAide')}
            </Texte>
          </View>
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
        </View>

        {erreur ? (
          <Bandeau
            marge
            ton="attention"
            testID="urgence-erreur"
            message={t(erreur === 'futur' ? 'urgence.heureFuture' : 'commun.erreur')}
          />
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
      </View>
    </Ecran>
  );
}
