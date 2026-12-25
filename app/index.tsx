import { Redirect } from 'expo-router';

import { useSession } from '@/features/session/session';

/** Aiguillage : démarrage tant qu'il n'est pas terminé, sinon l'accueil. */
export default function Entree() {
  const phase = useSession((s) => s.phase);
  return <Redirect href={phase === 'pret' ? '/aujourdhui' : '/bienvenue'} />;
}
