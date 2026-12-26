import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ajouterJours } from '@/domain/dates';
import {
  DUREE_CYCLE_INITIALE,
  DUREE_REGLES_INITIALE,
  formaterSaisieDate,
  LONGUEUR_PSEUDO,
  lireDateRegles,
  NB_ETAPES_DEMARRAGE,
  nettoyerPseudo,
  useBrouillonDemarrage,
} from '@/features/session/demarrage';
import { useSession } from '@/features/session/session';
import { Bandeau, Bouton, Champ, Compteur, Ecran, Puce, Texte } from '@/ui';

/** Écarts proposés en raccourci pour le premier jour des dernières règles. */
const RACCOURCIS = [0, 7, 14] as const;

/** Libellé au-dessus d'un compteur, puis le compteur dans un cadre. */
function Bloc({ libelle, children }: { libelle: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <Texte variante="etiquette" ton="encre-douce">
        {libelle}
      </Texte>
      <View className="rounded-3xl border border-encre/10 bg-fond px-2 py-2">{children}</View>
    </View>
  );
}

/**
 * « Mon cycle », juste après la création du compte (D75) : prénom facultatif,
 * durées habituelles et premier jour des dernières règles, en un seul écran.
 */
export default function MonCycle() {
  const { t } = useTranslation();
  const router = useRouter();
  const jour = useSession((s) => s.jour);
  const pseudoEnregistre = useSession((s) => s.reglages.pseudo);
  const brouillon = useBrouillonDemarrage();
  const [pseudo, setPseudo] = useState(pseudoEnregistre);
  const [dureeCycle, setDureeCycle] = useState(brouillon.dureeCycle ?? DUREE_CYCLE_INITIALE);
  const [dureeRegles, setDureeRegles] = useState(brouillon.dureeRegles ?? DUREE_REGLES_INITIALE);
  const [saisieDate, setSaisieDate] = useState(brouillon.derniereRegles ?? '');
  const [tente, setTente] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState(false);
  const jours = (n: number) => t('commun.jours', { count: n });

  const lecture = lireDateRegles(saisieDate, jour);
  const erreurDate =
    !tente || lecture.etat === 'vide' || lecture.etat === 'valide'
      ? null
      : lecture.etat === 'format'
        ? t('demarrage.cycle.erreurFormat', { exemple: ajouterJours(jour, -14) })
        : lecture.etat === 'future'
          ? t('demarrage.cycle.erreurFuture')
          : t('demarrage.cycle.erreurAncienne');

  const enregistrer = async () => {
    setTente(true);
    if (lecture.etat !== 'vide' && lecture.etat !== 'valide') return;
    setOccupe(true);
    setErreur(false);
    try {
      const propre = nettoyerPseudo(pseudo) ?? '';
      if (propre !== pseudoEnregistre) await useSession.getState().modifierReglages({ pseudo: propre });
      brouillon.modifier({
        dureeCycle,
        dureeRegles,
        derniereRegles: lecture.etat === 'valide' ? lecture.date : null,
      });
      setOccupe(false);
      router.push('/naissance');
    } catch {
      setErreur(true);
      setOccupe(false);
    }
  };

  return (
    <Ecran testID="ecran-mon-cycle" surtitre={t('commun.etape', { n: 1, total: NB_ETAPES_DEMARRAGE })}>
      <View className="mx-ecran gap-6 rounded-carte border border-encre/10 bg-surface p-6">
        <Texte variante="titre-1" accessibilityRole="header">
          {t('demarrage.cycle.titre')}
        </Texte>

        <Champ
          testID="cycle-pseudo"
          libelle={t('demarrage.cycle.prenom')}
          aide={t('demarrage.cycle.prenomAide')}
          value={pseudo}
          onChangeText={setPseudo}
          maxLength={LONGUEUR_PSEUDO}
          autoCapitalize="words"
          autoCorrect={false}
          autoComplete="off"
          textContentType="nickname"
          returnKeyType="next"
        />

        <Bloc libelle={t('demarrage.cycle.dureeCycle')}>
          <Compteur
            testID="duree-cycle"
            libelle={t('demarrage.cycle.dureeCycle')}
            afficherLibelle={false}
            etendu
            valeur={dureeCycle}
            min={15}
            max={90}
            format={jours}
            onChange={setDureeCycle}
          />
        </Bloc>

        <Bloc libelle={t('demarrage.cycle.dureeRegles')}>
          <Compteur
            testID="duree-regles"
            libelle={t('demarrage.cycle.dureeRegles')}
            afficherLibelle={false}
            etendu
            valeur={dureeRegles}
            min={1}
            max={15}
            format={jours}
            onChange={setDureeRegles}
          />
        </Bloc>

        <View className="gap-3">
          <Champ
            testID="champ-date-regles"
            libelle={t('demarrage.cycle.date')}
            value={saisieDate}
            onChangeText={(v) => setSaisieDate(formaterSaisieDate(v))}
            placeholder={ajouterJours(jour, -14)}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={10}
            erreur={erreurDate}
            onSubmitEditing={() => void enregistrer()}
            returnKeyType="done"
          />
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={t('demarrage.cycle.raccourcis')}
            className="flex-row flex-wrap gap-3"
          >
            {RACCOURCIS.map((n) => {
              const date = ajouterJours(jour, -n);
              return (
                <Puce
                  key={n}
                  testID={`date-rapide-${n}`}
                  mode="radio"
                  libelle={n === 0 ? t('demarrage.cycle.aujourdhui') : t('demarrage.cycle.ilYA', { n })}
                  selectionnee={saisieDate === date}
                  onPress={() => setSaisieDate(date)}
                />
              );
            })}
          </View>
        </View>

        {erreur ? <Bandeau ton="attention" message={t('commun.erreur')} /> : null}

        <Bouton testID="cycle-enregistrer" libelle={t('demarrage.cycle.enregistrer')} chargement={occupe} onPress={() => void enregistrer()} />
      </View>
    </Ecran>
  );
}
