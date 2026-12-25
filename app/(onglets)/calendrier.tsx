import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { natureJour, type NatureJour } from '@/domain/cycle';
import { comparerMois, decalerMois, moisDe, type DateCivile, type MoisCivil } from '@/domain/dates';
import type { Flux } from '@/domain/types';
import { CalendrierMois, Pastille } from '@/features/journal/CalendrierMois';
import { FeuilleJour } from '@/features/journal/FeuilleJour';
import { FeuilleNoter } from '@/features/journal/FeuilleNoter';
import { predictionDe } from '@/features/session/selecteurs';
import { useSession } from '@/features/session/session';
import { Bouton, Ecran, iconesMetier, LigneListe, Texte } from '@/ui';

function Legende() {
  const { t } = useTranslation();
  const lignes: { nature: NatureJour; cle: 'regles' | 'regles_estimees' | 'fertile_estimee' }[] = [
    { nature: 'regles', cle: 'regles' },
    { nature: 'regles_estimees', cle: 'regles_estimees' },
    { nature: 'fertile_estimee', cle: 'fertile_estimee' },
  ];
  return (
    <View className="gap-3 px-ecran" testID="legende">
      <Texte variante="titre-3">{t('calendrier.legende')}</Texte>
      {lignes.map((l) => (
        <View key={l.cle} className="flex-row items-center gap-3">
          <Pastille nature={l.nature} />
          <View className="flex-1">
            <Texte variante="corps">{t(`calendrier.legendes.${l.cle}`)}</Texte>
          </View>
        </View>
      ))}
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center">
          <View className="h-1.5 w-1.5 rounded-full bg-terre" />
        </View>
        <View className="flex-1">
          <Texte variante="corps">{t('calendrier.legendes.spotting')}</Texte>
        </View>
      </View>
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center">
          <View className="h-0.5 w-4 rounded-full bg-indigo" />
        </View>
        <View className="flex-1">
          <Texte variante="corps">{t('calendrier.legendes.note')}</Texte>
        </View>
      </View>
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 rounded-full border-2 border-indigo" />
        <View className="flex-1">
          <Texte variante="corps">{t('calendrier.legendes.aujourdhui')}</Texte>
        </View>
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

  const prediction = useMemo(() => predictionDe(session, jour), [session, jour]);
  const flux = useMemo(() => new Map<DateCivile, Flux | null>(journal.map((j) => [j.date, j.flux])), [journal]);
  const avecNote = useMemo(() => new Set(journal.map((j) => j.date)), [journal]);
  const natureDe = (d: DateCivile) => natureJour(d, flux, prediction);

  const courant = moisDe(jour);
  const premier = journal[0] ? moisDe(journal[0].date) : courant;
  const ilYaUnAn = decalerMois(courant, -12);
  const min = comparerMois(premier, ilYaUnAn) < 0 ? premier : ilYaUnAn;

  return (
    <Ecran
      testID="ecran-calendrier"
      bords={['top']}
      titre={t('onglets.calendrier')}
      actionEntete={
        <Bouton
          testID="bouton-noter-calendrier"
          variante="secondaire"
          icone={iconesMetier.ajouter}
          libelle={t('accueil.noter')}
          onPress={() => setSaisie(jour)}
        />
      }
    >
      <View className="gap-6 pt-2">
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
        <View className="border-t border-encre-douce/30">
          <LigneListe
            testID="lien-tendances"
            icone={iconesMetier.calendrier}
            titre={t('calendrier.tendances')}
            sousTitre={t('calendrier.tendancesAide')}
            onPress={() => router.push('/tendances')}
          />
        </View>
        <Legende />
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
