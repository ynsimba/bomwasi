import { grouperParMois, LONGUEUR_MAX_PARTENAIRE, nettoyerPartenaire, trierRapports } from '@/domain/rapports';
import {
  dateTestGrossesse,
  estHeure,
  etatUrgence,
  heuresEcoulees,
  heuresRestantes,
  instantRapport,
  proposerTestApresRapport,
  horsNuit,
  rappelsUrgence,
  urgenceEnCours,
} from '@/domain/urgence';

const rapport = { date: '2026-12-01', heure: '22:00', priseUrgence: null };
const plus = (heures: number, minutes = 0) => new Date(2026, 11, 1, 22 + heures, minutes);

describe('rapport non protégé', () => {
  it('format de l’heure', () => {
    expect(estHeure('00:00')).toBe(true);
    expect(estHeure('23:59')).toBe(true);
    expect(estHeure('24:00')).toBe(false);
    expect(estHeure('7:30')).toBe(false);
    expect(() => instantRapport({ date: '2026-12-01', heure: '25:00' })).toThrow(RangeError);
  });

  it('heures écoulées depuis l’heure locale du rapport', () => {
    expect(instantRapport(rapport).getHours()).toBe(22);
    expect(heuresEcoulees(rapport, plus(10))).toBe(10);
  });

  it('limites 71 h 59, 72 h, 119 h 59 et 120 h', () => {
    expect(etatUrgence(heuresEcoulees(rapport, plus(71, 59)))).toBe('agir_et_pep');
    expect(etatUrgence(heuresEcoulees(rapport, plus(72)))).toBe('agir');
    expect(etatUrgence(heuresEcoulees(rapport, plus(119, 59)))).toBe('agir');
    expect(etatUrgence(heuresEcoulees(rapport, plus(120)))).toBe('soignant');
  });

  it('heure future ou invalide', () => {
    expect(etatUrgence(-1)).toBe('invalide');
    expect(etatUrgence(Number.NaN)).toBe('invalide');
    expect(etatUrgence(0)).toBe('agir_et_pep');
  });

  it('heures restantes avant 120 h', () => {
    expect(heuresRestantes(100)).toBe(20);
    expect(heuresRestantes(130)).toBe(0);
  });

  it('test proposé 21 jours après', () => {
    expect(dateTestGrossesse(rapport)).toBe('2026-12-22');
    expect(proposerTestApresRapport(rapport, '2026-12-21')).toBe(false);
    expect(proposerTestApresRapport(rapport, '2026-12-22')).toBe(true);
  });

  it('rappels toutes les 2 h depuis l’heure du rapport, jamais la nuit, puis le test', () => {
    const r = rappelsUrgence(rapport, plus(0, 1));
    const points = r.filter((x) => x.type === 'point');
    // Rapport à 22 h : rien entre 22 h et 7 h, un seul rappel à 7 h, puis 8 h, 10 h … 20 h.
    expect(points[0]?.quand).toEqual(new Date(2026, 11, 2, 7, 0));
    expect(points[1]?.quand).toEqual(new Date(2026, 11, 2, 8, 0));
    expect(points[2]?.quand).toEqual(new Date(2026, 11, 2, 10, 0));
    expect(points.every((x) => x.quand.getHours() >= 7 && x.quand.getHours() < 22)).toBe(true);
    expect(new Set(points.map((x) => x.quand.getTime())).size).toBe(points.length);
    // 5 jours × (7 h + 8 h … 20 h) ; le dernier avant la fin de la fenêtre (6 décembre, 22 h).
    expect(points).toHaveLength(40);
    expect(points.at(-1)?.quand).toEqual(new Date(2026, 11, 6, 20, 0));
    expect(r.at(-1)).toEqual({ type: 'test', quand: new Date(2026, 11, 22, 9, 0) });
  });

  it('seuls les rappels encore à venir sont gardés', () => {
    const points = rappelsUrgence(rapport, plus(10)).filter((x) => x.type === 'point');
    expect(points[0]?.quand).toEqual(new Date(2026, 11, 2, 10, 0));
    expect(points).toHaveLength(38);
  });

  it('pas de rappel après la fermeture de la fenêtre de 120 h', () => {
    expect(rappelsUrgence(rapport, plus(119)).filter((x) => x.type === 'point')).toEqual([]);
    expect(rappelsUrgence(rapport, plus(130)).map((x) => x.type)).toEqual(['test']);
    expect(rappelsUrgence(rapport, new Date(2026, 11, 23))).toEqual([]);
  });

  it('une prise de contraception d’urgence notée arrête les rappels, pas le test', () => {
    const r = rappelsUrgence({ ...rapport, priseUrgence: '2026-12-02T09:00:00.000Z' }, plus(1));
    expect(r.map((x) => x.type)).toEqual(['test']);
  });

  it('la nuit (22 h – 7 h) est reportée à 7 h', () => {
    expect(horsNuit(new Date(2026, 11, 1, 21, 59))).toEqual(new Date(2026, 11, 1, 21, 59));
    expect(horsNuit(new Date(2026, 11, 1, 22, 0))).toEqual(new Date(2026, 11, 2, 7, 0));
    expect(horsNuit(new Date(2026, 11, 2, 3, 0))).toEqual(new Date(2026, 11, 2, 7, 0));
    expect(horsNuit(new Date(2026, 11, 2, 7, 0))).toEqual(new Date(2026, 11, 2, 7, 0));
  });

  it('urgence en cours : la plus récente sans prise et dans la fenêtre', () => {
    const ancien = { id: 'a', date: '2026-11-20', heure: '10:00', priseUrgence: null, protege: false };
    const pris = { id: 'p', date: '2026-12-02', heure: '10:00', priseUrgence: '2026-12-02T12:00:00.000Z', protege: false };
    const recent = { id: 'r', date: '2026-12-01', heure: '22:00', priseUrgence: null, protege: false };
    const protege = { id: 'x', date: '2026-12-01', heure: '23:00', priseUrgence: null, protege: true };
    expect(urgenceEnCours([ancien, recent, pris, protege], plus(5))?.id).toBe('r');
    expect(urgenceEnCours([protege], plus(5))).toBeNull();
    expect(urgenceEnCours([ancien, pris], plus(5))).toBeNull();
    expect(urgenceEnCours([recent], plus(121))).toBeNull();
    expect(urgenceEnCours([recent], plus(-1))).toBeNull();
  });
});

describe('historique des rapports (D65)', () => {
  it('nettoie le nom du partenaire', () => {
    expect(nettoyerPartenaire('  Jean   Paul ')).toBe('Jean Paul');
    expect(nettoyerPartenaire('   ')).toBeNull();
    expect(nettoyerPartenaire(null)).toBeNull();
    expect(nettoyerPartenaire(undefined)).toBeNull();
    expect(nettoyerPartenaire('a'.repeat(60))).toHaveLength(LONGUEUR_MAX_PARTENAIRE);
  });

  it('trie du plus récent au plus ancien et regroupe par mois', () => {
    const r = (id: string, date: string, heure: string) => ({ id, date, heure });
    const liste = [r('a', '2026-11-03', '10:00'), r('b', '2026-12-01', '08:00'), r('c', '2026-12-01', '22:00'), r('d', '2026-11-03', '10:00')];
    expect(trierRapports(liste).map((x) => x.id)).toEqual(['c', 'b', 'a', 'd']);
    expect(grouperParMois(liste).map((g) => [g.mois, g.rapports.map((x) => x.id)])).toEqual([
      ['2026-12', ['c', 'b']],
      ['2026-11', ['a', 'd']],
    ]);
    expect(grouperParMois([])).toEqual([]);
  });
});
