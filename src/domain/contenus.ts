import { z } from 'zod';

import type { ParametresOubli } from './pilule';

/**
 * Contenus médicaux (SPEC §8). Ce module n'importe que zod et des types :
 * scripts/verifier-contenus.ts l'exécute directement avec Node.
 */

/** Le français fait foi ; un texte absent dans une autre langue s'affiche en français, avec une mention. */
export const languesContenu = ['fr', 'ln', 'en'] as const;
export type LangueContenu = (typeof languesContenu)[number];

export const statutsContenu = ['brouillon', 'valide'] as const;
export type StatutContenu = (typeof statutsContenu)[number];

const champsCommuns = {
  id: z.string().regex(/^[a-z][a-zA-Z0-9.]*$/),
  langue: z.enum(languesContenu),
  source: z.string().min(1),
  url_source: z.url({ protocol: /^https$/ }),
  version: z.int().positive(),
  statut: z.enum(statutsContenu),
  valide_par: z.string(),
  valide_le: z.string(),
};

function validationCoherente(c: { statut: StatutContenu; valide_par: string; valide_le: string }): boolean {
  if (c.statut === 'brouillon') return c.valide_par === '' && c.valide_le === '';
  return c.valide_par.trim() !== '' && /^\d{4}-\d{2}-\d{2}$/.test(c.valide_le);
}

const messageValidation = 'valide_par et valide_le : vides pour un brouillon, renseignés pour un contenu valide';

export const schemaContenuTexte = z
  .strictObject({ ...champsCommuns, texte: z.string().min(1) })
  .refine(validationCoherente, messageValidation);

export const schemaContenuValeurs = z
  .strictObject({ ...champsCommuns, valeurs: z.record(z.string(), z.number().positive()) })
  .refine(validationCoherente, messageValidation);

export const schemaFichierContenus = z.array(z.union([schemaContenuTexte, schemaContenuValeurs])).min(1);

export type ContenuTexte = z.infer<typeof schemaContenuTexte>;
export type ContenuValeurs = z.infer<typeof schemaContenuValeurs>;
export type Contenu = ContenuTexte | ContenuValeurs;

export function estTexte(c: Contenu): c is ContenuTexte {
  return 'texte' in c;
}

export interface FichierBrut {
  nom: string;
  donnees: unknown;
}

export interface ResultatVerification {
  contenus: Contenu[];
  /** Erreurs de structure : bloquantes partout. */
  erreurs: string[];
  /** Contenus en brouillon : bloquants pour la production. */
  brouillons: string[];
}

/** Valide tous les fichiers et contrôle l'unicité des couples (id, langue). */
export function verifierContenus(fichiers: readonly FichierBrut[]): ResultatVerification {
  const contenus: Contenu[] = [];
  const erreurs: string[] = [];
  const vus = new Set<string>();
  for (const f of fichiers) {
    const r = schemaFichierContenus.safeParse(f.donnees);
    if (!r.success) {
      for (const issue of r.error.issues) erreurs.push(`${f.nom} : ${issue.path.join('.') || '(racine)'} : ${issue.message}`);
      continue;
    }
    for (const c of r.data) {
      const cle = `${c.id}|${c.langue}`;
      if (vus.has(cle)) erreurs.push(`${f.nom} : ${c.id} (${c.langue}) en double`);
      vus.add(cle);
      contenus.push(c);
    }
  }
  const brouillons = contenus.filter((c) => c.statut === 'brouillon').map((c) => `${c.id} (${c.langue})`);
  return { contenus, erreurs, brouillons };
}

export interface TexteResolu {
  texte: string;
  statut: StatutContenu;
  /** Le texte vient du français faute de version dans la langue demandée. */
  repli: boolean;
}

export function trouverContenu(contenus: readonly Contenu[], id: string, langue: LangueContenu): Contenu | null {
  return (
    contenus.find((c) => c.id === id && c.langue === langue) ??
    contenus.find((c) => c.id === id && c.langue === 'fr') ??
    null
  );
}

