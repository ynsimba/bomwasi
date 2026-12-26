import { fireEvent, screen } from '@testing-library/react-native';

import { ListeDeroulante } from '@/ui';

import { rendre } from './outils/rendu';

const options = [
  { valeur: 'a', libelle: 'Alpha', testID: 'opt-a' },
  { valeur: 'b', libelle: 'Bêta', testID: 'opt-b' },
];

describe('ListeDeroulante', () => {
  it('choix unique : s’ouvre, choisit puis se referme', async () => {
    const choisir = jest.fn();
    await rendre(<ListeDeroulante testID="l" libelle="Lettre" options={options} selection={[]} onChoisir={choisir} />);
    expect(screen.getByTestId('l').props.accessibilityLabel).toBe('Lettre, Choisir');
    expect(screen.getByTestId('l').props.accessibilityState).toMatchObject({ expanded: false });
    expect(screen.queryByTestId('opt-a')).toBeNull();
    await fireEvent.press(screen.getByTestId('l'));
    expect(screen.getByTestId('l').props.accessibilityState).toMatchObject({ expanded: true });
    await fireEvent.press(screen.getByTestId('opt-b'));
    expect(choisir).toHaveBeenCalledWith('b');
    expect(screen.queryByTestId('opt-a')).toBeNull();
  });

  it('choix multiple : reste ouverte et résume les choix', async () => {
    const choisir = jest.fn();
    await rendre(
      <ListeDeroulante testID="l" multiple libelle="Lettres" options={options} selection={['a', 'b']} onChoisir={choisir} />,
    );
    expect(screen.getByTestId('l').props.accessibilityLabel).toBe('Lettres, Alpha, Bêta');
    await fireEvent.press(screen.getByTestId('l'));
    expect(screen.getByTestId('opt-a').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId('opt-a').props.accessibilityRole).toBe('checkbox');
    await fireEvent.press(screen.getByTestId('opt-a'));
    expect(choisir).toHaveBeenCalledWith('a');
    expect(screen.getByTestId('opt-b')).toBeTruthy();
  });
});
