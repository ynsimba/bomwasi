import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { proposerTestApresRetard } from '@/domain/cycle';
import { depuisDateLocale, type DateCivile } from '@/domain/dates';
import type { Flux } from '@/domain/types';
import { FleuveCycle } from '@/features/fleuve/FleuveCycle';
import { FeuilleNoter } from '@/features/journal/FeuilleNoter';
import { planSession } from '@/features/session/rappels-session';
import { estHormonale, methodeCourante, predictionDe } from '@/features/session/selecteurs';
import { useSession } from '@/features/session/session';
import { Bandeau, Bouton, Ecran, iconesMetier, libelleJourSemaine, LigneListe, Texte } from '@/ui';

export default function Aujourdhui() {
  const { t } = useTranslation();
  const session = useSession();
  const { jour, journal } = session;
  const [saisie, setSaisie] = useState<{ date: DateCivile; flux?: Flux } | null>(null);
  const [onde, setOnde] = useState(0);

  const prediction = useMemo(() => predictionDe(session, jour), [session, jour]);
  const hormonale = estHormonale(methodeCourante(session.methodes, jour));
  const noteDuJour = journal.find((j) => j.date === jour);
  const prochain = useMemo(() => planSession(session, jour, new Date())[0] ?? null, [session, jour]);

  const resumeNote = noteDuJour
    ? [
        noteDuJour.flux ? `${t('journal.flux')} : ${t(`journal.fluxValeurs.${noteDuJour.flux}`)}` : null,
        noteDuJour.douleur !== null
          ? `${t('journal.douleur')} : ${t('journal.douleurs', { returnObjects: true })[noteDuJour.douleur] ?? ''}`
          : null,
        ...noteDuJour.symptomes.map((s) => t(`journal.symptomesValeurs.${s}`)),
      ]
        .filter(Boolean)
        .join(' · ') || t('journal.note')
    : undefined;

  const libelleRappel = prochain
    ? t('accueil.rappelLe', {
        date: libelleJourSemaine(t, depuisDateLocale(prochain.quand)),
        heure: `${String(prochain.quand.getHours()).padStart(2, '0')}:${String(prochain.quand.getMinutes()).padStart(2, '0')}`,
      })
    : t('accueil.aucunRappel');

  return (
    <Ecran
      testID="ecran-aujourdhui"
      bords={['top']}
      surtitre={libelleJourSemaine(t, jour)}
      actionEntete={
        <Bouton
          testID="bouton-noter"
          variante="secondaire"
          icone={iconesMetier.ajouter}
          libelle={t('accueil.noter')}
          onPress={() => setSaisie({ date: jour })}
        />
      }
    >
      <View className="gap-6 pt-2">
        <FleuveCycle
          prediction={prediction}
          journal={journal}
          jour={jour}
          hormonale={hormonale}
          onde={onde}
          onChoisirJour={(date) => setSaisie({ date })}
        />

        {prediction && prediction.retard > 0 ? (
          <View className="gap-3 px-ecran">
            <Bandeau ton="info" titre={t('accueil.retardTitre')} message={t('accueil.retardMessage')} />
            {proposerTestApresRetard(prediction) ? <Bandeau ton="info" message={t('accueil.test')} /> : null}
          </View>
        ) : null}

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

        <View>
          <View className="px-ecran pb-2">
            <Texte variante="titre-3">{t('accueil.etatDuJour')}</Texte>
          </View>
          <View className="border-t border-encre-douce/30">
            <LigneListe
              testID="note-du-jour"
              icone={iconesMetier.flux}
              titre={noteDuJour ? t('accueil.noteDuJour') : t('accueil.rienNote')}
              sousTitre={resumeNote}
              onPress={() => setSaisie({ date: jour })}
            />
            <LigneListe icone={iconesMetier.rappel} titre={t('accueil.prochainRappel')} sousTitre={libelleRappel} />
          </View>
        </View>
      </View>

      <FeuilleNoter
        date={saisie?.date ?? null}
        fluxInitial={saisie?.flux}
        onFermer={() => setSaisie(null)}
        onEnregistre={() => setOnde((n) => n + 1)}
      />
    </Ecran>
  );
}
