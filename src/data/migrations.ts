import type { Executeur } from './executeur';

export interface Migration {
  version: number;
  nom: string;
  instructions: readonly string[];
}

/** Migrations versionnées. Ne jamais modifier une migration publiée : en ajouter une. */
export const migrations: readonly Migration[] = [
  {
    version: 1,
    nom: 'schema_initial',
    instructions: [
      `CREATE TABLE reglages (
        cle TEXT PRIMARY KEY NOT NULL,
        valeur TEXT NOT NULL
      )`,
      `CREATE TABLE journal_jour (
        date TEXT PRIMARY KEY NOT NULL,
        flux TEXT,
        douleur INTEGER,
        humeur TEXT,
        note TEXT
      )`,
      `CREATE TABLE symptomes_jour (
        date TEXT NOT NULL REFERENCES journal_jour(date) ON DELETE CASCADE,
        symptome TEXT NOT NULL,
        PRIMARY KEY (date, symptome)
      )`,
      `CREATE TABLE cycles (
        debut TEXT PRIMARY KEY NOT NULL,
        exclu INTEGER NOT NULL DEFAULT 0
      )`,
      `CREATE TABLE methodes (
        id TEXT PRIMARY KEY NOT NULL,
        type TEXT NOT NULL,
        sous_type TEXT,
        debut TEXT NOT NULL,
        fin TEXT,
        duree_mois INTEGER
      )`,
      `CREATE TABLE plaquettes (
        id TEXT PRIMARY KEY NOT NULL,
        methode_id TEXT NOT NULL REFERENCES methodes(id) ON DELETE CASCADE,
        format TEXT NOT NULL,
        debut TEXT NOT NULL
      )`,
      `CREATE TABLE prises (
        plaquette_id TEXT NOT NULL REFERENCES plaquettes(id) ON DELETE CASCADE,
        jour INTEGER NOT NULL,
        pris_le TEXT NOT NULL,
        PRIMARY KEY (plaquette_id, jour)
      )`,
      `CREATE TABLE rapports (
        id TEXT PRIMARY KEY NOT NULL,
        date TEXT NOT NULL,
        heure TEXT NOT NULL,
        raison TEXT
      )`,
      `CREATE TABLE rappels (
        id TEXT PRIMARY KEY NOT NULL,
        quand INTEGER NOT NULL,
        type TEXT NOT NULL,
        rapport_id TEXT REFERENCES rapports(id) ON DELETE CASCADE
      )`,
    ],
  },
  {
    version: 2,
    nom: 'prise_contraception_urgence',
    instructions: ['ALTER TABLE rapports ADD COLUMN prise_urgence TEXT'],
  },
  {
    version: 3,
    nom: 'historique_rapports',
    instructions: [
      'ALTER TABLE rapports ADD COLUMN protege INTEGER NOT NULL DEFAULT 0',
      'ALTER TABLE rapports ADD COLUMN partenaire TEXT',
    ],
  },
  {
    version: 4,
    nom: 'constantes',
    instructions: [
      `CREATE TABLE constantes (
        id TEXT PRIMARY KEY NOT NULL,
        date TEXT NOT NULL,
        heure TEXT NOT NULL,
        systolique INTEGER,
        diastolique INTEGER,
        temperature REAL,
        saturation INTEGER
      )`,
    ],
  },
];

export class ErreurVersionBase extends Error {
  constructor(public readonly version: number) {
    super('Base plus récente que l’application');
    this.name = 'ErreurVersionBase';
  }
}

export function verifierListe(liste: readonly Migration[]): void {
  liste.forEach((m, i) => {
    if (m.version !== i + 1) throw new Error(`Migration ${m.nom} : version ${m.version} attendue ${i + 1}`);
  });
}

/** Applique les migrations manquantes, chacune dans sa transaction. Renvoie la version finale. */
export async function migrer(ex: Executeur, liste: readonly Migration[] = migrations): Promise<number> {
  verifierListe(liste);
  await ex.executer(
    `CREATE TABLE IF NOT EXISTS migrations (
      version INTEGER PRIMARY KEY NOT NULL,
      nom TEXT NOT NULL,
      applique_le TEXT NOT NULL
    )`,
  );
  const ligne = await ex.premier<{ v: number | null }>('SELECT MAX(version) AS v FROM migrations');
  const actuelle = ligne?.v ?? 0;
  if (actuelle > liste.length) throw new ErreurVersionBase(actuelle);
  for (const m of liste.slice(actuelle)) {
    await ex.transaction(async () => {
      for (const sql of m.instructions) await ex.executer(sql);
      await ex.lancer('INSERT INTO migrations (version, nom, applique_le) VALUES (?, ?, ?)', [
        m.version,
        m.nom,
        new Date().toISOString(),
      ]);
    });
  }
  return liste.length;
}
