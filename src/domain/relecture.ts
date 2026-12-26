import { champCsv } from './export.ts';

/** Fichier de traduction : objets imbriqués, feuilles texte ou listes de textes. */
export type Arbre = { [cle: string]: Arbre | string | string[] };

export const COLONNES_RELECTURE = ['cle', 'francais', 'lingala_brouillon', 'lingala_corrige', 'remarque'] as const;

/** Feuilles d'un arbre, clé pointée ; un élément de liste devient « cle#index ». */
export function aplatir(arbre: Arbre, prefixe = ''): Map<string, string> {
  const resultat = new Map<string, string>();
  for (const [cle, valeur] of Object.entries(arbre)) {
    const chemin = prefixe ? `${prefixe}.${cle}` : cle;
    if (typeof valeur === 'string') resultat.set(chemin, valeur);
    else if (Array.isArray(valeur)) valeur.forEach((v, i) => resultat.set(`${chemin}#${i}`, v));
    else for (const [c, v] of aplatir(valeur, chemin)) resultat.set(c, v);
  }
  return resultat;
}

/** Noms des variables {{x}} d'un texte, triés (doublons conservés). */
export function variables(texte: string): string[] {
  return [...texte.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1] ?? '').sort();
}

/** Fichier de relecture : une ligne par texte, colonne « lingala_corrige » vide à remplir. */
export function relectureVersCsv(fr: Arbre, ln: Arbre): string {
  const brouillon = aplatir(ln);
  const lignes = [COLONNES_RELECTURE.join(',')];
  for (const [cle, francais] of aplatir(fr)) {
    lignes.push([cle, francais, brouillon.get(cle) ?? '', '', ''].map(champCsv).join(','));
  }
  return `${lignes.join('\r\n')}\r\n`;
}

/** Lecture CSV (RFC 4180) : BOM, fins de ligne CRLF ou LF, champs entre guillemets sur plusieurs lignes. */
export function lireCsv(texte: string): string[][] {
  const source = texte.charCodeAt(0) === 0xfeff ? texte.slice(1) : texte;
  const lignes: string[][] = [];
  let ligne: string[] = [];
  let champ = '';
  let entreGuillemets = false;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (entreGuillemets) {
      if (c === '"' && source[i + 1] === '"') {
        champ += '"';
        i++;
      } else if (c === '"') entreGuillemets = false;
      else champ += c;
    } else if (c === '"') entreGuillemets = true;
    else if (c === ',') {
      ligne.push(champ);
      champ = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && source[i + 1] === '\n') i++;
      ligne.push(champ);
      lignes.push(ligne);
      ligne = [];
      champ = '';
    } else champ += c;
  }
  if (champ !== '' || ligne.length > 0) {
    ligne.push(champ);
    lignes.push(ligne);
  }
  return lignes;
}

/** Retire l'apostrophe ajoutée par champCsv devant =, +, - ou @. */
function sansNeutralisation(texte: string): string {
  return /^'[=+\-@]/.test(texte) ? texte.slice(1) : texte;
}

export type ErreurRelecture = { cle: string; raison: 'variables' | 'entete' };

export type ResultatRelecture = {
  ln: Arbre;
  modifiees: string[];
  inconnues: string[];
  erreurs: ErreurRelecture[];
};

function remplacer(arbre: Arbre, [tete = '', ...reste]: string[], index: number | null, valeur: string): Arbre {
  const actuel = arbre[tete];
  if (reste.length > 0) return { ...arbre, [tete]: remplacer(actuel as Arbre, reste, index, valeur) };
  if (index === null) return { ...arbre, [tete]: valeur };
  const liste = [...(actuel as string[])];
  liste[index] = valeur;
  return { ...arbre, [tete]: liste };
}

/**
 * Applique les corrections d'un fichier de relecture au lingala.
 * Une correction vide est ignorée ; une correction dont les variables {{x}} diffèrent du français est refusée.
 * Ne modifie pas les arbres reçus.
 */
export function appliquerRelecture(fr: Arbre, ln: Arbre, csv: string): ResultatRelecture {
  const [entete = [], ...lignes] = lireCsv(csv);
  const colonne = (nom: (typeof COLONNES_RELECTURE)[number]) => entete.indexOf(nom);
  const iCle = colonne('cle');
  const iCorrige = colonne('lingala_corrige');
  if (iCle < 0 || iCorrige < 0) return { ln, modifiees: [], inconnues: [], erreurs: [{ cle: '', raison: 'entete' }] };

  const francais = aplatir(fr);
  const actuel = aplatir(ln);
  const resultat: ResultatRelecture = { ln, modifiees: [], inconnues: [], erreurs: [] };
  for (const ligne of lignes) {
    const cle = ligne[iCle] ?? '';
    const corrige = sansNeutralisation((ligne[iCorrige] ?? '').trim());
    if (corrige === '') continue;
    const reference = francais.get(cle);
    if (reference === undefined) {
      resultat.inconnues.push(cle);
      continue;
    }
    if (variables(corrige).join(',') !== variables(reference).join(',')) {
      resultat.erreurs.push({ cle, raison: 'variables' });
      continue;
    }
    if (actuel.get(cle) === corrige) continue;
    const [chemin = '', index] = cle.split('#');
    resultat.ln = remplacer(resultat.ln, chemin.split('.'), index === undefined ? null : Number(index), corrige);
    resultat.modifiees.push(cle);
  }
  return resultat;
}
