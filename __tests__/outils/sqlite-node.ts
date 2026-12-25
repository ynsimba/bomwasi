import { DatabaseSync } from 'node:sqlite';

import type { Executeur, Valeur } from '@/data/executeur';

/** Exécuteur de test sur le SQLite intégré à Node (même dialecte que SQLCipher). */
export function executeurNode(db = new DatabaseSync(':memory:')): Executeur & { db: DatabaseSync } {
  db.exec('PRAGMA foreign_keys = ON');
  let profondeur = 0;
  const p = (params?: readonly Valeur[]) => [...(params ?? [])];
  return {
    db,
    executer: async (sql) => {
      db.exec(sql);
    },
    lancer: async (sql, params) => {
      db.prepare(sql).run(...p(params));
    },
    tous: async <T,>(sql: string, params?: readonly Valeur[]) => db.prepare(sql).all(...p(params)) as T[],
    premier: async <T,>(sql: string, params?: readonly Valeur[]) =>
      (db.prepare(sql).get(...p(params)) as T | undefined) ?? null,
    transaction: async (tache) => {
      if (profondeur > 0) {
        await tache();
        return;
      }
      profondeur += 1;
      db.exec('BEGIN');
      try {
        await tache();
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      } finally {
        profondeur -= 1;
      }
    },
  };
}
