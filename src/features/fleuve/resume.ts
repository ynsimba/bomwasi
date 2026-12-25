import type { TFunction } from 'i18next';

import type { Prediction } from '@/domain/cycle';
import { libelleJourMois } from '@/ui/formatDate';

export interface ResumeFleuve {
  titre: string;
  detail: string;
  /** Un retard s'affiche en indigo, jamais en rouge (SPEC §4). */
  tonDetail: 'encre' | 'indigo';
  fiabilite: string | null;
}

export function resumeFleuve(t: TFunction, prediction: Prediction | null, hormonale: boolean): ResumeFleuve {
  if (!prediction) {
    return { titre: t('fleuve.vide'), detail: t('fleuve.videDetail'), tonDetail: 'encre', fiabilite: null };
  }
  const titre = t('fleuve.titreJour', { n: prediction.jourCycle });
  const fiabilite =
    prediction.confiance === 'faible'
      ? t('fleuve.fiabiliteFaible')
      : prediction.confiance === 'moyenne'
        ? t('fleuve.fiabiliteMoyenne', { n: prediction.nbCyclesUtilises })
        : t('fleuve.fiabiliteBonne', { n: prediction.nbCyclesUtilises });
  const complement = hormonale ? ` ${t('fleuve.hormonale')}` : '';

  if (prediction.reglesEnCours) {
    return { titre, detail: t('fleuve.enCours'), tonDetail: 'encre', fiabilite: fiabilite + complement };
  }
  if (prediction.retard > 0) {
    return {
      titre,
      detail: t('fleuve.retard', { count: prediction.retard }),
      tonDetail: 'indigo',
      fiabilite: fiabilite + complement,
    };
  }
  return {
    titre,
    detail: t('fleuve.attendues', {
      debut: libelleJourMois(t, prediction.prochainesRegles.debut),
      fin: libelleJourMois(t, prediction.prochainesRegles.fin),
    }),
    tonDetail: 'encre',
    fiabilite: fiabilite + complement,
  };
}
