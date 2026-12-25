import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { NatureJour } from '@/domain/cycle';
import type { DateCivile } from '@/domain/dates';
import { useSession } from '@/features/session/session';
import { Bandeau, Bouton, Feuille, libelleJourSemaine, LigneListe, Texte } from '@/ui';

export interface PropsFeuilleJour {
  date: DateCivile | null;
  nature: NatureJour;
  jour: DateCivile;
  onFermer: () => void;
  onModifier: (date: DateCivile) => void;
}

/** Détail d'un jour : lecture, modification, suppression. */
export function FeuilleJour({ date, nature, jour, onFermer, onModifier }: PropsFeuilleJour) {
  const { t } = useTranslation();
  const note = useSession((s) => (date ? s.journal.find((j) => j.date === date) : undefined));
  const ecrire = useSession((s) => s.ecrire);
  const [confirmer, setConfirmer] = useState(false);
  const [erreur, setErreur] = useState(false);

  const fermer = () => {
    setConfirmer(false);
    setErreur(false);
    onFermer();
  };

  const futur = date !== null && date > jour;
  const estimee = nature === 'regles_estimees' || nature === 'fertile_estimee';

  return (
    <Feuille testID="feuille-jour" visible={date !== null} titre={date ? libelleJourSemaine(t, date) : ''} onFermer={fermer}>
      {date ? (
        <View className="gap-4">
          {nature !== 'autre' ? (
            <View className="gap-1">
              <Texte variante="corps-fort">{t(`jour.natures.${nature}`)}</Texte>
              {estimee ? (
                <Texte variante="petit" ton="encre-douce">
                  {t('jour.estime')}
                </Texte>
              ) : null}
            </View>
          ) : null}

          {note ? (
            <View className="-mx-5 border-t border-encre-douce/30">
              {note.flux ? <LigneListe titre={t('journal.flux')} valeur={t(`journal.fluxValeurs.${note.flux}`)} /> : null}
              {note.douleur !== null ? (
                <LigneListe
                  titre={t('journal.douleur')}
                  valeur={t('journal.douleurs', { returnObjects: true })[note.douleur] ?? String(note.douleur)}
                />
              ) : null}
              {note.humeur ? <LigneListe titre={t('journal.humeur')} valeur={t(`journal.humeurs.${note.humeur}`)} /> : null}
              {note.symptomes.length > 0 ? (
                <LigneListe
                  titre={t('journal.symptomes')}
                  sousTitre={note.symptomes.map((s) => t(`journal.symptomesValeurs.${s}`)).join(', ')}
                />
              ) : null}
              {note.note ? <LigneListe titre={t('journal.note')} sousTitre={note.note} /> : null}
            </View>
          ) : (
            <Texte variante="corps" ton="encre-douce">
              {futur ? t('jour.futur') : t('jour.aucuneNote')}
            </Texte>
          )}

          {erreur ? <Bandeau ton="attention" message={t('commun.erreur')} /> : null}

          {futur ? null : (
            <Bouton
              testID="jour-modifier"
              libelle={note ? t('jour.modifier') : t('jour.noter')}
              onPress={() => {
                fermer();
                onModifier(date);
              }}
            />
          )}
          {note && !confirmer ? (
            <Bouton testID="jour-supprimer" variante="discret" libelle={t('jour.supprimer')} onPress={() => setConfirmer(true)} />
          ) : null}
          {note && confirmer ? (
            <Bouton
              testID="jour-confirmer-suppression"
              variante="secondaire"
              libelle={t('jour.confirmerSuppression')}
              onPress={async () => {
                try {
                  await ecrire((d) => d.supprimerJour(date));
                  fermer();
                } catch {
                  setErreur(true);
                }
              }}
            />
          ) : null}
        </View>
      ) : null}
    </Feuille>
  );
}
