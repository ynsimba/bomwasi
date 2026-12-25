import { screen } from '@testing-library/react-native';

import { predire } from '@/domain/cycle';
import { AnneauCycle } from '@/features/accueil/AnneauCycle';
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
});