/** Texte dans la langue demandée, sinon en français ; variables {{nom}} remplacées. */
export function texteContenu(
  contenus: readonly Contenu[],
  id: string,
  langue: LangueContenu,
  variables: Record<string, string | number> = {},
): TexteResolu | null {
  const c = trouverContenu(contenus, id, langue);
  if (!c || !estTexte(c)) return null;
  const texte = c.texte.replace(/\{\{(\w+)\}\}/g, (tout, nom: string) =>
    nom in variables ? String(variables[nom]) : tout,
  );
  return { texte, statut: c.statut, repli: c.langue !== langue };
}

const schemaSeuilsCombinee = z.strictObject({
  oubliLegerMaxComprimes: z.int().positive(),
  oubliLegerMaxComprimesFaibleDose: z.int().positive(),
  protectionJours: z.int().positive(),
  derniereSemaineComprimes: z.int().positive(),
  joursRapportUrgence: z.int().positive(),
});

const schemaSeuilsProgestative = z.strictObject({
  retardHeuresClassique: z.number().positive(),
  retardHeuresDesogestrel: z.number().positive(),
  protectionJours: z.int().positive(),
  joursRapportUrgence: z.int().positive(),
});

export const ID_SEUILS_COMBINEE = 'seuils.oubli.combinee';
export const ID_SEUILS_PROGESTATIVE = 'seuils.oubli.progestative';

export interface SeuilsResolus {
  parametres: ParametresOubli;
  statut: StatutContenu;
}

/** Seuils de conduite en cas d'oubli, lus dans le contenu (jamais dans le code). */
export function seuilsOubli(contenus: readonly Contenu[]): SeuilsResolus | null {
  const combinee = trouverContenu(contenus, ID_SEUILS_COMBINEE, 'fr');
  const progestative = trouverContenu(contenus, ID_SEUILS_PROGESTATIVE, 'fr');
  if (!combinee || !progestative || estTexte(combinee) || estTexte(progestative)) return null;
  const c = schemaSeuilsCombinee.safeParse(combinee.valeurs);
  const p = schemaSeuilsProgestative.safeParse(progestative.valeurs);
  if (!c.success || !p.success) return null;
  const statut = combinee.statut === 'valide' && progestative.statut === 'valide' ? 'valide' : 'brouillon';
  return { parametres: { combinee: c.data, progestative: p.data }, statut };
}

// ---------- Annuaire « Trouver de l'aide » (SPEC §6 E.23) ----------

export const typesStructure = ['centre_sante', 'pharmacie', 'hopital', 'soutien'] as const;

export const schemaStructure = z
  .strictObject({
    id: z.string().min(1),
    nom: z.string().min(1),
    type: z.enum(typesStructure),
    ville: z.string().min(1),
    commune: z.string(),
    adresse: z.string(),
    telephone: z.string().nullable(),
    horaires: z.string().nullable(),
    source: z.string().min(1),
    url_source: z.url({ protocol: /^https$/ }),
    version: z.int().positive(),
    statut: z.enum(statutsContenu),
    valide_par: z.string(),
    valide_le: z.string(),
  })
  .refine(validationCoherente, messageValidation);

export type Structure = z.infer<typeof schemaStructure>;

export interface ResultatAnnuaire {
  structures: Structure[];
  erreurs: string[];
  brouillons: string[];
}

/** L'annuaire peut être vide : l'écran le dit et oriente vers le centre de santé le plus proche. */
export function verifierAnnuaire(nom: string, donnees: unknown): ResultatAnnuaire {
  const r = z.array(schemaStructure).safeParse(donnees);
  if (!r.success) {
    return {
      structures: [],
      erreurs: r.error.issues.map((i) => `${nom} : ${i.path.join('.') || '(racine)'} : ${i.message}`),
      brouillons: [],
    };
  }
  return {
    structures: r.data,
    erreurs: [],
    brouillons: r.data.filter((s) => s.statut === 'brouillon').map((s) => `${s.id} (annuaire)`),
  };
}
