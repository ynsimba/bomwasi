/**
 * Vérifie content/medical/*.json (SPEC §8).
 *   npm run verifier-contenus                   structure seulement
 *   npm run verifier-contenus -- --production   échoue aussi si un contenu est en brouillon
 * Appelé par app.config.js pour tout build de production.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { verifierContenus, type FichierBrut } from '../src/domain/contenus.ts';

const dossier = join(import.meta.dirname, '..', 'content', 'medical');
const production = process.argv.includes('--production');

const fichiers: FichierBrut[] = readdirSync(dossier)
  .filter((nom) => nom.endsWith('.json'))
  .sort()
  .map((nom) => {
    try {
      return { nom, donnees: JSON.parse(readFileSync(join(dossier, nom), 'utf8')) as unknown };
    } catch {
      return { nom, donnees: null };
    }
  });

const { contenus, erreurs, brouillons } = verifierContenus(fichiers);

for (const e of erreurs) console.error(`Erreur : ${e}`);
if (production && brouillons.length > 0) {
  console.error(`Build de production refusé : ${brouillons.length} contenu(s) médical(aux) non validé(s) :`);
  for (const b of brouillons) console.error(`  - ${b}`);
}
console.log(`${contenus.length} contenus, ${brouillons.length} en brouillon, ${erreurs.length} erreur(s).`);

process.exitCode = erreurs.length > 0 || (production && brouillons.length > 0) ? 1 : 0;
