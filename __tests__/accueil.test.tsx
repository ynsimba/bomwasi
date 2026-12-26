import { fireEvent, screen } from '@testing-library/react-native';

import { predire } from '@/domain/cycle';
import { ajouterJours, type DateCivile } from '@/domain/dates';
import type { Flux, JourJournal } from '@/domain/types';
import type { NatureJour } from '@/domain/cycle';
import { AnneauCycle } from '@/features/accueil/AnneauCycle';
import { anglesPlage, centreAnneau, cheminArc, cleSalutation, segmentsAnneau } from '@/features/accueil/anneau';
import { BandeSemaine } from '@/features/accueil/BandeSemaine';
import { resumeFleuve } from '@/features/fleuve/resume';
import { AnneauTendances, partsTendances } from '@/features/tendances/AnneauTendances';
import i18n from '@/i18n';

import { rendre } from './outils/rendu';

const t = i18n.t.bind(i18n);
const jour = (date: DateCivile, flux: Flux | null = 'moyen'): JourJournal => ({
  date,
  flux,
  douleur: null,
  humeur: null,
  symptomes: [],
  note: null,
});
const regles = (debuts: DateCivile[]) => debuts.flatMap((d) => [0, 1, 2, 3, 4].map((i) => jour(ajouterJours(d, i))));
const historique = regles(['2026-09-01', '2026-09-29', '2026-10-27', '2026-11-24']);

beforeAll(async () => {
  await i18n.changeLanguage('fr');
});

describe('géométrie de l’anneau', () => {
  const p = predire({ jours: historique, aujourdhui: '2026-12-10' })!;

  it('segments : règles, fertilité autour du jour 17, fourchette des règles suivantes en fin de tour', () => {
    const s = segmentsAnneau(p);
    expect(s.total).toBe(28);
    expect(s.regles).toEqual({ debut: 1, fin: 5 });
    expect(s.fertilite!.debut).toBeLessThanOrEqual(17);
    expect(s.fertilite!.fin).toBeGreaterThanOrEqual(17);
    expect(s.reglesEstimees).toEqual({ debut: 25, fin: 28 });
    expect(s.aujourdhui).toBe(17);
  });

  it('règles en cours : toujours visibles, jamais cachées par la période fertile élargie (D86)', () => {
    // Une seule date de règles : marge de ± 7 jours, la fertilité estimée commencerait au jour 3.
    const debut = predire({ jours: regles(['2026-12-20']), aujourdhui: '2026-12-21' })!;
    expect(debut.reglesEnCours).toBe(true);
    expect(debut.fertilite!.debut).toBe('2026-12-22');
    const s = segmentsAnneau(debut);
    expect(s.regles).toEqual({ debut: 1, fin: 5 });
    expect(s.fertilite!.debut).toBe(6);
    // Règles plus longues que prévu : l'arc va jusqu'au dernier jour noté.
    const longues = [0, 1, 2, 3, 4, 5, 6].map((i) => jour(ajouterJours('2026-12-20', i)));
    const p7 = predire({ jours: longues, aujourdhui: '2026-12-26' })!;
    expect(p7.reglesEnCours).toBe(true);
    expect(segmentsAnneau(p7).regles).toEqual({ debut: 1, fin: 7 });
    expect(segmentsAnneau(p7).fertilite!.debut).toBe(8);
  });

  it('règles estimées en fin de tour, même pendant les règles en cours, sans chevauchement (D88)', () => {
    // 20 décembre + 28 jours ± 7 : règles estimées dès le 10 janvier (jour 22) ; la fertilité estimée, plus longue, s'arrête au jour 21.
    const p = predire({ jours: regles(['2026-12-20']), aujourdhui: '2026-12-21' })!;
    const s = segmentsAnneau(p);
    expect(s.reglesEstimees).toEqual({ debut: 22, fin: 28 });
    expect(s.fertilite).toEqual({ debut: 6, fin: 21 });
  });

  it('méthode hormonale : aucune fertilité ; retard : le tour s’allonge', () => {
    const h = predire({ jours: historique, hormonale: true, aujourdhui: '2026-12-10' })!;
    expect(segmentsAnneau(h).fertilite).toBeNull();
    const r = segmentsAnneau(predire({ jours: historique, aujourdhui: '2026-12-28' })!);
    expect(r.total).toBe(35);
    expect(r.reglesEstimees).toBeNull();
  });

  it('centre : toujours une fourchette, jamais une date unique', () => {
    expect(centreAnneau(null, '2026-12-10')).toEqual({ type: 'vide' });
    expect(centreAnneau(p, '2026-12-10')).toEqual({ type: 'dans', min: 8, max: 16 });
    expect(centreAnneau(predire({ jours: historique, aujourdhui: '2026-12-21' }), '2026-12-21')).toEqual({ type: 'dici', max: 5 });
    expect(centreAnneau(predire({ jours: historique, aujourdhui: '2026-12-28' }), '2026-12-28')).toEqual({ type: 'retard', jours: 2 });
    expect(centreAnneau(predire({ jours: historique, aujourdhui: '2026-11-25' }), '2026-11-25')).toEqual({ type: 'enCours', jours: 2 });
  });

  it('arcs : bouts droits séparés par un petit espace, plage trop courte réduite à un point (D89)', () => {
    const [a, b] = anglesPlage({ debut: 1, fin: 5 }, 28, 100, 4);
    // 4 dp sur un rayon de 100 : 2 dp de chaque côté, soit environ 1,15°.
    expect(a).toBeCloseTo(1.146, 2);
    expect(b).toBeCloseTo((5 / 28) * 360 - 1.146, 2);
    const [c, d] = anglesPlage({ debut: 1, fin: 1 }, 28, 100, 40);
    expect(c).toBe(d);
    expect(cheminArc(100, 50, 0, 360)).toMatch(/^M 100\.00 50\.00 A 50\.00 50\.00 0 1 1 /);
    expect(cheminArc(100, 50, 0, 90)).toContain(' 0 0 1 150.00 100.00');
  });

  it('salutation selon l’heure', () => {
    expect(cleSalutation(new Date(2026, 11, 25, 9))).toBe('bonjour');
    expect(cleSalutation(new Date(2026, 11, 25, 19))).toBe('bonsoir');
  });

  it('tendances : parts proportionnelles, chacune visible', () => {
    const parts = partsTendances({ cycle: 28, regles: 5, variation: 0, nbCycles: 3 });
    expect(parts.map((x) => x.cle)).toEqual(['regles', 'cycle']);
    expect(parts.at(-1)!.fin).toBeCloseTo(360);
    const serre = partsTendances({ cycle: 28, regles: 5, variation: 1, nbCycles: 3 });
    expect(serre[1]!.fin - serre[1]!.debut).toBeGreaterThanOrEqual(47.9);
  });
});

