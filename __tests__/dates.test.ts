import {
  ajouterJours,
  aujourdhui,
  comparer,
  comparerMois,
  creerDateCivile,
  dansIntervalle,
  decalerMois,
  depuisDateLocale,
  ecartJours,
  estBissextile,
  estDateCivile,
  grilleMois,
  joursDansMois,
  jourSemaine,
  moisDe,
  versDateLocale,
} from '@/domain/dates';

describe('dates civiles', () => {
  it('reconnaît les années bissextiles', () => {
    expect(estBissextile(2024)).toBe(true);
    expect(estBissextile(2000)).toBe(true);
    expect(estBissextile(2100)).toBe(false);
    expect(estBissextile(2026)).toBe(false);
  });

  it('valide le format et le calendrier', () => {
    expect(estDateCivile('2024-02-29')).toBe(true);
    expect(estDateCivile('2023-02-29')).toBe(false);
    expect(estDateCivile('2100-02-29')).toBe(false);
    expect(estDateCivile('2026-13-01')).toBe(false);
    expect(estDateCivile('2026-00-10')).toBe(false);
    expect(estDateCivile('2026-04-31')).toBe(false);
    expect(estDateCivile('2026-04-00')).toBe(false);
    expect(estDateCivile('1899-12-31')).toBe(false);
    expect(estDateCivile('26-4-1')).toBe(false);
    expect(estDateCivile('2026-04-01T00:00')).toBe(false);
  });

  it('crée des dates et refuse les dates impossibles', () => {
    expect(creerDateCivile(2026, 3, 9)).toBe('2026-03-09');
    expect(() => creerDateCivile(2026, 2, 30)).toThrow(RangeError);
    expect(() => versDateLocale('2026-02-30')).toThrow(RangeError);
    expect(() => moisDe('pas une date')).toThrow(RangeError);
  });

  it('compte les jours des mois', () => {
    expect(joursDansMois(2024, 2)).toBe(29);
    expect(joursDansMois(2026, 2)).toBe(28);
    expect(joursDansMois(2026, 12)).toBe(31);
  });

  it('convertit sans passer par UTC', () => {
    const d = versDateLocale('2026-03-14');
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(2);
    expect(d.getDate()).toBe(14);
    expect(d.getHours()).toBe(12);
    expect(depuisDateLocale(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(depuisDateLocale(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05');
    expect(aujourdhui(new Date(2026, 11, 25, 23, 30))).toBe('2026-12-25');
    expect(aujourdhui()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('ajoute des jours à travers les mois, les années et le 29 février', () => {
    expect(ajouterJours('2024-02-28', 1)).toBe('2024-02-29');
    expect(ajouterJours('2024-02-29', 1)).toBe('2024-03-01');
    expect(ajouterJours('2026-02-28', 1)).toBe('2026-03-01');
    expect(ajouterJours('2026-12-31', 1)).toBe('2027-01-01');
    expect(ajouterJours('2026-01-01', -1)).toBe('2025-12-31');
    expect(ajouterJours('2026-03-10', 28)).toBe('2026-04-07');
  });

  it('mesure les écarts et compare', () => {
    expect(ecartJours('2024-02-01', '2024-03-01')).toBe(29);
    expect(ecartJours('2026-03-01', '2026-02-01')).toBe(-28);
    expect(ecartJours('2026-03-29', '2026-03-30')).toBe(1);
    expect(comparer('2026-01-01', '2026-01-02')).toBe(-1);
    expect(comparer('2026-01-02', '2026-01-01')).toBe(1);
    expect(comparer('2026-01-02', '2026-01-02')).toBe(0);
  });

  it('teste l’appartenance à un intervalle', () => {
    expect(dansIntervalle('2026-03-10')).toBe(true);
    expect(dansIntervalle('2026-03-10', '2026-03-10', '2026-03-10')).toBe(true);
    expect(dansIntervalle('2026-03-09', '2026-03-10')).toBe(false);
    expect(dansIntervalle('2026-03-11', undefined, '2026-03-10')).toBe(false);
  });

  it('donne le jour de la semaine, lundi = 0', () => {
    expect(jourSemaine('2026-03-09')).toBe(0);
    expect(jourSemaine('2026-03-15')).toBe(6);
  });

  it('navigue entre les mois', () => {
    expect(moisDe('2026-03-14')).toEqual({ annee: 2026, mois: 3 });
    expect(decalerMois({ annee: 2026, mois: 1 }, -1)).toEqual({ annee: 2025, mois: 12 });
    expect(decalerMois({ annee: 2026, mois: 12 }, 1)).toEqual({ annee: 2027, mois: 1 });
    expect(comparerMois({ annee: 2026, mois: 1 }, { annee: 2025, mois: 12 })).toBe(1);
    expect(comparerMois({ annee: 2026, mois: 1 }, { annee: 2026, mois: 1 })).toBe(0);
  });

  it('construit une grille commençant le lundi', () => {
    // Février 2026 commence un dimanche : 6 cases vides avant le 1er.
    const fev = grilleMois({ annee: 2026, mois: 2 });
    expect(fev[0]).toEqual([null, null, null, null, null, null, '2026-02-01']);
    expect(fev.every((s) => s.length === 7)).toBe(true);
    expect(fev.flat().filter(Boolean)).toHaveLength(28);
    // Juin 2026 commence un lundi.
    const juin = grilleMois({ annee: 2026, mois: 6 });
    expect(juin[0]?.[0]).toBe('2026-06-01');
    // Février 2024 bissextile.
    expect(grilleMois({ annee: 2024, mois: 2 }).flat().filter(Boolean)).toHaveLength(29);
  });
});
