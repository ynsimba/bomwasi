import {
  cyclesComplets,
  ecartAbsoluMedian,
  episodesRegles,
  estAtypique,
  mediane,
  natureJour,
  predire,
  probabiliteGrossesseDuJour,
  proposerTestApresRetard,
} from '@/domain/cycle';
import { ajouterJours, type DateCivile } from '@/domain/dates';
import type { Flux } from '@/domain/types';

/** Jours de règles de `duree` jours à partir de chaque début. */
function regles(debuts: DateCivile[], duree = 5, flux: Flux = 'moyen') {
  return debuts.flatMap((d) => Array.from({ length: duree }, (_, i) => ({ date: ajouterJours(d, i), flux })));
}

describe('statistiques', () => {
  it('médiane paire, impaire et liste vide', () => {
    expect(mediane([3, 1, 2])).toBe(2);
    expect(mediane([4, 1, 3, 2])).toBe(2.5);
    expect(() => mediane([])).toThrow(RangeError);
  });

  it('écart absolu médian', () => {
    expect(ecartAbsoluMedian([28, 28, 28])).toBe(0);
    expect(ecartAbsoluMedian([26, 28, 33])).toBe(2);
  });
});

describe('épisodes de règles', () => {
  it('ignore le spotting et regroupe les jours proches', () => {
    const ep = episodesRegles([
      { date: '2026-12-04', flux: 'leger' },
      { date: '2026-12-01', flux: 'abondant' },
      { date: '2026-12-02', flux: 'moyen' },
      { date: '2026-12-02', flux: 'moyen' },
      { date: '2026-12-07', flux: 'indetermine' },
      { date: '2026-12-12', flux: 'leger' },
      { date: '2026-12-20', flux: 'spotting' },
      { date: '2026-12-21', flux: null },
    ]);
    expect(ep).toEqual([
      { debut: '2026-12-01', fin: '2026-12-07' },
      { debut: '2026-12-12', fin: '2026-12-12' },
    ]);
  });

  it('le spotting seul ne démarre pas un cycle', () => {
    expect(episodesRegles([{ date: '2026-12-01', flux: 'spotting' }])).toEqual([]);
  });
});

describe('cycles complets', () => {
  it('calcule durée, fin et signale les cycles atypiques', () => {
    const ep = episodesRegles(regles(['2026-09-01', '2026-09-11', '2026-10-09']));
    const cycles = cyclesComplets(ep, new Set(['2026-09-01']));
    expect(cycles).toEqual([
      { debut: '2026-09-01', fin: '2026-09-10', duree: 10, atypique: true, exclu: true },
      { debut: '2026-09-11', fin: '2026-10-08', duree: 28, atypique: false, exclu: false },
    ]);
    expect(cyclesComplets(ep)[0]?.exclu).toBe(false);
  });

  it('bornes 21 et 45 jours', () => {
    expect(estAtypique(20)).toBe(true);
    expect(estAtypique(21)).toBe(false);
    expect(estAtypique(45)).toBe(false);
    expect(estAtypique(46)).toBe(true);
  });
});

