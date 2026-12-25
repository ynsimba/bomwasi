/** Valeurs liables dans une requête SQL. */
export type Valeur = string | number | null;

/**
 * Accès SQL minimal. L'implémentation native s'appuie sur expo-sqlite (SQLCipher) ;
 * les tests utilisent `node:sqlite`. Les dépôts ne connaissent que cette interface.
 */
export interface Executeur {
  /** Plusieurs instructions sans paramètres. */
  executer(sql: string): Promise<void>;
  lancer(sql: string, params?: readonly Valeur[]): Promise<void>;
  tous<T>(sql: string, params?: readonly Valeur[]): Promise<T[]>;
  premier<T>(sql: string, params?: readonly Valeur[]): Promise<T | null>;
  transaction(tache: () => Promise<void>): Promise<void>;
}
