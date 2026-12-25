import { effacerSecrets, type Base } from './base';
import { coffre } from './coffre.web';
import { DepotMemoire } from './depot-memoire';

/**
 * Aperçu web : dépôt en mémoire, rien n'est écrit dans le navigateur
 * (ni localStorage ni IndexedDB). Voir DECISIONS D18.
 */
let depot = new DepotMemoire();

export async function effacerBase(): Promise<void> {
  depot = new DepotMemoire();
  await effacerSecrets(coffre);
}

export async function ouvrirBase(): Promise<Base> {
  return { depot, coffre, persistante: false, effacerTout: effacerBase };
}
