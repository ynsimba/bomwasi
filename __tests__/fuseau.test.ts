/**
 * Changement de fuseau (SPEC §12). Jest copie `process.env` dans chaque fichier : changer TZ
 * ici n'aurait aucun effet. Ces tests s'exécutent donc dans le fuseau du processus, et
 * `npm run test:fuseaux` les relance sous six fuseaux réels (dont deux avec heure d'été).
 */
import { predire } from '@/domain/cycle';
import { ajouterJours, depuisDateLocale, ecartJours, versDateLocale, type DateCivile } from '@/domain/dates';
import { aHeure } from '@/domain/rappels';
import type { Flux } from '@/domain/types';
import { heuresEcoulees, instantRapport, rappelsUrgence } from '@/domain/urgence';

const fuseau = Intl.DateTimeFormat().resolvedOptions().timeZone;
const regles = (debuts: DateCivile[]) =>
  debuts.flatMap((d) => Array.from({ length: 4 }, (_, i) => ({ date: ajouterJours(d, i), flux: 'moyen' as Flux })));

describe(`fuseau ${fuseau}`, () => {
  it('les dates civiles ne glissent jamais', () => {
    expect(depuisDateLocale(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
    expect(depuisDateLocale(new Date(2027, 0, 1, 0, 0))).toBe('2027-01-01');
    for (const d of ['2026-03-08', '2026-03-29', '2026-10-25', '2026-11-01', '2028-02-29']) {
      expect(depuisDateLocale(versDateLocale(d))).toBe(d);
    }
    expect(ajouterJours('2026-03-28', 2)).toBe('2026-03-30');
    expect(ecartJours('2026-03-01', '2026-04-01')).toBe(31);
    expect(ecartJours('2026-10-01', '2026-11-01')).toBe(31);
  });

  it('la prédiction ne dépend pas du fuseau (mêmes valeurs partout)', () => {
    const p = predire({ jours: regles(['2026-09-01', '2026-09-29', '2026-10-27', '2026-11-24']), aujourdhui: '2026-12-10' })!;
    expect(p.prochainesRegles).toEqual({ debut: '2026-12-20', fin: '2026-12-24' });
    expect(p.jourCycle).toBe(17);
  });

  it('les heures écoulées depuis un rapport sont des heures réelles', () => {
    const rapport = { date: '2026-12-01', heure: '22:00' };
    const plus = (h: number) => new Date(instantRapport(rapport).getTime() + h * 3_600_000);
    expect(heuresEcoulees(rapport, plus(71.99))).toBeCloseTo(71.99);
    expect(heuresEcoulees(rapport, plus(120))).toBeCloseTo(120);
  });

  it('le rappel quotidien garde son heure locale', () => {
    for (const d of ['2026-03-07', '2026-03-09', '2026-03-28', '2026-03-30', '2026-10-24', '2026-10-26']) {
      expect(aHeure(d, '20:00').getHours()).toBe(20);
    }
  });

  (fuseau === 'Europe/Paris' ? it : it.skip)('Europe/Paris, nuit du 29 mars 2026 : une heure saute', () => {
    const rapport = { date: '2026-03-29', heure: '01:00' };
    // 01:00 → 05:00 locales = 3 heures réelles (02:00 devient 03:00).
    expect(heuresEcoulees(rapport, new Date(2026, 2, 29, 5, 0))).toBe(3);
    const points = rappelsUrgence({ ...rapport, priseUrgence: null }, new Date(2026, 2, 29, 1, 30)).filter((r) => r.type === 'point');
    // Pause de nuit jusqu'à 7 h, puis 01:00 + 6 h réelles = 08:00 locales, puis toutes les 2 h réelles.
    expect(points[0]?.quand).toEqual(new Date(2026, 2, 29, 7, 0));
    expect(points[1]?.quand).toEqual(new Date(2026, 2, 29, 8, 0));
    expect((points[2]!.quand.getTime() - points[1]!.quand.getTime()) / 3_600_000).toBe(2);
  });

  (fuseau === 'America/New_York' ? it : it.skip)('America/New_York, retour à l’heure d’hiver le 1er novembre 2026', () => {
    const rapport = { date: '2026-11-01', heure: '00:00' };
    // 00:00 → 04:00 locales = 5 heures réelles (01:00 se répète).
    expect(heuresEcoulees(rapport, new Date(2026, 10, 1, 4, 0))).toBe(5);
  });
});
