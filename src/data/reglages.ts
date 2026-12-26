import { z } from 'zod';

import { electrophoreses, groupesSanguins, serologies } from '@/domain/sante';

export const schemaRappels = z.object({
  quotidienActif: z.boolean(),
  heure: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  relances: z.boolean(),
  renouvellement: z.boolean(),
  echeance: z.boolean(),
});

/** Dossier santé (D77) : chaque valeur est facultative. */
export const schemaSante = z.object({
  electrophorese: z.enum(electrophoreses).nullable(),
  groupeSanguin: z.enum(groupesSanguins).nullable(),
  serologieVih: z.enum(serologies).nullable(),
  depistageVihLe: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
});

/** Chaque réglage a une valeur par défaut, la plus protectrice possible. */
export const schemaReglages = z.object({
  demarrageTermine: z.boolean().default(false),
  langue: z.enum(['fr', 'ln', 'en']).nullable().default(null),
  /** Prénom ou surnom du compte local, gardé sur le téléphone (D74). */
  pseudo: z.string().trim().max(30).default(''),
  theme: z.enum(['system', 'light', 'dark']).default('system'),
  /** null : « Je préfère ne pas répondre » ou non renseignée. */
  anneeNaissance: z.number().int().min(1900).max(2100).nullable().default(null),
  dureeCycle: z.number().int().min(15).max(90).nullable().default(null),
  dureeRegles: z.number().int().min(1).max(15).nullable().default(null),
  echelleTexte: z.union([z.literal(1), z.literal(1.15), z.literal(1.3)]).default(1),
  biometrie: z.boolean().default(false),
  delaiVerrouillage: z.union([z.literal(0), z.literal(60), z.literal(300)]).default(0),
  bloquerCaptures: z.boolean().default(true),
  masquerNom: z.boolean().default(false),
  sante: schemaSante.default({ electrophorese: null, groupeSanguin: null, serologieVih: null, depistageVihLe: null }),
  rappels: schemaRappels.default({
    quotidienActif: false,
    heure: '20:00',
    relances: true,
    renouvellement: true,
    echeance: true,
  }),
});

export type Reglages = z.infer<typeof schemaReglages>;
export type CleReglage = keyof Reglages;

export const clesReglages = Object.keys(schemaReglages.shape) as CleReglage[];

export function reglagesParDefaut(): Reglages {
  return schemaReglages.parse({});
}

/** Lit des valeurs brutes : toute valeur invalide est remplacée par sa valeur par défaut. */
export function lireReglagesBruts(brut: Partial<Record<string, unknown>>): Reglages {
  const defauts = reglagesParDefaut();
  const resultat: Record<string, unknown> = { ...defauts };
  for (const cle of clesReglages) {
    if (!(cle in brut)) continue;
    const essai = schemaReglages.shape[cle].safeParse(brut[cle]);
    if (essai.success) resultat[cle] = essai.data;
  }
  return resultat as Reglages;
}
