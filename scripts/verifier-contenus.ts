/**
 * Vérifie content/medical/*.json (SPEC §8).
 *   npm run verifier-contenus                   structure seulement
 *   npm run verifier-contenus -- --production   échoue aussi si un contenu est en brouillon
 * Appelé par app.config.js pour tout build de production.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { verifierAnnuaire, verifierContenus, type FichierBrut } from '../src/domain/contenus.ts';

const racine = join(import.meta.dirname, '..', 'content');
const dossier = join(racine, 'medical');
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

const medical = verifierContenus(fichiers);
let annuaireBrut: unknown = null;
try {
  annuaireBrut = JSON.parse(readFileSync(join(racine, 'annuaire', 'structures.json'), 'utf8')) as unknown;
} catch {
  annuaireBrut = null;
}
const annuaire = verifierAnnuaire('annuaire/structures.json', annuaireBrut);
const contenus = medical.contenus;
const erreurs = [...medical.erreurs, ...annuaire.erreurs];
const brouillons = [...medical.brouillons, ...annuaire.brouillons];

for (const e of erreurs) console.error(`Erreur : ${e}`);
if (production && brouillons.length > 0) {
  console.error(`Build de production refusé : ${brouillons.length} contenu(s) médical(aux) non validé(s) :`);
  for (const b of brouillons) console.error(`  - ${b}`);
}
console.log(
  `${contenus.length} contenus, ${annuaire.structures.length} structure(s) dans l'annuaire, ${brouillons.length} en brouillon, ${erreurs.length} erreur(s).`,
);

process.exitCode = erreurs.length > 0 || (production && brouillons.length > 0) ? 1 : 0;