describe('résumé', () => {
  it('aucune donnée', () => {
    expect(resumeFleuve(t, null, false).titre).toBe('Ton cycle commence ici');
  });

  it('fourchette et fiabilité moyenne', () => {
    const r = resumeFleuve(t, predire({ jours: historique, aujourdhui: '2026-12-10' }), false);
    expect(r).toEqual({
      titre: 'Jour 17',
      detail: 'Règles attendues entre le 18 décembre et le 26 décembre',
      tonDetail: 'encre',
      fiabilite: 'Estimation moyenne, d’après 3 cycles.',
    });
  });

  it('un seul cycle : fiabilité faible', () => {
    const r = resumeFleuve(t, predire({ jours: regles(['2026-12-01']), aujourdhui: '2026-12-10' }), false);
    expect(r.fiabilite).toBe('Estimation peu sûre : il faut encore quelques cycles notés.');
  });

  it('fiabilité bonne et méthode hormonale', () => {
    const jours = regles(['2026-08-01', '2026-08-29', '2026-09-26', '2026-10-24', '2026-11-21']);
    const r = resumeFleuve(t, predire({ jours, hormonale: true, aujourdhui: '2026-12-01' }), true);
    expect(r.fiabilite).toBe(
      'Estimation fiable, d’après 4 cycles. Avec ta méthode hormonale, aucune période fertile n’est affichée.',
    );
  });

  it('règles en cours', () => {
    expect(resumeFleuve(t, predire({ jours: historique, aujourdhui: '2026-11-25' }), false).detail).toBe('Règles en cours');
  });

  it('retard en indigo, jamais en rouge', () => {
    const r = resumeFleuve(t, predire({ jours: historique, aujourdhui: '2026-12-28' }), false);
    expect(r).toMatchObject({ detail: 'Tes règles ont 2 jours de retard sur la fourchette prévue.', tonDetail: 'indigo' });
    const un = resumeFleuve(t, predire({ jours: historique, aujourdhui: '2026-12-27' }), false);
    expect(un.detail).toBe('Tes règles ont 1 jour de retard sur la fourchette prévue.');
  });
});

