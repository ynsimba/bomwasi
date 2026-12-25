import { act, fireEvent, screen } from '@testing-library/react-native';

import { predire } from '@/domain/cycle';
import { ajouterJours, type DateCivile } from '@/domain/dates';
import type { Flux, JourJournal } from '@/domain/types';
import { FleuveCycle } from '@/features/fleuve/FleuveCycle';
import {
  cheminComplet,
  fenetreFleuve,
  joursFleuve,
  largeurFleuve,
  LARGEUR_JOUR,
  longueurApprochee,
  MARGE_X,
  troncons,
  zoneProchainesRegles,
} from '@/features/fleuve/geometrie';
import { resumeFleuve } from '@/features/fleuve/resume';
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

describe('géométrie du fleuve', () => {
  const p = predire({ jours: historique, aujourdhui: '2026-12-10' });

  it('fenêtre : du début du cycle à après la fourchette', () => {
    expect(fenetreFleuve(p, '2026-12-10')).toEqual({ debut: '2026-11-22', fin: '2026-12-27' });
    expect(fenetreFleuve(null, '2026-12-10')).toEqual({ debut: '2026-11-26', fin: '2026-12-24' });
    // Retard : la fenêtre s'étend jusqu'à 7 jours après aujourd'hui.
    expect(fenetreFleuve(p, '2027-01-10').fin).toBe('2027-01-17');
  });

  it('un point par jour, 48 px d’écart, futur distingué', () => {
    const f = fenetreFleuve(p, '2026-12-10');
    const jours = joursFleuve(f, new Map(historique.map((j) => [j.date, j.flux])), p, '2026-12-10');
    expect(jours).toHaveLength(36);
    expect(jours[1]!.x - jours[0]!.x).toBe(LARGEUR_JOUR);
    expect(jours[0]!.x).toBe(MARGE_X);
    expect(jours.find((j) => j.date === '2026-11-24')?.nature).toBe('regles');
    expect(jours.find((j) => j.date === '2026-12-11')?.futur).toBe(true);
    expect(largeurFleuve(jours.length)).toBe(MARGE_X * 2 + 35 * LARGEUR_JOUR);
    expect(largeurFleuve(0)).toBe(MARGE_X * 2);

    const parties = troncons(jours);
    expect(parties.map((x) => x.nature)).toEqual([
      'autre',
      'regles',
      'autre',
      'fertile_estimee',
      'fertile_estimee',
      'autre',
      'regles_estimees',
    ]);
    expect(parties[3]!.futur).toBe(false);
    expect(parties[4]!.futur).toBe(true);
    expect(cheminComplet(jours).startsWith(`M ${MARGE_X}`)).toBe(true);
    expect(cheminComplet([])).toBe('');
    expect(longueurApprochee(jours)).toBeGreaterThan(35 * LARGEUR_JOUR);
  });

  it('zone des prochaines règles sur toute la fourchette', () => {
    const f = fenetreFleuve(p, '2026-12-10');
    const zone = zoneProchainesRegles(p, f)!;
    expect(zone.x2 - zone.x1).toBe(5 * LARGEUR_JOUR);
    expect(zoneProchainesRegles(null, f)).toBeNull();
  });
});

describe('résumé', () => {
  it('aucune donnée', () => {
    expect(resumeFleuve(t, null, false).titre).toBe('Ton fleuve commence ici');
  });

  it('fourchette et fiabilité moyenne', () => {
    const r = resumeFleuve(t, predire({ jours: historique, aujourdhui: '2026-12-10' }), false);
    expect(r).toEqual({
      titre: 'Jour 17',
      detail: 'Règles attendues entre le 20 décembre et le 24 décembre',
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
    const r = resumeFleuve(t, predire({ jours: historique, aujourdhui: '2026-12-26' }), false);
    expect(r).toMatchObject({ detail: 'Tes règles ont 2 jours de retard sur la fourchette prévue.', tonDetail: 'indigo' });
    const un = resumeFleuve(t, predire({ jours: historique, aujourdhui: '2026-12-25' }), false);
    expect(un.detail).toBe('Tes règles ont 1 jour de retard sur la fourchette prévue.');
  });
});

describe('composant FleuveCycle', () => {
  const props = {
    journal: historique,
    jour: '2026-12-10',
    hormonale: false,
    onde: 0,
  };

  it('résumé textuel et navigation jour par jour au lecteur d’écran', async () => {
    const choisir = jest.fn();
    const p = predire({ jours: historique, aujourdhui: '2026-12-10' });
    await rendre(<FleuveCycle {...props} prediction={p} onChoisirJour={choisir} />);
    const fleuve = screen.getByTestId('fleuve');
    expect(fleuve.props.accessibilityLabel).toBe('Jour 17. Règles attendues entre le 20 décembre et le 24 décembre');
    expect(fleuve.props.accessibilityValue.text).toBe('jeudi 10 décembre : période fertile estimée');

    await act(async () => fleuve.props.onAccessibilityAction({ nativeEvent: { actionName: 'decrement' } }));
    expect(screen.getByTestId('fleuve').props.accessibilityValue.text).toBe('mercredi 9 décembre : période fertile estimée');
    await act(async () => fleuve.props.onAccessibilityAction({ nativeEvent: { actionName: 'activate' } }));
    expect(choisir).toHaveBeenCalledWith('2026-12-09');

    // Pas de saisie dans le futur.
    for (let i = 0; i < 3; i += 1) {
      await act(async () => screen.getByTestId('fleuve').props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } }));
    }
    await act(async () => screen.getByTestId('fleuve').props.onAccessibilityAction({ nativeEvent: { actionName: 'activate' } }));
    expect(choisir).toHaveBeenCalledTimes(1);
  });

  it('ne sort pas de la fenêtre affichée', async () => {
    await rendre(<FleuveCycle {...props} journal={[]} prediction={null} onChoisirJour={jest.fn()} />);
    const fleuve = screen.getByTestId('fleuve');
    for (let i = 0; i < 20; i += 1) {
      await act(async () => screen.getByTestId('fleuve').props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } }));
    }
    expect(screen.getByTestId('fleuve').props.accessibilityValue.text).toBe('jeudi 24 décembre : rien de noté');
    expect(fleuve.props.accessibilityLabel).toContain('Ton fleuve commence ici');
  });

  it('onde après un enregistrement, mise en page mesurée', async () => {
    const p = predire({ jours: historique, aujourdhui: '2026-12-10' });
    const vue = await rendre(<FleuveCycle {...props} prediction={p} onChoisirJour={jest.fn()} />);
    await fireEvent(screen.getByTestId('fleuve'), 'layout', { nativeEvent: { layout: { width: 360, height: 120 } } });
    await vue.rerender(<FleuveCycle {...props} prediction={p} onde={1} onChoisirJour={jest.fn()} />);
    expect(screen.getByText('17', { includeHiddenElements: true })).toBeTruthy();
  });
});
