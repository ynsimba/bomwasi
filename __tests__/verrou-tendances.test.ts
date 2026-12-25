import { cyclesComplets, episodesRegles } from '@/domain/cycle';
import { ajouterJours, type DateCivile } from '@/domain/dates';
import { calculerTendances } from '@/domain/tendances';
import type { JourJournal, Symptome } from '@/domain/types';
import { delaiAttenteSecondes, doitVerrouiller, estPinValide } from '@/domain/verrou';

describe('verrou', () => {
  it('délai croissant après 5 erreurs, plafonné à 1 h', () => {
    expect(delaiAttenteSecondes(0)).toBe(0);
    expect(delaiAttenteSecondes(4)).toBe(0);
    expect(delaiAttenteSecondes(5)).toBe(30);
    expect(delaiAttenteSecondes(6)).toBe(60);
    expect(delaiAttenteSecondes(11)).toBe(1920);
    expect(delaiAttenteSecondes(12)).toBe(3600);
    expect(delaiAttenteSecondes(40)).toBe(3600);
  });

  it('PIN à 6 chiffres', () => {
    expect(estPinValide('012345')).toBe(true);
    expect(estPinValide('12345')).toBe(false);
    expect(estPinValide('12345a')).toBe(false);
  });

  it('verrouillage selon le délai choisi', () => {
    expect(doitVerrouiller(null, 10_000, 0)).toBe(false);
    expect(doitVerrouiller(0, 0, 0)).toBe(true);
    expect(doitVerrouiller(0, 59_999, 60)).toBe(false);
    expect(doitVerrouiller(0, 60_000, 60)).toBe(true);
  });
});

describe('tendances', () => {
  const jour = (date: DateCivile, symptomes: Symptome[]): JourJournal => ({
    date,
    flux: null,
    douleur: null,
    humeur: null,
    symptomes,
    note: null,
  });
  const debuts: DateCivile[] = ['2026-08-01', '2026-08-27', '2026-09-24', '2026-10-25', '2026-11-10'];
  const reglesJours = debuts.map((date) => ({ date, flux: 'moyen' as const }));
  const journal = [
    jour('2026-08-02', ['crampes', 'acne']),
    jour('2026-08-03', ['crampes']),
    jour('2026-08-28', ['fatigue']),
    jour('2026-09-25', ['crampes', 'fatigue']),
    jour('2026-10-26', ['nausees']),
    jour('2026-12-20', ['mal_dos']),
  ];

  it('état vide sous deux cycles complets', () => {
    const cycles = cyclesComplets(episodesRegles(reglesJours.slice(0, 2)));
    expect(calculerTendances(cycles, journal)).toBeNull();
  });

  it('moyenne, variabilité et symptômes présents dans au moins la moitié des cycles', () => {
    const cycles = cyclesComplets(episodesRegles(reglesJours), new Set(['2026-10-25']));
    // durées 26, 28, 31 (et 16, exclu)
    const t = calculerTendances(cycles, journal);
    expect(t).toEqual({
      nbCycles: 3,
      dureeMoyenne: 28.3,
      dureeMediane: 28,
      variabilite: 5,
      plusCourt: 26,
      plusLong: 31,
      symptomesRecurrents: [
        { symptome: 'crampes', cycles: 2 },
        { symptome: 'fatigue', cycles: 2 },
      ],
    });
  });

  it('les cycles exclus ne comptent pas', () => {
    const cycles = cyclesComplets(episodesRegles(reglesJours), new Set(debuts.slice(1)));
    expect(calculerTendances(cycles, journal)).toBeNull();
    expect(ajouterJours('2026-08-01', 26)).toBe('2026-08-27');
  });
});
