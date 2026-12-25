import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useTranslation } from 'react-i18next';

import { planSession } from '@/features/session/rappels-session';
import { useSession } from '@/features/session/session';

import { configurerNotifications, synchroniserNotifications } from './notifications';
import { texteNotification } from './textes-notifications';

/**
 * Reprogramme les notifications à l'ouverture, au retour au premier plan
 * (changement d'heure ou de fuseau compris) et à chaque changement de données.
 */
export function useSynchroRappels(): void {
  const { t } = useTranslation();
  const phase = useSession((s) => s.phase);
  const reglages = useSession((s) => s.reglages);
  const methodes = useSession((s) => s.methodes);
  const plaquettes = useSession((s) => s.plaquettes);
  const prises = useSession((s) => s.prises);
  const ponctuels = useSession((s) => s.ponctuels);
  const jour = useSession((s) => s.jour);

  useEffect(() => {
    if (phase !== 'pret') return;
    let annule = false;
    const synchroniser = async () => {
      try {
        await configurerNotifications(t('notifications.canal'));
        if (annule) return;
        const s = useSession.getState();
        const plan = planSession(s, s.jour, new Date());
        await synchroniserNotifications(plan, (r) => texteNotification(t, r, s.reglages.masquerNom));
      } catch {
        // Échec silencieux : aucune donnée de santé dans les journaux (SPEC §9).
      }
    };
    void synchroniser();
    const abonnement = AppState.addEventListener('change', (etat) => {
      if (etat === 'active') void synchroniser();
    });
    return () => {
      annule = true;
      abonnement.remove();
    };
  }, [t, phase, reglages, methodes, plaquettes, prises, ponctuels, jour]);
}
