import {
  cyclesComplets,
  ecartType,
  episodesRegles,
  estAtypique,
  margeFourchette,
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

  it('écart-type d’échantillon', () => {
    expect(ecartType([28, 28, 28])).toBe(0);
    expect(ecartType([26, 28, 30])).toBe(2);
    expect(() => ecartType([28])).toThrow(RangeError);
  });
});

describe('fourchette visant 90 % (D85)', () => {
  it('marge par défaut sous 3 cycles, puis intervalle de prédiction de Student', () => {
    expect(margeFourchette([])).toBe(7);
    expect(margeFourchette([28, 28])).toBe(7);
    // s plancher 1 : 2,92 × 1 × √(4/3) = 3,37 → 4
    expect(margeFourchette([28, 28, 28])).toBe(4);
    // 6 cycles très réguliers : 2,015 × 1 × √(7/6) = 2,18 → 3
    expect(margeFourchette([28, 29, 28, 29, 28, 29])).toBe(3);
    // cycles irréguliers : la fourchette s'élargit au lieu de mentir
    expect(margeFourchette([24, 35, 25, 32, 26])).toBe(12);
  });

  it('contient le cycle suivant au moins 9 fois sur 10 (simulation, cycles de loi normale)', () => {
    // Générateur pseudo-aléatoire déterministe (LCG) et loi normale par Box-Muller.
    let graine = 12345;
    const alea = () => {
      graine = (graine * 1103515245 + 12345) % 2147483648;
      return (graine + 0.5) / 2147483648;
    };
    const normale = (moyenne: number, sigma: number) => moyenne + sigma * Math.sqrt(-2 * Math.log(alea())) * Math.cos(2 * Math.PI * alea());
    for (const sigma of [1, 2, 3]) {
      for (const n of [3, 4, 6]) {
        let dedans = 0;
        const essais = 3000;
        for (let i = 0; i < essais; i += 1) {
          const durees = Array.from({ length: n + 1 }, () => Math.round(normale(29, sigma)));
          const passes = durees.slice(0, n);
          const suivant = durees[n] as number;
          if (Math.abs(suivant - Math.round(mediane(passes))) <= margeFourchette(passes)) dedans += 1;
        }
        expect(dedans / essais).toBeGreaterThanOrEqual(0.9);
      }
    }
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

  it('confiance moyenne avec 3 cycles réguliers, fourchette ± 4 (D85)', () => {
    const p = predire({ jours: trois, aujourdhui: '2026-12-10' });
    expect(p).toMatchObject({
      dernierDebut: '2026-11-24',
      jourCycle: 17,
      dureePrevue: 28,
      dureeRegles: 5,
      marge: 4,
      confiance: 'moyenne',
      prochainesReglesEstimees: '2026-12-22',
      prochainesRegles: { debut: '2026-12-18', fin: '2026-12-26' },
      ovulation: '2026-12-08',
      fertilite: { debut: '2026-11-29', fin: '2026-12-13' },
      reglesEnCours: false,
      retard: 0,
      nbCyclesUtilises: 3,
    });
  });

  it('confiance bonne avec 4 cycles et une fourchette de ± 4 jours au plus', () => {
    // durées 28, 29, 28, 29 → s plancher 1 → 2,353 × √1,25 = 2,63 → marge 3
    const jours = regles(['2026-08-01', '2026-08-29', '2026-09-27', '2026-10-25', '2026-11-23']);
    const p = predire({ jours, aujourdhui: '2026-11-24' });
    expect(p?.marge).toBe(3);
    expect(p?.confiance).toBe('bonne');
    expect(p?.reglesEnCours).toBe(true);
  });

  it('4 cycles mais fourchette large : confiance moyenne', () => {
    // durées 28, 30, 26, 28 → s 1,63 → 2,353 × 1,63 × √1,25 = 4,3 → marge 5
    const jours = regles(['2026-08-01', '2026-08-29', '2026-09-28', '2026-10-24', '2026-11-21']);
    const p = predire({ jours, aujourdhui: '2026-11-22' });
    expect(p?.marge).toBe(5);
    expect(p?.confiance).toBe('moyenne');
  });

  it('cycles irréguliers : durée médiane, fourchette élargie à 90 %', () => {
    const jours = regles(['2026-05-01', '2026-05-25', '2026-06-29', '2026-07-24', '2026-08-25', '2026-09-20']);
    // durées 24, 35, 25, 32, 26 → médiane 26, s 4,83 → 2,132 × 4,83 × √1,2 = 11,3 → marge 12
    const p = predire({ jours, aujourdhui: '2026-09-25' });
    expect(p?.confiance).toBe('moyenne');
    expect(p?.dureePrevue).toBe(26);
    expect(p?.marge).toBe(12);
  });

  it('2 cycles : durée médiane, mais marge par défaut et confiance faible', () => {
    const p = predire({ jours: regles(['2026-09-01', '2026-09-30', '2026-10-30']), aujourdhui: '2026-11-02' });
    expect(p).toMatchObject({ dureePrevue: 30, marge: 7, confiance: 'faible', nbCyclesUtilises: 2 });
  });

  it('confiance faible avec moins de 2 cycles : durée déclarée et ± 7 jours', () => {
    const p = predire({
      jours: regles(['2026-12-01'], 4),
      dureeCycleDeclaree: 30,
      dureeReglesDeclaree: 6,
      aujourdhui: '2026-12-05',
    });
    expect(p).toMatchObject({
      confiance: 'faible',
      marge: 7,
      dureePrevue: 30,
      dureeRegles: 6,
      prochainesRegles: { debut: '2026-12-24', fin: '2027-01-07' },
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
    // 1er novembre + 28 jours ± 7 : fin de fourchette le 6 décembre
    const a6 = predire({ jours, aujourdhui: '2026-12-12' });
    const a7 = predire({ jours, aujourdhui: '2026-12-13' });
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
    // Après la fin probable des règles en cours : plus estimées (ici déjà dans la période fertile élargie, D85).
    expect(natureJour('2026-12-26', vide, enCours)).not.toBe('regles_estimees');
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