describe('prédiction', () => {
  const trois = regles(['2026-09-01', '2026-09-29', '2026-10-27', '2026-11-24']);

  it('null sans règles notées', () => {
    expect(predire({ jours: [], aujourdhui: '2026-12-10' })).toBeNull();
  });

  it('confiance moyenne avec 3 cycles réguliers, fourchette ± 2', () => {
    const p = predire({ jours: trois, aujourdhui: '2026-12-10' });
    expect(p).toMatchObject({
      dernierDebut: '2026-11-24',
      jourCycle: 17,
      dureePrevue: 28,
      dureeRegles: 5,
      marge: 2,
      confiance: 'moyenne',
      prochainesReglesEstimees: '2026-12-22',
      prochainesRegles: { debut: '2026-12-20', fin: '2026-12-24' },
      ovulation: '2026-12-08',
      fertilite: { debut: '2026-12-01', fin: '2026-12-11' },
      reglesEnCours: false,
      retard: 0,
      nbCyclesUtilises: 3,
    });
  });

  it('confiance bonne avec 4 cycles et une étendue de 7 jours au plus', () => {
    const jours = regles(['2026-08-01', '2026-08-29', '2026-09-28', '2026-10-24', '2026-11-21']);
    const p = predire({ jours, aujourdhui: '2026-11-22' });
    expect(p?.confiance).toBe('bonne');
    expect(p?.reglesEnCours).toBe(true);
  });

  it('confiance moyenne si l’étendue dépasse 7 jours, marge = écart absolu médian', () => {
    const jours = regles(['2026-05-01', '2026-05-25', '2026-06-29', '2026-07-24', '2026-08-25', '2026-09-20']);
    // durées 24, 35, 25, 32, 26 → médiane 26, écart médian 2 → marge 2
    const p = predire({ jours, aujourdhui: '2026-09-25' });
    expect(p?.confiance).toBe('moyenne');
    expect(p?.dureePrevue).toBe(26);
    expect(p?.marge).toBe(2);
  });

  it('marge élargie quand l’écart médian dépasse 2', () => {
    const jours = regles(['2026-01-01', '2026-01-23', '2026-02-27', '2026-03-24', '2026-05-01']);
    // durées 22, 35, 25, 38 → médiane 30, écarts 8, 5, 5, 8 → 6,5 → marge 7
    expect(predire({ jours, aujourdhui: '2026-05-02' })?.marge).toBe(7);
  });

  it('confiance faible avec moins de 2 cycles : durée déclarée et ± 4 jours', () => {
    const p = predire({
      jours: regles(['2026-12-01'], 4),
      dureeCycleDeclaree: 30,
      dureeReglesDeclaree: 6,
      aujourdhui: '2026-12-05',
    });
    expect(p).toMatchObject({
      confiance: 'faible',
      marge: 4,
      dureePrevue: 30,
      dureeRegles: 6,
      prochainesRegles: { debut: '2026-12-27', fin: '2027-01-04' },
    });
  });

  it('valeurs par défaut 28 et 5 sans déclaration', () => {
    const p = predire({ jours: regles(['2026-12-01'], 3), aujourdhui: '2026-12-02' });
    expect(p?.dureePrevue).toBe(28);
    expect(p?.dureeRegles).toBe(5);
  });

  it('exclut les cycles confirmés comme atypiques', () => {
    const jours = regles(['2026-09-01', '2026-09-11', '2026-10-09', '2026-11-06']);
    const avec = predire({ jours, aujourdhui: '2026-11-10' });
    const sans = predire({ jours, exclusions: new Set(['2026-09-01']), aujourdhui: '2026-11-10' });
    expect(avec?.nbCyclesUtilises).toBe(3);
    expect(sans?.nbCyclesUtilises).toBe(2);
    expect(sans?.dureePrevue).toBe(28);
  });

  it('méthode hormonale : ni ovulation ni fertilité', () => {
    const p = predire({ jours: trois, hormonale: true, aujourdhui: '2026-12-10' });
    expect(p?.ovulation).toBeNull();
    expect(p?.fertilite).toBeNull();
  });

  it('retard compté après la fin de la fourchette et test proposé à 7 jours', () => {
    const jours = regles(['2026-11-01']);
    const a6 = predire({ jours, aujourdhui: '2026-12-09' });
    const a7 = predire({ jours, aujourdhui: '2026-12-10' });
    expect(a6?.retard).toBe(6);
    expect(proposerTestApresRetard(a6)).toBe(false);
    expect(a7?.retard).toBe(7);
    expect(proposerTestApresRetard(a7)).toBe(true);
    expect(proposerTestApresRetard(null)).toBe(false);
  });
});

describe('nature des jours', () => {
  const jours = regles(['2026-09-01', '2026-09-29', '2026-10-27', '2026-11-24']);
  const p = predire({ jours, aujourdhui: '2026-12-10' });
  const journal = new Map<DateCivile, Flux | null>([
    ['2026-11-24', 'abondant'],
    ['2026-12-03', 'spotting'],
    ['2026-12-04', null],
  ]);

  it('distingue réel et estimé', () => {
    expect(natureJour('2026-11-24', journal, p)).toBe('regles');
    expect(natureJour('2026-12-03', journal, p)).toBe('spotting');
    expect(natureJour('2026-12-04', journal, p)).toBe('fertile_estimee');
    expect(natureJour('2026-12-22', journal, p)).toBe('regles_estimees');
    expect(natureJour('2026-12-26', journal, p)).toBe('regles_estimees');
    expect(natureJour('2026-12-27', journal, p)).toBe('autre');
    expect(natureJour('2026-12-15', journal, p)).toBe('autre');
    expect(natureJour('2026-12-15', journal, null)).toBe('autre');
  });

  it('fin probable des règles en cours, dans le futur seulement', () => {
    const enCours = predire({ jours: [...regles(['2026-11-24'], 5), ...regles(['2026-12-22'], 2)], aujourdhui: '2026-12-23' });
    const vide = new Map<DateCivile, Flux | null>();
    expect(enCours?.reglesEnCours).toBe(true);
    expect(natureJour('2026-12-24', vide, enCours)).toBe('regles_estimees');
    expect(natureJour('2026-12-23', vide, enCours)).toBe('autre');
    expect(natureJour('2026-12-26', vide, enCours)).toBe('autre');
  });

  it('sans fertilité affichée sous méthode hormonale', () => {
    const h = predire({ jours, hormonale: true, aujourdhui: '2026-12-10' });
    expect(natureJour('2026-12-05', new Map(), h)).toBe('autre');
    expect(probabiliteGrossesseDuJour('2026-12-05', h)).toBeNull();
  });

  it('message du jour : plus élevée dans la période fertile estimée, moins élevée ailleurs, rien sans estimation (D83)', () => {
    const f = p?.fertilite;
    if (!f) throw new Error('fertilité attendue');
    expect(probabiliteGrossesseDuJour(f.debut, p)).toBe('plus_elevee');
    expect(probabiliteGrossesseDuJour(f.fin, p)).toBe('plus_elevee');
    expect(probabiliteGrossesseDuJour(ajouterJours(f.debut, -1), p)).toBe('moins_elevee');
    expect(probabiliteGrossesseDuJour(ajouterJours(f.fin, 1), p)).toBe('moins_elevee');
    expect(probabiliteGrossesseDuJour('2026-12-10', null)).toBeNull();
  });
});
