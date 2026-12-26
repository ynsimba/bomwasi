import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { natureJour } from '@/domain/cycle';
import { comparerMois, decalerMois, ecartJours, moisDe, type DateCivile, type MoisCivil } from '@/domain/dates';
import type { Flux } from '@/domain/types';
import { resumeFleuve } from '@/features/fleuve/resume';
import { CalendrierMois, Pastille } from '@/features/journal/CalendrierMois';
import { FeuilleJour } from '@/features/journal/FeuilleJour';
import { FeuilleNoter } from '@/features/journal/FeuilleNoter';
import { estHormonale, methodeCourante, predictionDe } from '@/features/session/selecteurs';
import { useSession } from '@/features/session/session';
import { Apparition, Degrade, Ecran, Icone, iconesInterface, iconesMetier, libelleJourMois, LigneListe, ombres, Texte } from '@/ui';

function Legende({ fertile }: { fertile: boolean }) {
  const { t } = useTranslation();
  const natures: ('regles' | 'regles_estimees' | 'fertile_estimee')[] = fertile
    ? ['regles', 'regles_estimees', 'fertile_estimee']
    : ['regles', 'regles_estimees'];
  return (
    <View className="flex-row flex-wrap gap-x-5 gap-y-3 px-ecran" testID="legende" accessibilityRole="list">
      {natures.map((n) => (
        <View key={n} className="flex-row items-center gap-2">
          <Pastille nature={n} />
          <Texte variante="petit">{t(`calendrier.legendesCourtes.${n}`)}</Texte>
        </View>
      ))}
      <View className="flex-row items-center gap-2">
        <View className="h-4 w-4 items-center justify-center">
          <View className="h-1.5 w-1.5 rounded-full bg-terre" />
        </View>
        <Texte variante="petit">{t('calendrier.legendesCourtes.spotting')}</Texte>
      </View>
      <View className="flex-row items-center gap-2">
        <View className="h-4 w-4 rounded-full border-2 border-pervenche" />
        <Texte variante="petit">{t('calendrier.legendesCourtes.aujourdhui')}</Texte>
      </View>
    </View>
  );
}

export default function Calendrier() {
  const { t } = useTranslation();
  const router = useRouter();
  const session = useSession();
  const { jour, journal } = session;
  const [mois, setMois] = useState<MoisCivil>(() => moisDe(jour));
  const [detail, setDetail] = useState<DateCivile | null>(null);
  const [saisie, setSaisie] = useState<DateCivile | null>(null);
  // Chaque retour sur l'onglet rejoue le glissement de la phrase de fiabilité.
  const [passage, setPassage] = useState(0);
  useFocusEffect(useCallback(() => setPassage((n) => n + 1), []));

  const prediction = useMemo(() => predictionDe(session, jour), [session, jour]);
  const hormonale = estHormonale(methodeCourante(session.methodes, jour));
  const flux = useMemo(() => new Map<DateCivile, Flux | null>(journal.map((j) => [j.date, j.flux])), [journal]);
  const avecNote = useMemo(() => new Set(journal.map((j) => j.date)), [journal]);
  const natureDe = (d: DateCivile) => natureJour(d, flux, prediction);
  const resume = resumeFleuve(t, prediction, hormonale);

  const courant = moisDe(jour);
  const premier = journal[0] ? moisDe(journal[0].date) : courant;
  const ilYaUnAn = decalerMois(courant, -12);
  const min = comparerMois(premier, ilYaUnAn) < 0 ? premier : ilYaUnAn;

  const messageProchaines = prediction
    ? prediction.reglesEnCours
      ? resume.detail
      : prediction.retard > 0
        ? resume.detail
        : t('calendrier.prochaines', {
            debut: libelleJourMois(t, prediction.prochainesRegles.debut),
            fin: libelleJourMois(t, prediction.prochainesRegles.fin),
          })
    : null;
  const ilYa = prediction ? ecartJours(prediction.dernierDebut, jour) : 0;

  return (
    <Ecran testID="ecran-calendrier" bords={['top']} titre={t('onglets.calendrier')}>
      <View className="gap-6">
        <CalendrierMois
          mois={mois}
          onChangerMois={setMois}
          min={min}
          max={decalerMois(courant, 6)}
          jour={jour}
          natureDe={natureDe}
          aUneNote={(d) => avecNote.has(d)}
          onChoisir={setDetail}
        />

        <Legende fertile={!hormonale && Boolean(prediction?.fertilite)} />

        {prediction && messageProchaines ? (
          <View className="mx-ecran gap-1 overflow-hidden rounded-carte px-5 py-5" testID="carte-prochaines">
            <Degrade arrets={[{ couleur: 'rose' }, { couleur: 'rose-pale' }]} sens="horizontal" rayon={28} />
            <Texte variante="titre-3">{messageProchaines}</Texte>
            {resume.fiabilite ? (
              <Apparition key={`${passage}-${resume.fiabilite}`} depuis={{ x: -24 }} delai={260} duree={520}>
                <Texte variante="petit" testID="fiabilite">
                  {resume.fiabilite}
                </Texte>
              </Apparition>
            ) : null}
          </View>
        ) : null}

        {prediction ? (
          <View className="gap-3 px-ecran">
            <Texte variante="titre-3">{t('calendrier.dernieresRegles')}</Texte>
            <View className="flex-row items-start gap-3 rounded-carte bg-surface px-5 py-4" testID="carte-dernieres">
              <Icone icone={iconesInterface.heure} taille={22} ton="terre" />
              <View className="flex-1 gap-1">
                <Texte variante="corps-fort">{t('calendrier.commencees', { date: libelleJourMois(t, prediction.dernierDebut) })}</Texte>
                <Texte variante="petit" ton="encre-douce">
                  {ilYa === 0 ? t('calendrier.ilYaAujourdhui') : t('calendrier.ilYa', { count: ilYa })}
                </Texte>
              </View>
            </View>
          </View>
        ) : null}

        <View className="mx-ecran overflow-hidden rounded-carte bg-fond" style={{ boxShadow: ombres.douce }}>
          <LigneListe
            testID="lien-tendances"
            icone={iconesMetier.calendrier}
            titre={t('calendrier.tendances')}
            sousTitre={t('calendrier.tendancesAide')}
            onPress={() => router.push('/tendances')}
          />
        </View>
      </View>

      <FeuilleJour
        date={detail}
        nature={detail ? natureDe(detail) : 'autre'}
        jour={jour}
        onFermer={() => setDetail(null)}
        onModifier={(d) => setSaisie(d)}
      />
      <FeuilleNoter date={saisie} onFermer={() => setSaisie(null)} />
    </Ecran>
  );
}
