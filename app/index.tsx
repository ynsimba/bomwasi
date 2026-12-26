import { Redirect } from 'expo-router';

import { useSession } from '@/features/session/session';

/**
 * Aiguillage : l'accueil quand le démarrage est terminé ; sinon les questions
 * si le compte local existe déjà, la présentation sinon (D74).
 */
export default function Entree() {
  const phase = useSession((s) => s.phase);
  const pinActif = useSession((s) => s.pinActif);
  if (phase === 'pret') return <Redirect href="/aujourdhui" />;
  return <Redirect href={pinActif ? '/naissance' : '/presentation'} />;
}
