import { useState } from 'react';
import { View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';

import type { DateCivile } from '@/domain/dates';
import {
  fluxPossibles,
  humeursPossibles,
  symptomesPossibles,
  type Douleur,
  type Flux,
  type Humeur,
  type JourJournal,
  type Symptome,
} from '@/domain/types';
import { useSession } from '@/features/session/session';
import { Bandeau, Bouton, Champ, Feuille, libelleJourSemaine, Puce, Texte } from '@/ui';

export const NOTE_MAX = 500;
const douleurs: readonly Douleur[] = [0, 1, 2, 3, 4];

export interface PropsFeuilleNoter {
  date: DateCivile | null;
  onFermer: () => void;
  onEnregistre?: () => void;
  /** Flux présélectionné (ex. « Mes règles ont commencé »). */
  fluxInitial?: Flux;
}

function Groupe({ titre, children, radio = true }: { titre: string; children: React.ReactNode; radio?: boolean }) {
  return (
    <View className="gap-2">
      <Texte variante="etiquette">{titre}</Texte>
      <View accessibilityRole={radio ? 'radiogroup' : undefined} accessibilityLabel={titre} className="flex-row flex-wrap gap-2">
        {children}
      </View>
    </View>
  );
}

function retourHaptique() {
  try {
    void Promise.resolve(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)).catch(() => undefined);
  } catch {
    // Retour haptique indisponible : sans conséquence.
  }
}

function Formulaire({ date, onFermer, onEnregistre, fluxInitial }: PropsFeuilleNoter & { date: DateCivile }) {
  const { t } = useTranslation();
  const existant = useSession((s) => s.journal.find((j) => j.date === date));
  const ecrire = useSession((s) => s.ecrire);
  const [flux, setFlux] = useState<Flux | null>(existant?.flux ?? fluxInitial ?? null);
  const [douleur, setDouleur] = useState<Douleur | null>(existant?.douleur ?? null);
  const [humeur, setHumeur] = useState<Humeur | null>(existant?.humeur ?? null);
  const [symptomes, setSymptomes] = useState<ReadonlySet<Symptome>>(new Set(existant?.symptomes ?? []));
  const [note, setNote] = useState(existant?.note ?? '');
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState(false);
  const noteTropLongue = note.length > NOTE_MAX;

  const basculer = (s: Symptome) =>
    setSymptomes((actuel) => {
      const suite = new Set(actuel);
      if (suite.has(s)) suite.delete(s);
      else suite.add(s);
      return suite;
    });

  const enregistrer = async () => {
    if (noteTropLongue) return;
    setOccupe(true);
    setErreur(false);
    const jour: JourJournal = { date, flux, douleur, humeur, symptomes: [...symptomes], note: note.trim() || null };
    try {
      await ecrire((d) => d.enregistrerJour(jour));
      retourHaptique();
      onEnregistre?.();
      onFermer();
    } catch {
      setErreur(true);
    } finally {
      setOccupe(false);
    }
  };

  const supprimer = async () => {
    setOccupe(true);
    try {
      await ecrire((d) => d.supprimerJour(date));
      onFermer();
    } catch {
      setErreur(true);
    } finally {
      setOccupe(false);
    }
  };

  // « Non précisé » n'est proposé que s'il est déjà enregistré (saisie du démarrage).
  const choixFlux = fluxPossibles.filter((f) => f !== 'indetermine' || flux === 'indetermine');

  return (
    <>
      <Groupe titre={t('journal.flux')}>
        <Puce mode="radio" libelle={t('journal.aucunFlux')} selectionnee={flux === null} onPress={() => setFlux(null)} />
        {choixFlux.map((f) => (
          <Puce
            key={f}
            testID={`flux-${f}`}
            mode="radio"
            libelle={t(`journal.fluxValeurs.${f}`)}
            selectionnee={flux === f}
            onPress={() => setFlux(f)}
          />
        ))}
      </Groupe>
      <Groupe titre={t('journal.douleur')}>
        {douleurs.map((d) => (
          <Puce
            key={d}
            testID={`douleur-${d}`}
            mode="radio"
            libelle={t('journal.douleurs', { returnObjects: true })[d] ?? String(d)}
            selectionnee={douleur === d}
            onPress={() => setDouleur(douleur === d ? null : d)}
          />
        ))}
      </Groupe>
      <Groupe titre={t('journal.humeur')}>
        {humeursPossibles.map((h) => (
          <Puce
            key={h}
            mode="radio"
            libelle={t(`journal.humeurs.${h}`)}
            selectionnee={humeur === h}
            onPress={() => setHumeur(humeur === h ? null : h)}
          />
        ))}
      </Groupe>
      <Groupe titre={t('journal.symptomes')} radio={false}>
        {symptomesPossibles.map((s) => (
          <Puce
            key={s}
            testID={`symptome-${s}`}
            libelle={t(`journal.symptomesValeurs.${s}`)}
            selectionnee={symptomes.has(s)}
            onPress={() => basculer(s)}
          />
        ))}
      </Groupe>
      <Champ
        libelle={t('journal.note')}
        aide={t('journal.noteAide')}
        value={note}
        onChangeText={setNote}
        multiline
        erreur={noteTropLongue ? t('journal.noteTropLongue') : null}
      />
      {erreur ? <Bandeau ton="attention" message={t('commun.erreur')} /> : null}
      <Bouton testID="noter-enregistrer" libelle={t('commun.enregistrer')} chargement={occupe} desactive={noteTropLongue} onPress={enregistrer} />
      {existant ? (
        <Bouton testID="noter-supprimer" variante="discret" libelle={t('journal.supprimerJour')} onPress={supprimer} />
      ) : null}
    </>
  );
}

/** Saisie d'un jour : flux, douleurs, humeur, symptômes, note. Valeurs modifiables ensuite. */
export function FeuilleNoter(props: PropsFeuilleNoter) {
  const { t } = useTranslation();
  const { date, onFermer } = props;
  return (
    <Feuille
      testID="feuille-noter"
      visible={date !== null}
      titre={date ? t('journal.titre', { date: libelleJourSemaine(t, date) }) : ''}
      onFermer={onFermer}
    >
      {date ? <Formulaire key={date} {...props} date={date} /> : null}
    </Feuille>
  );
}
