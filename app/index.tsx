import { Redirect } from 'expo-router';

/** Phase 1 : l'entrée mène à la démonstration des composants. Le démarrage arrive en phase 3. */
export default function Entree() {
  return <Redirect href="/demo" />;
}
