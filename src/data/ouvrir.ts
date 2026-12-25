import { getRandomBytes } from 'expo-crypto';
import * as SQLite from 'expo-sqlite';

import { effacerSecrets, ErreurBaseIllisible, NOM_BASE, obtenirCleBase, type Base } from './base';
import { coffre } from './coffre';
import { DepotSql } from './depot-sql';
import type { Executeur, Valeur } from './executeur';
import { migrer } from './migrations';

function executeurExpo(db: SQLite.SQLiteDatabase): Executeur {
  const p = (params?: readonly Valeur[]) => [...(params ?? [])];
  return {
    executer: (sql) => db.execAsync(sql),
    lancer: async (sql, params) => {
      await db.runAsync(sql, p(params));
    },
    tous: (sql, params) => db.getAllAsync(sql, p(params)),
    premier: (sql, params) => db.getFirstAsync(sql, p(params)),
    transaction: (tache) => db.withTransactionAsync(tache),
  };
}

let ouverte: SQLite.SQLiteDatabase | null = null;

async function fermer(): Promise<void> {
  if (ouverte) {
    const db = ouverte;
    ouverte = null;
    await db.closeAsync();
  }
}

/** Supprime le fichier de base et les secrets, même si la base est illisible. */
export async function effacerBase(): Promise<void> {
  await fermer();
  try {
    await SQLite.deleteDatabaseAsync(NOM_BASE);
  } catch {
    // Pas de fichier : rien à supprimer.
  }
  await effacerSecrets(coffre);
}

/** Ouvre la base chiffrée (SQLCipher) et applique les migrations. */
export async function ouvrirBase(): Promise<Base> {
  await fermer();
  const cle = await obtenirCleBase(coffre, getRandomBytes);
  const db = await SQLite.openDatabaseAsync(NOM_BASE);
  try {
    await db.execAsync(`PRAGMA key = "x'${cle}'"`);
    // Échoue si la clé ne correspond pas au fichier.
    await db.getFirstAsync('SELECT count(*) AS n FROM sqlite_master');
  } catch {
    await db.closeAsync();
    throw new ErreurBaseIllisible();
  }
  await db.execAsync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  const ex = executeurExpo(db);
  await migrer(ex);
  ouverte = db;
  return {
    depot: new DepotSql(ex),
    coffre,
    persistante: true,
    effacerTout: effacerBase,
  };
}
