import { useState } from 'react';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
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
import { Bandeau, Bouton, CarteListe, Champ, Feuille, iconesMetier, libelleJourSemaine, LigneListe, ListeDeroulante } from '@/ui';

export const NOTE_MAX = 500;
const douleurs: readonly Douleur[] = [0, 1, 2, 3, 4];
/** Valeur de l'option « Aucun » du flux (enregistrée comme `null`). */
const AUCUN = 'aucun';

export interface PropsFeuilleNoter {
  date: DateCivile | null;
  onFermer: () => void;
  onEnregistre?: () => void;
  /** Flux présélectionné (ex. « Mes règles ont commencé »). */
  fluxInitial?: Flux;
}

function retourHaptique() {
  try {
    void Promise.resolve(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)).catch(() => undefined);
  } catch {
    // Retour haptique indisponible : sans conséquence.
  }
}

function Formulaire({ date, onFermer, onEnregistre, fluxInitial }: PropsFeuilleNoter & { date: DateCivile }) {
  const router = useRouter();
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
      <ListeDeroulante
        testID="liste-flux"
        libelle={t('journal.flux')}
        options={[
          { valeur: AUCUN, libelle: t('journal.aucunFlux'), testID: 'flux-aucun' },
          ...choixFlux.map((f) => ({ valeur: f, libelle: t(`journal.fluxValeurs.${f}`), testID: `flux-${f}` })),
        ]}
        selection={[flux ?? AUCUN]}
        onChoisir={(v) => setFlux(v === AUCUN ? null : (v as Flux))}
      />
      <ListeDeroulante
        testID="liste-douleur"
        libelle={t('journal.douleur')}
        options={douleurs.map((d) => ({
          valeur: String(d),
          libelle: t('journal.douleurs', { returnObjects: true })[d] ?? String(d),
          testID: `douleur-${d}`,
        }))}
        selection={douleur === null ? [] : [String(douleur)]}
        onChoisir={(v) => {
          const d = Number(v) as Douleur;
          setDouleur(douleur === d ? null : d);
        }}
      />
      <ListeDeroulante
        testID="liste-humeur"
        libelle={t('journal.humeur')}
        options={humeursPossibles.map((h) => ({ valeur: h, libelle: t(`journal.humeurs.${h}`), testID: `humeur-${h}` }))}
        selection={humeur ? [humeur] : []}
        onChoisir={(v) => setHumeur(humeur === v ? null : (v as Humeur))}
      />
      <ListeDeroulante
        testID="liste-symptomes"
        multiple
        libelle={t('journal.symptomes')}
        options={symptomesPossibles.map((sy) => ({ valeur: sy, libelle: t(`journal.symptomesValeurs.${sy}`), testID: `symptome-${sy}` }))}
        selection={[...symptomes]}
        onChoisir={(v) => basculer(v as Symptome)}
      />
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
      {/* Rapport : parcours à part (D64), la feuille se ferme d'abord. */}
      <CarteListe marge={false}>
        <LigneListe
          testID="noter-rapport"
          icone={iconesMetier.soin}
          titre={t('journal.noterRapport')}
          sousTitre={t('journal.noterRapportAide')}
          onPress={() => {
            onFermer();
            router.push('/rapport');
          }}
        />
      </CarteListe>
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