describe('composant AnneauCycle', () => {
  it('résumé au lecteur d’écran, fourchette au centre, pastille du jour', async () => {
    const p = predire({ jours: historique, aujourdhui: '2026-12-10' });
    await rendre(<AnneauCycle prediction={p} jour="2026-12-10" hormonale={false} />);
    expect(screen.getByTestId('anneau').props.accessibilityLabel).toBe(
      'Jour 17. Règles attendues entre le 18 décembre et le 26 décembre. Estimation moyenne, d’après 3 cycles.',
    );
    expect(screen.getByText('Prochaines règles dans')).toBeTruthy();
    expect(screen.getByTestId('anneau-valeur')).toHaveTextContent('8–16');
    expect(screen.getByText('Estimation moyenne')).toBeTruthy();
    expect(screen.getByTestId('anneau-pastille')).toHaveTextContent('17');
    expect(screen.getByTestId('anneau-fertile')).toBeTruthy();
    expect(screen.getByTestId('anneau-estimees')).toBeTruthy();
  });

  it('peu de données : pastille « Estimation », niveau de confiance lu en entier (D87)', async () => {
    const p = predire({ jours: regles(['2026-12-01']), aujourdhui: '2026-12-10' });
    await rendre(<AnneauCycle prediction={p} jour="2026-12-10" hormonale={false} />);
    expect(screen.getByText('Estimation')).toBeTruthy();
    expect(screen.queryByText('Estimation peu sûre')).toBeNull();
    expect(screen.getByTestId('anneau').props.accessibilityLabel).toContain('Estimation peu sûre : il faut encore quelques cycles notés.');
  });

  it('méthode hormonale : ni fertilité ni ovulation, et l’écran le dit', async () => {
    const p = predire({ jours: historique, hormonale: true, aujourdhui: '2026-12-10' });
    await rendre(<AnneauCycle prediction={p} jour="2026-12-10" hormonale />);
    expect(screen.queryByTestId('anneau-fertile')).toBeNull();
    expect(screen.getByText('Avec ta méthode hormonale, aucune période fertile n’est affichée.')).toBeTruthy();
  });

  it('aucune donnée, retard, règles en cours', async () => {
    const vide = await rendre(<AnneauCycle prediction={null} jour="2026-12-10" hormonale={false} />);
    expect(screen.getByText('Ton cycle commence ici')).toBeTruthy();
    expect(screen.queryByTestId('anneau-pastille')).toBeNull();
    // Sans données : balayage du tour puis point de départ à midi.
    expect(screen.getByTestId('anneau-balayage')).toBeTruthy();
    expect(screen.getByTestId('anneau-depart')).toBeTruthy();
    await vide.unmount();

    const retard = await rendre(
      <AnneauCycle prediction={predire({ jours: historique, aujourdhui: '2026-12-28' })} jour="2026-12-28" hormonale={false} />,
    );
    expect(screen.getByText('Retard sur la fourchette')).toBeTruthy();
    expect(screen.getByTestId('anneau-valeur')).toHaveTextContent('2');
    await retard.unmount();

    await rendre(<AnneauCycle prediction={predire({ jours: historique, aujourdhui: '2026-11-25' })} jour="2026-11-25" hormonale={false} />);
    expect(screen.getByText('Règles en cours depuis')).toBeTruthy();
    expect(screen.getByTestId('anneau-estimees')).toBeTruthy();
    expect(screen.getByTestId('anneau').props.accessibilityLabel).toBe(
      'Jour 2. Règles en cours. Règles suivantes attendues entre le 18 décembre et le 26 décembre. Estimation moyenne, d’après 3 cycles.',
    );
  });
});

describe('composant BandeSemaine', () => {
  it('sept jours, aujourd’hui mis en avant, jours notés cochés, futur non saisissable', async () => {
    const choisir = jest.fn();
    await rendre(<BandeSemaine jour="2026-12-10" aUneNote={(d) => d === '2026-12-09'} onChoisir={choisir} />);
    expect(screen.getByTestId('semaine-2026-12-07')).toBeTruthy();
    expect(screen.getByTestId('semaine-2026-12-13')).toBeTruthy();
    expect(screen.getByTestId('semaine-2026-12-10').props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId('semaine-note-2026-12-09')).toBeTruthy();
    expect(screen.getByTestId('semaine-2026-12-09').props.accessibilityLabel).toBe('mercredi 9 décembre, note enregistrée');
    await fireEvent.press(screen.getByTestId('semaine-2026-12-09'));
    expect(choisir).toHaveBeenCalledWith('2026-12-09');
    await fireEvent.press(screen.getByTestId('semaine-2026-12-11'));
    expect(choisir).toHaveBeenCalledTimes(1);
  });

  it('chaque jour annonce sa nature dans le cycle', async () => {
    const natures: Record<string, NatureJour> = { '2026-12-08': 'regles', '2026-12-12': 'regles_estimees', '2026-12-13': 'fertile_estimee' };
    await rendre(
      <BandeSemaine
        jour="2026-12-10"
        aUneNote={(d) => d === '2026-12-08'}
        natureDe={(d) => natures[d] ?? 'autre'}
        onChoisir={jest.fn()}
      />,
    );
    // Jour de règles noté : la nature suffit, sans « note enregistrée » en double.
    expect(screen.getByTestId('semaine-2026-12-08').props.accessibilityLabel).toBe('mardi 8 décembre, règles notées');
    expect(screen.getByTestId('semaine-2026-12-12').props.accessibilityLabel).toBe('samedi 12 décembre, règles estimées');
    expect(screen.getByTestId('semaine-2026-12-10').props.accessibilityLabel).toBe("jeudi 10 décembre, aujourd'hui");
  });
});

describe('composant AnneauTendances', () => {
  it('bulles de valeurs et résumé lisible', async () => {
    await rendre(<AnneauTendances valeurs={{ cycle: 29, regles: 5, variation: 4, nbCycles: 3 }} />);
    expect(screen.getByTestId('anneau-tendances').props.accessibilityLabel).toBe(
      'Cycle médian : 29 jours. Règles : 5 jours. Variation : 4 jours. Sur 3 cycles.',
    );
    expect(screen.getByTestId('bulle-cycle')).toHaveTextContent('29jours');
    expect(screen.getByTestId('bulle-regles')).toHaveTextContent('5jours');
    expect(screen.getByText('Sur 3 cycles')).toBeTruthy();
  });
});
