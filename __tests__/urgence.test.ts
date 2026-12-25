import {
  dateTestGrossesse,
  estHeure,
  etatUrgence,
  heuresEcoulees,
  heuresRestantes,
  instantRapport,
  proposerTestApresRapport,
  rappelsUrgence,
} from '@/domain/urgence';

const rapport = { date: '2026-12-01', heure: '22:00' };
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

  it('au plus deux rappels neutres puis le test', () => {
    const r = rappelsUrgence(rapport, plus(10));
    expect(r.map((x) => x.type)).toEqual(['point', 'point', 'test']);
    expect(r[0]?.quand.getTime()).toBe(plus(12).getTime());
    expect(r[1]?.quand.getTime()).toBe(plus(34).getTime());
    expect(r[2]?.quand).toEqual(new Date(2026, 11, 22, 9, 0));
  });

  it('pas de rappel après la fermeture de la fenêtre de 120 h', () => {
    expect(rappelsUrgence(rapport, plus(100)).map((x) => x.type)).toEqual(['point', 'test']);
    expect(rappelsUrgence(rapport, plus(130)).map((x) => x.type)).toEqual(['test']);
    expect(rappelsUrgence(rapport, new Date(2026, 11, 23))).toEqual([]);
  });
});
