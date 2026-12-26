import { useCallback, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { useFocusEffect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { natureJour, probabiliteGrossesseDuJour, proposerTestApresRetard } from '@/domain/cycle';
import { depuisDateLocale, type DateCivile } from '@/domain/dates';
import type { Flux } from '@/domain/types';
import { urgenceEnCours } from '@/domain/urgence';
import { AnneauCycle } from '@/features/accueil/AnneauCycle';
import { cleSalutation } from '@/features/accueil/anneau';
import { BandeSemaine } from '@/features/accueil/BandeSemaine';
import { BlocMedical } from '@/features/contraception/BlocMedical';
import { useParagraphesMedicaux } from '@/features/contraception/contenus';
import { FeuilleNoter } from '@/features/journal/FeuilleNoter';
import { planSession } from '@/features/session/rappels-session';
import { estHormonale, methodeCourante, predictionDe } from '@/features/session/selecteurs';
import { useSession } from '@/features/session/session';
import { Bandeau,
  Bouton,
  CarteAction,
  CarteReglage,
  CarteVedette,
  Cloche,
  CoucheEtats,
  Ecran,
  Icone,
  iconesInterface,
  iconesMetier,
  libelleJourSemaine,
  Logo,
  Texte,
  useEtats, useEntree, formatHeure } from '@/ui';

/** Petit message du jour, tiré de la période fertile estimée (D83). Textes médicaux de content/medical. */
function MessageGrossesse({ niveau }: { niveau: 'plus_elevee' | 'moins_elevee' | null }) {
  const paragraphe = useParagraphesMedicaux();
  if (!niveau) return null;
  const eleve = niveau === 'plus_elevee';
  const cle = eleve ? 'fertile' : 'horsFertile';
  return (
    <View className="-mb-4">
      <CarteReglage
        testID={`message-grossesse-${cle}`}
        icone={eleve ? iconesInterface.alerte : iconesInterface.info}
        fond={eleve ? 'bg-peche' : 'bg-lilas'}
        ton={eleve ? 'terre' : 'indigo'}
        titre={paragraphe(`aujourdhui.${cle}.titre`).texte}
      >
        <BlocMedical marge={false} paragraphes={[paragraphe(`aujourdhui.${cle}.texte`)]} />
      </CarteReglage>
    </View>
  );
}

export default function Aujourdhui() {
  const siMouvement = useEntree();
  const { t } = useTranslation();
  const router = useRouter();
  const session = useSession();
  const { jour, journal } = session;
  const pseudo = session.reglages.pseudo;
  const [saisie, setSaisie] = useState<{ date: DateCivile; flux?: Flux } | null>(null);
  // Chaque arrivée sur l'onglet rejoue la bande et retrace l'anneau ; hors de l'écran, la pulsation s'arrête.
  const [passage, setPassage] = useState(0);
  const [visible, setVisible] = useState(true);
  const [arrivee, setArrivee] = useState(() => new Date());
  useFocusEffect(
    useCallback(() => {
      setPassage((n) => n + 1);
      setArrivee(new Date());
      setVisible(true);
      return () => setVisible(false);
    }, []),
  );

  const prediction = useMemo(() => predictionDe(session, jour), [session, jour]);
  const hormonale = estHormonale(methodeCourante(session.methodes, jour));
  const avecNote = useMemo(() => new Set(journal.map((j) => j.date)), [journal]);
  const flux = useMemo(() => new Map<DateCivile, Flux | null>(journal.map((j) => [j.date, j.flux])), [journal]);
  const etatsCloche = useEtats({ echelle: 0.92 });
  const prochain = useMemo(() => planSession(session, jour, new Date())[0] ?? null, [session, jour]);
  // Rapport pour lequel une action reste possible (D64) : la notification neutre mène ici. Recalculé à chaque arrivée.
  const enCours = useMemo(() => urgenceEnCours(session.rapports, arrivee), [session.rapports, arrivee]);

  const libelleRappels = prochain
    ? `${t('rappels.titre')}. ${t('accueil.prochainRappel')} : ${t('accueil.rappelLe', {
        date: libelleJourSemaine(t, depuisDateLocale(prochain.quand)),
        heure: formatHeure(t, `${String(prochain.quand.getHours()).padStart(2, '0')}:${String(prochain.quand.getMinutes()).padStart(2, '0')}`),
      })}`
    : `${t('rappels.titre')}. ${t('accueil.aucunRappel')}`;

  return (
    <Ecran testID="ecran-aujourdhui" bords={['top']}>
      <View className="gap-6 pt-2">
        <View className="px-ecran">
          <Logo largeur={120} testID="accueil-logo" />
        </View>
        <View className="flex-row items-center gap-3 px-ecran">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-rose-pale">
            <Icone icone={iconesMetier.flux} taille={24} ton="terre" />
          </View>
          <View className="flex-1">
            <Texte variante="petit" ton="encre-douce">
              {pseudo ? t(`accueil.${cleSalutation(new Date())}Pseudo`, { pseudo }) : t(`accueil.${cleSalutation(new Date())}`)}
            </Texte>
            <Texte variante="titre-3">{libelleJourSemaine(t, jour)}</Texte>
          </View>
          <Animated.View style={etatsCloche.style}>
            <Pressable
              testID="bouton-rappels"
              accessibilityRole="button"
              accessibilityLabel={libelleRappels}
              onPress={() => router.push('/rappels')}
              {...etatsCloche.gestes}
              className="h-14 w-14 items-center justify-center rounded-full bg-surface"
            >
              <CoucheEtats etats={etatsCloche} rayon={28} />
              <Cloche active={prochain !== null} etats={etatsCloche} taille={24} retraitPoint={12} />
            </Pressable>
          </Animated.View>
        </View>

        {enCours ? (
          <Animated.View entering={siMouvement(FadeInDown.duration(320).reduceMotion(ReduceMotion.System))}>
            <View className="px-ecran">
              <CarteVedette
                testID="carte-point-attend"
                titre={t('accueil.pointAttend')}
                texte={t('accueil.pointAttendAide')}
                arrets={[{ couleur: 'rose', opacite: 0.75 }, { couleur: 'peche' }]}
                icone={iconesInterface.ouvrir}
                onPress={() => router.push({ pathname: '/urgence/[id]', params: { id: enCours.id } })}
              />
            </View>
          </Animated.View>
        ) : null}

        <BandeSemaine
          key={passage}
          jour={jour}
          aUneNote={(d) => avecNote.has(d)}
          natureDe={(d) => natureJour(d, flux, prediction)}
          onChoisir={(date) => setSaisie({ date })}
        />

        <AnneauCycle prediction={prediction} jour={jour} hormonale={hormonale} passage={passage} actif={visible && saisie === null} />

        <MessageGrossesse niveau={probabiliteGrossesseDuJour(jour, prediction)} />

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
