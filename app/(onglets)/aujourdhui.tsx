import { useCallback, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { natureJour, proposerTestApresRetard } from '@/domain/cycle';
import { depuisDateLocale, type DateCivile } from '@/domain/dates';
import type { Flux } from '@/domain/types';
import { AnneauCycle } from '@/features/accueil/AnneauCycle';
import { cleSalutation } from '@/features/accueil/anneau';
import { BandeSemaine } from '@/features/accueil/BandeSemaine';
import { FeuilleNoter } from '@/features/journal/FeuilleNoter';
import { planSession } from '@/features/session/rappels-session';
import { estHormonale, methodeCourante, predictionDe } from '@/features/session/selecteurs';
import { useSession } from '@/features/session/session';
import { Bandeau, Bouton, CarteAction, Ecran, Icone, iconesInterface, iconesMetier, libelleJourSemaine, Texte } from '@/ui';

export default function Aujourdhui() {
  const { t } = useTranslation();
  const router = useRouter();
  const session = useSession();
  const { jour, journal } = session;
  const [saisie, setSaisie] = useState<{ date: DateCivile; flux?: Flux } | null>(null);
  // Chaque arrivée sur l'onglet rejoue la bande et retrace l'anneau ; hors de l'écran, la pulsation s'arrête.
  const [passage, setPassage] = useState(0);
  const [visible, setVisible] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setPassage((n) => n + 1);
      setVisible(true);
      return () => setVisible(false);
    }, []),
  );

  const prediction = useMemo(() => predictionDe(session, jour), [session, jour]);
  const hormonale = estHormonale(methodeCourante(session.methodes, jour));
  const avecNote = useMemo(() => new Set(journal.map((j) => j.date)), [journal]);
  const flux = useMemo(() => new Map<DateCivile, Flux | null>(journal.map((j) => [j.date, j.flux])), [journal]);
  const prochain = useMemo(() => planSession(session, jour, new Date())[0] ?? null, [session, jour]);

  const libelleRappels = prochain
    ? `${t('rappels.titre')}. ${t('accueil.prochainRappel')} : ${t('accueil.rappelLe', {
        date: libelleJourSemaine(t, depuisDateLocale(prochain.quand)),
        heure: `${String(prochain.quand.getHours()).padStart(2, '0')}:${String(prochain.quand.getMinutes()).padStart(2, '0')}`,
      })}`
    : `${t('rappels.titre')}. ${t('accueil.aucunRappel')}`;

  return (
    <Ecran testID="ecran-aujourdhui" bords={['top']}>
      <View className="gap-6 pt-2">
        <View className="flex-row items-center gap-3 px-ecran">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-rose-pale">
            <Icone icone={iconesMetier.flux} taille={24} ton="terre" />
          </View>
          <View className="flex-1">
            <Texte variante="petit" ton="encre-douce">
              {t(`accueil.${cleSalutation(new Date())}`)}
            </Texte>
            <Texte variante="titre-3">{libelleJourSemaine(t, jour)}</Texte>
          </View>
          <Pressable
            testID="bouton-rappels"
            accessibilityRole="button"
            accessibilityLabel={libelleRappels}
            onPress={() => router.push('/rappels')}
            className="h-14 w-14 items-center justify-center rounded-full bg-surface active:opacity-70"
          >
            <Icone icone={iconesMetier.rappel} taille={24} ton="encre" />
            {prochain ? <View testID="rappel-actif" className="absolute right-3.5 top-3.5 h-2.5 w-2.5 rounded-full bg-terre" /> : null}
          </Pressable>
        </View>

        <BandeSemaine
          key={passage}
          jour={jour}
          aUneNote={(d) => avecNote.has(d)}
          natureDe={(d) => natureJour(d, flux, prediction)}
          onChoisir={(date) => setSaisie({ date })}
        />

        <AnneauCycle prediction={prediction} jour={jour} hormonale={hormonale} passage={passage} actif={visible && saisie === null} />

        {prediction && prediction.retard > 0 ? (
          <View className="gap-3 px-ecran">
            <Bandeau ton="info" titre={t('accueil.retardTitre')} message={t('accueil.retardMessage')} />
            {proposerTestApresRetard(prediction) ? <Bandeau ton="info" message={t('accueil.test')} /> : null}
          </View>
        ) : null}

        <View className="flex-row gap-4 px-ecran">
          <CarteAction
            testID="carte-noter"
            titre={t('accueil.carteNoter')}
            icone={iconesInterface.humeur}
            arrets={[{ couleur: 'peche' }, { couleur: 'peche', opacite: 0.45 }]}
            onPress={() => setSaisie({ date: jour })}
          />
          <CarteAction
            testID="carte-tendances"
            titre={t('accueil.carteTendances')}
            icone={iconesInterface.tendances}
            arrets={[{ couleur: 'lilas' }, { couleur: 'lilas', opacite: 0.45 }]}
            onPress={() => router.push('/tendances')}
          />
        </View>

        {prediction?.reglesEnCours ? null : (
          <View className="px-ecran">
            <Bouton
              testID="regles-commencees"
              variante={prediction && prediction.retard > 0 ? 'principal' : 'secondaire'}
              icone={iconesMetier.flux}
              libelle={t('accueil.reglesCommencees')}
              onPress={() => setSaisie({ date: jour, flux: 'moyen' })}
            />
          </View>
        )}
      </View>

      <FeuilleNoter date={saisie?.date ?? null} fluxInitial={saisie?.flux} onFermer={() => setSaisie(null)} />
    </Ecran>
  );
}
