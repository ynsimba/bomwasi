import { fireEvent, screen } from '@testing-library/react-native';
import type { BottomTabBarProps } from 'expo-router/tabs';

import { BarreOnglets, ongletsPrincipaux } from '@/features/navigation/BarreOnglets';
import i18n from '@/i18n';

import { rendre } from './outils/rendu';

function proprietes(index: number, navigateToTab: jest.Mock): BottomTabBarProps {
  return {
    state: { index, routes: ongletsPrincipaux.map((name) => ({ key: `${name}-cle`, name })) },
    navigateToTab,
    insets: { top: 0, bottom: 0, left: 0, right: 0 },
  } as unknown as BottomTabBarProps;
}

describe('BarreOnglets', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('fr');
  });

  it('marque l’onglet actif (état, point) et navigue vers les autres', async () => {
    const naviguer = jest.fn();
    const noter = jest.fn();
    await rendre(<BarreOnglets {...proprietes(1, naviguer)} onNoter={noter} />);
    expect(screen.getByTestId('onglet-calendrier').props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId('onglet-aujourdhui').props.accessibilityState).toMatchObject({ selected: false });
    expect(screen.getByTestId('onglet-calendrier-point')).toBeTruthy();
    expect(screen.queryByTestId('onglet-moi-point')).toBeNull();
    expect(screen.getByTestId('onglet-pastille')).toBeTruthy();
    // Aujourd'hui porte l'anneau du logo, décoratif : l'onglet garde son nom (D84).
    expect(screen.getByTestId('onglet-aujourdhui-logo', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId('onglet-aujourdhui').props.accessibilityLabel).toBe('Aujourd’hui');

    await fireEvent.press(screen.getByTestId('onglet-calendrier'));
    expect(naviguer).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('onglet-moi'));
    expect(naviguer).toHaveBeenCalledWith('moi-cle');
    await fireEvent.press(screen.getByTestId('onglet-noter'));
    expect(noter).toHaveBeenCalled();
  });
});
