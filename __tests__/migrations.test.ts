import { clesCoffre, creerCoffreMemoire } from '@/data/coffre-type';
import { effacerSecrets, obtenirCleBase } from '@/data/base';
import { ErreurVersionBase, migrations, migrer, verifierListe, type Migration } from '@/data/migrations';

import { executeurNode } from './outils/sqlite-node';

const tables = (ex: ReturnType<typeof executeurNode>) =>
  (ex.db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all() as { name: string }[]).map(
    (t) => t.name,
  );

describe('migrations', () => {
  it('crée toutes les tables de la SPEC §9 et celle des constantes (D77)', async () => {
    const ex = executeurNode();
    expect(await migrer(ex)).toBe(migrations.length);
    expect(tables(ex)).toEqual([
      'constantes',
      'cycles',
      'journal_jour',
      'methodes',
      'migrations',
      'plaquettes',
      'prises',
      'rappels',
      'rapports',
      'reglages',
      'symptomes_jour',
    ]);
  });

  it('est idempotente', async () => {
    const ex = executeurNode();
    await migrer(ex);
    await migrer(ex);
    expect(ex.db.prepare('SELECT COUNT(*) AS n FROM migrations').get()).toEqual({ n: migrations.length });
  });

  it('applique seulement les migrations manquantes', async () => {
    const ex = executeurNode();
    await migrer(ex);
    const suite: Migration[] = [
      ...migrations,
      { version: migrations.length + 1, nom: 'essai', instructions: ['ALTER TABLE rapports ADD COLUMN essai TEXT'] },
    ];
    expect(await migrer(ex, suite)).toBe(suite.length);
    const colonnes = ex.db.prepare('PRAGMA table_info(rapports)').all() as { name: string }[];
    expect(colonnes.map((c) => c.name)).toContain('essai');
  });

  it('annule une migration qui échoue', async () => {
    const ex = executeurNode();
    const cassee: Migration[] = [
      { version: 1, nom: 'cassee', instructions: ['CREATE TABLE a (x INTEGER)', 'CREATE TABLE a (x INTEGER)'] },
    ];
    await expect(migrer(ex, cassee)).rejects.toThrow();
    expect(tables(ex)).toEqual(['migrations']);
  });

  it('refuse une base plus récente que l’application', async () => {
    const ex = executeurNode();
    await migrer(ex);
    await expect(migrer(ex, [])).rejects.toBeInstanceOf(ErreurVersionBase);
  });

  it('refuse une liste mal numérotée', () => {
    expect(() => verifierListe([{ version: 2, nom: 'x', instructions: [] }])).toThrow();
  });
});

describe('clé de la base', () => {
  it('crée une clé de 256 bits puis la réutilise', async () => {
    const coffre = creerCoffreMemoire();
    const aleatoire = jest.fn((n: number) => new Uint8Array(n).fill(0xab));
    const cle = await obtenirCleBase(coffre, aleatoire);
    expect(cle).toMatch(/^[0-9a-f]{64}$/);
    expect(await obtenirCleBase(coffre, aleatoire)).toBe(cle);
    expect(aleatoire).toHaveBeenCalledTimes(1);
  });

  it('remplace une clé abîmée et efface tous les secrets', async () => {
    const coffre = creerCoffreMemoire();
    await coffre.ecrire(clesCoffre.base, 'abc');
    await coffre.ecrire(clesCoffre.pin, '{}');
    const cle = await obtenirCleBase(coffre, (n) => new Uint8Array(n));
    expect(cle).toBe('0'.repeat(64));
    await effacerSecrets(coffre);
    expect(await coffre.lire(clesCoffre.base)).toBeNull();
    expect(await coffre.lire(clesCoffre.pin)).toBeNull();
  });
});
