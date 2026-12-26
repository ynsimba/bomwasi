import { useState } from 'react';
import { View } from 'react-native';
import Animated, { ReduceMotion, ZoomIn } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { useTranslation } from 'react-i18next';

import { ajouterJours, type DateCivile } from '@/domain/dates';
import { heureArrondie, LONGUEUR_MAX_PARTENAIRE, nettoyerPartenaire } from '@/domain/rapports';
import type { Rapport } from '@/domain/types';
import { etatUrgence, heuresEcoulees } from '@/domain/urgence';
import { useSession } from '@/features/session/session';
import {
  Apparition,
  Bandeau,
  Bouton,
  CarteReglage,
  Champ,
  ChoixHeure,
  Ecran,
  Icone,
  iconesInterface,
  iconesMetier,
  SelecteurDate,
  Texte,
} from '@/ui';

/** Même borne que la saisie d'urgence : au-delà, l'historique n'a plus besoin d'une saisie au jour près. */
const JOURS_MAX_SAISIE = 60;

/**
 * Noter un rapport (D64, D65) : quand, avec qui (facultatif), puis « étais-tu protégée ? ».
 * Oui : le rapport est gardé dans l'historique, sans rappel, puis félicitations.
 * Non (ou doute) : parcours d'urgence, prérempli, qui enregistre le rapport et programme les rappels.
 */
export default function EcranRapport() {
  const { t } = useTranslation();
  const router = useRouter();
  const jour = useSession((s) => s.jour);
  const ecrire = useSession((s) => s.ecrire);
  const [date, setDate] = useState<DateCivile>(jour);
  const [heure, setHeure] = useState(() => heureArrondie(new Date()));
  const [partenaire, setPartenaire] = useState('');
  const [erreur, setErreur] = useState<'futur' | 'enregistrement' | null>(null);
  const [enregistre, setEnregistre] = useState(false);

  const estFuture = () => etatUrgence(heuresEcoulees({ date, heure }, new Date())) === 'invalide';

  const protegee = async () => {
    if (estFuture()) {
      setErreur('futur');
      return;
    }
    const rapport: Rapport = {
      id: randomUUID(),
      date,
      heure,
      raison: null,
      priseUrgence: null,
      protege: true,
      partenaire: nettoyerPartenaire(partenaire),
    };
    try {
      await ecrire((d) => d.enregistrerRapport(rapport, []));
      setErreur(null);
      setEnregistre(true);
    } catch {
      setErreur('enregistrement');
    }
  };

  const nonProtegee = () => {
    if (estFuture()) {
      setErreur('futur');
      return;
    }
    router.replace({ pathname: '/urgence', params: { date, heure, partenaire: nettoyerPartenaire(partenaire) ?? '' } });
  };

  if (enregistre) {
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
          <View className="w-full gap-3 pt-4">
            <Bouton testID="rapport-terminer" libelle={t('rapport.terminer')} onPress={() => router.back()} />
            <Bouton
              testID="rapport-voir-historique"
              variante="discret"
              icone={iconesInterface.historique}
              libelle={t('rapport.voirHistorique')}
              onPress={() => router.replace('/rapports')}
            />
          </View>
        </View>
      </Ecran>
    );
  }

  return (
    <Ecran testID="ecran-rapport" onRetour={() => router.back()} titre={t('rapport.titre')}>
      <View className="gap-4 pt-2">
        <CarteReglage
          icone={iconesMetier.calendrier}
          fond="bg-peche"
          ton="terre"
          titre={t('rapport.quandTitre')}
          aide={t('rapport.quandAide')}
          testID="carte-rapport-quand"
        >
          <View className="gap-5">
            <SelecteurDate
              testID="rapport-date"
              valeur={date}
              onChange={setDate}
              min={ajouterJours(jour, -JOURS_MAX_SAISIE)}
              max={jour}
              aujourdhui={jour}
            />
            <ChoixHeure testID="rapport-heure" libelle={t('rapport.heure')} valeur={heure} onChange={setHeure} marge={false} />
          </View>
        </CarteReglage>

        <CarteReglage
          icone={iconesInterface.partenaire}
          fond="bg-rose-pale"
          ton="indigo"
          titre={t('rapport.partenaireTitre')}
          aide={t('rapport.partenaireAide')}
        >
          <Champ
            testID="rapport-partenaire"
            libelle={t('rapport.partenaire')}
            value={partenaire}
            onChangeText={setPartenaire}
            maxLength={LONGUEUR_MAX_PARTENAIRE}
            autoCapitalize="words"
            autoCorrect={false}
            autoComplete="off"
            importantForAutofill="no"
            returnKeyType="done"
          />
        </CarteReglage>

        <CarteReglage icone={iconesMetier.soin} fond="bg-lilas" ton="indigo" titre={t('rapport.question')} aide={t('rapport.questionAide')}>
          <View className="gap-3">
            {erreur ? (
              <Bandeau
                ton="attention"
                testID="rapport-erreur"
                message={t(erreur === 'futur' ? 'urgence.heureFuture' : 'commun.erreur')}
              />
            ) : null}
            <Bouton testID="rapport-oui" libelle={t('rapport.oui')} onPress={() => void protegee()} />
            <Bouton testID="rapport-non" variante="secondaire" libelle={t('rapport.non')} onPress={nonProtegee} />
          </View>
        </CarteReglage>
      </View>
    </Ecran>
  );
}
