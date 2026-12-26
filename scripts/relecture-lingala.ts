/**
 * Relecture du lingala par une personne locutrice (SPEC §11, phase 8).
 *   npm run relecture:exporter                    écrit docs/relecture-lingala.csv
 *   npm run relecture:importer -- <fichier.csv>   reporte la colonne « lingala_corrige » dans src/i18n/ln.json
 * L'import refuse tout le fichier si une correction change les variables {{x}} ou si une clé est inconnue.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { appliquerRelecture, relectureVersCsv, type Arbre } from '../src/domain/relecture.ts';

const racine = join(import.meta.dirname, '..');
const cheminFr = join(racine, 'src', 'i18n', 'fr.json');
const cheminLn = join(racine, 'src', 'i18n', 'ln.json');
const cheminCsv = join(racine, 'docs', 'relecture-lingala.csv');

const lire = (chemin: string) => JSON.parse(readFileSync(chemin, 'utf8')) as Arbre;
const fr = lire(cheminFr);
const ln = lire(cheminLn);

const [, , action, fichier] = process.argv;

if (action === '--exporter') {
  // BOM : les tableurs ouvrent alors le fichier en UTF-8 (ɛ, ɔ, accents).
  writeFileSync(cheminCsv, `\uFEFF${relectureVersCsv(fr, ln)}`);
  console.log(`Écrit : ${cheminCsv}`);
} else if (action === '--importer' && fichier) {
  const resultat = appliquerRelecture(fr, ln, readFileSync(fichier, 'utf8'));
  for (const e of resultat.erreurs) {
    console.error(e.raison === 'entete' ? 'En-tête attendu : cle, …, lingala_corrige' : `Variables {{…}} différentes du français : ${e.cle}`);
  }
  for (const cle of resultat.inconnues) console.error(`Clé inconnue : ${cle}`);
  if (resultat.erreurs.length > 0 || resultat.inconnues.length > 0) {
    console.error('Aucune modification enregistrée.');
    process.exit(1);
  }
  // JSON.stringify place les clés numériques (« 28 ») en tête : contenu identique, ordre différent.
  if (resultat.modifiees.length > 0) writeFileSync(cheminLn, `${JSON.stringify(resultat.ln, null, 2)}\n`);
  console.log(`${resultat.modifiees.length} texte(s) mis à jour dans ${cheminLn}`);
} else {
  console.error('Usage : --exporter | --importer <fichier.csv>');
  process.exit(2);
}
