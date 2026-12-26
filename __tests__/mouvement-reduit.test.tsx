import { screen } from '@testing-library/react-native';

import { predire } from '@/domain/cycle';
import { AnneauCycle } from '@/features/accueil/AnneauCycle';
import { AnneauTendances } from '@/features/tendances/AnneauTendances';
import i18n from '@/i18n';

import { rendre } from './outils/rendu';

jest.mock('react-native-reanimated', () => {
  const reel = jest.requireActual('react-native-reanimated');
  return { __esModule: true, ...reel, default: reel.default, useReducedMotion: () => true };
});

it('mouvement réduit : l’anneau s’affiche directement dans son état final', async () => {
  await i18n.changeLanguage('fr');
  const journal = ['2026-11-01', '2026-11-29'].map((date) => ({
    date,
    flux: 'moyen' as const,
    douleur: null,
    humeur: null,
    symptomes: [],
    note: null,
  }));
  const p = predire({ jours: journal, aujourdhui: '2026-12-05' });
  await rendre(<AnneauCycle prediction={p} jour="2026-12-05" hormonale={false} />);
  expect(screen.getByTestId('anneau').props.accessibilityLabel).toContain('Jour 7');
  expect(screen.getByTestId('anneau-pastille')).toHaveTextContent('7');
});

it('mouvement réduit : sans données, pas de balayage, le point de départ est déjà là', async () => {
  await i18n.changeLanguage('fr');
  await rendre(<AnneauCycle prediction={null} jour="2026-12-05" hormonale={false} />);
  expect(screen.queryByTestId('anneau-balayage')).toBeNull();
  expect(screen.getByTestId('anneau-depart')).toBeTruthy();
});

it('mouvement réduit : l’anneau des tendances est complet d’emblée', async () => {
  await i18n.changeLanguage('fr');
  await rendre(<AnneauTendances valeurs={{ cycle: 28, regles: 5, variation: 2, nbCycles: 3 }} />);
  expect(screen.getByTestId('part-regles')).toBeTruthy();
  expect(screen.getByTestId('bulle-cycle')).toHaveTextContent('28jours');
  expect(screen.getByText('Durée du cycle')).toBeTruthy();
});
