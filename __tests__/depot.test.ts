import type { Depot } from '@/data/depot';
import { DepotMemoire } from '@/data/depot-memoire';
import { DepotSql } from '@/data/depot-sql';
import { migrer } from '@/data/migrations';
import { lireReglagesBruts, reglagesParDefaut } from '@/data/reglages';
import type { JourJournal, Methode, Plaquette } from '@/domain/types';

import { executeurNode } from './outils/sqlite-node';

async function depotSql(): Promise<Depot> {
  const ex = executeurNode();
  await migrer(ex);
  return new DepotSql(ex);
}

const jour = (date: string, modifs: Partial<JourJournal> = {}): JourJournal => ({
  date,
  flux: null,
  douleur: null,
  humeur: null,
  symptomes: [],
  note: null,
  ...modifs,
});

const methode: Methode = { id: 'm1', type: 'pilule_combinee', sousType: null, debut: '2026-11-01', fin: null, dureeMois: null };
const plaquette: Plaquette = { id: 'p1', methodeId: 'm1', format: '21', debut: '2026-12-01' };

describe.each([
  ['SQL (node:sqlite)', depotSql],
  ['mémoire', async () => new DepotMemoire() as Depot],
])('dépôt %s', (_nom, creer) => {
  let depot: Depot;
  beforeEach(async () => {
    depot = await creer();
  });

  it('réglages : valeurs par défaut protectrices puis modification', async () => {
    const r = await depot.lireReglages();
    expect(r).toEqual(reglagesParDefaut());
    expect(r.bloquerCaptures).toBe(true);
    expect(r.rappels.quotidienActif).toBe(false);
    const m = await depot.modifierReglages({ langue: 'ln', delaiVerrouillage: 60 });
    expect(m.langue).toBe('ln');
    expect((await depot.lireReglages()).delaiVerrouillage).toBe(60);
    await depot.modifierReglages({ rappels: { ...m.rappels, heure: '07:30' } });
    expect((await depot.lireReglages()).rappels.heure).toBe('07:30');
  });

  it('journal : enregistrement, mise à jour, symptômes et suppression du jour vide', async () => {
    await depot.enregistrerJour(jour('2026-12-02', { flux: 'moyen', symptomes: ['fatigue', 'crampes', 'crampes'] }));
    await depot.enregistrerJour(jour('2026-12-01', { douleur: 2, note: '  note  ' }));
    let j = await depot.lireJournal();
    expect(j.map((x) => x.date)).toEqual(['2026-12-01', '2026-12-02']);
    expect(j[0]?.note).toBe('note');
    expect(j[1]?.symptomes).toEqual(['crampes', 'fatigue']);

    await depot.enregistrerJour(jour('2026-12-02', { flux: 'leger', symptomes: ['acne'] }));
    j = await depot.lireJournal();
    expect(j[1]).toEqual(jour('2026-12-02', { flux: 'leger', symptomes: ['acne'] }));

    await depot.enregistrerJour(jour('2026-12-01', { note: '   ' }));
    expect((await depot.lireJournal()).map((x) => x.date)).toEqual(['2026-12-02']);
    await depot.supprimerJour('2026-12-02');
    expect(await depot.lireJournal()).toEqual([]);
  });

  it('exclusions de cycles', async () => {
    await depot.definirExclusion('2026-09-01', true);
    await depot.definirExclusion('2026-09-01', true);
    await depot.definirExclusion('2026-10-01', true);
    await depot.definirExclusion('2026-10-01', false);
    expect([...(await depot.lireExclusions())]).toEqual(['2026-09-01']);
  });

  it('méthodes, plaquettes et prises', async () => {
    await depot.enregistrerMethode(methode);
    await depot.enregistrerMethode({ ...methode, fin: '2026-12-20' });
    expect(await depot.lireMethodes()).toEqual([{ ...methode, fin: '2026-12-20' }]);

    await depot.enregistrerPlaquette(plaquette);
    await depot.enregistrerPlaquette({ ...plaquette, format: '28' });
    expect(await depot.lirePlaquettes()).toEqual([{ ...plaquette, format: '28' }]);

    await depot.enregistrerPrise({ plaquetteId: 'p1', jour: 2, prisLe: '2026-12-02T20:01' });
    await depot.enregistrerPrise({ plaquetteId: 'p1', jour: 1, prisLe: '2026-12-01T20:00' });
    await depot.enregistrerPrise({ plaquetteId: 'p1', jour: 1, prisLe: '2026-12-01T20:10' });
    expect(await depot.lirePrises()).toEqual([
      { plaquetteId: 'p1', jour: 1, prisLe: '2026-12-01T20:10' },
      { plaquetteId: 'p1', jour: 2, prisLe: '2026-12-02T20:01' },
    ]);
    await depot.supprimerPrise('p1', 1);
    expect(await depot.lirePrises()).toHaveLength(1);
    await depot.supprimerPlaquette('p1');
    expect(await depot.lirePlaquettes()).toEqual([]);
    expect(await depot.lirePrises()).toEqual([]);
  });

  it('rapports et rappels ponctuels liés', async () => {
    const r = { id: 'r1', date: '2026-12-01', heure: '22:00', raison: null, priseUrgence: null, protege: false, partenaire: null };
    const quand = new Date(2026, 11, 2, 0, 0);
    await depot.enregistrerRapport(r, [
      { id: 'r1-test', quand: new Date(2026, 11, 22, 9), type: 'test' },
      { id: 'r1-p1', quand, type: 'point' },
    ]);
    expect(await depot.lireRapports()).toEqual([r]);
    const rappels = await depot.lireRappelsPonctuels();
    expect(rappels.map((x) => x.id)).toEqual(['r1-p1', 'r1-test']);
    expect(rappels[0]?.quand.getTime()).toBe(quand.getTime());

    await depot.enregistrerRapport({ ...r, raison: 'preservatif' }, []);
    expect(await depot.lireRappelsPonctuels()).toEqual([]);
    expect((await depot.lireRapports())[0]?.raison).toBe('preservatif');

    const prise = '2026-12-02T08:15:00.000Z';
    await depot.enregistrerRapport({ ...r, priseUrgence: prise, protege: false, partenaire: null }, []);
    expect((await depot.lireRapports())[0]?.priseUrgence).toBe(prise);

    await depot.enregistrerRapport({ ...r, protege: true, partenaire: 'Jean' }, []);
    expect((await depot.lireRapports())[0]).toMatchObject({ protege: true, partenaire: 'Jean' });

    await depot.enregistrerRapport(r, [{ id: 'r1-p1', quand, type: 'point' }]);
    await depot.supprimerRapport('r1');
    expect(await depot.lireRapports()).toEqual([]);
    expect(await depot.lireRappelsPonctuels()).toEqual([]);
  });

  it('constantes : enregistrement, mise à jour, ordre et suppression (D77)', async () => {
    const base = { systolique: null, diastolique: null, temperature: null, saturation: null };
    await depot.enregistrerConstante({ ...base, id: 'a', date: '2026-12-01', heure: '08:00', temperature: 37.2 });
    await depot.enregistrerConstante({ ...base, id: 'b', date: '2026-12-03', heure: '07:30', systolique: 120, diastolique: 80 });
    await depot.enregistrerConstante({ ...base, id: 'a', date: '2026-12-01', heure: '08:00', temperature: 38.1, saturation: 97 });
    expect(await depot.lireConstantes()).toEqual([
      { ...base, id: 'b', date: '2026-12-03', heure: '07:30', systolique: 120, diastolique: 80 },
      { ...base, id: 'a', date: '2026-12-01', heure: '08:00', temperature: 38.1, saturation: 97 },
    ]);
    await depot.supprimerConstante('b');
    expect((await depot.lireConstantes()).map((c) => c.id)).toEqual(['a']);
  });

  it('dossier santé dans les réglages, vide par défaut', async () => {
    expect((await depot.lireReglages()).sante).toEqual({ electrophorese: null, groupeSanguin: null, serologieVih: null, depistageVihLe: null });
    await depot.modifierReglages({ sante: { electrophorese: 'AA', groupeSanguin: 'AB-', serologieVih: 'positif', depistageVihLe: '2026-10-02' } });
    expect((await depot.lireReglages()).sante).toEqual({ electrophorese: 'AA', groupeSanguin: 'AB-', serologieVih: 'positif', depistageVihLe: '2026-10-02' });
  });

  it('export complet puis effacement total', async () => {
    await depot.modifierReglages({ anneeNaissance: 2001 });
    await depot.enregistrerJour(jour('2026-12-01', { flux: 'moyen' }));
    await depot.definirExclusion('2026-09-01', true);
    await depot.enregistrerMethode(methode);
    await depot.enregistrerPlaquette(plaquette);
    await depot.enregistrerPrise({ plaquetteId: 'p1', jour: 1, prisLe: '2026-12-01T20:00' });
    await depot.enregistrerRapport({ id: 'r1', date: '2026-12-01', heure: '22:00', raison: null, priseUrgence: null, protege: false, partenaire: null }, []);
    await depot.enregistrerConstante({ id: 'c1', date: '2026-12-01', heure: '08:00', systolique: null, diastolique: null, temperature: 37, saturation: null });

    const e = await depot.exporter();
    expect(e).toMatchObject({ format: 'bomwasi-export', version: 1, cyclesExclus: ['2026-09-01'] });
    expect(e.reglages.anneeNaissance).toBe(2001);
    expect([e.journal, e.methodes, e.plaquettes, e.prises, e.rapports, e.constantes].map((l) => l.length)).toEqual([1, 1, 1, 1, 1, 1]);

    await depot.toutEffacer();
    const vide = await depot.exporter();
    expect(vide.reglages).toEqual(reglagesParDefaut());
    expect([vide.journal, vide.methodes, vide.plaquettes, vide.prises, vide.rapports, vide.constantes, vide.cyclesExclus].flat()).toEqual(
      [],
    );
  });
});

describe('réglages bruts', () => {
  it('remplace une valeur invalide par sa valeur par défaut', () => {
    const r = lireReglagesBruts({ theme: 'violet', dureeCycle: 30, delaiVerrouillage: 42, inconnu: 1 });
    expect(r.theme).toBe('system');
    expect(r.dureeCycle).toBe(30);
    expect(r.delaiVerrouillage).toBe(0);
  });

  it('ignore une valeur JSON corrompue dans la base', async () => {
    const ex = executeurNode();
    await migrer(ex);
    await ex.lancer("INSERT INTO reglages (cle, valeur) VALUES ('theme', '{oups')");
    expect((await new DepotSql(ex).lireReglages()).theme).toBe('system');
  });
});
