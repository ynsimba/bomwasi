import { fireEvent, screen } from '@testing-library/react-native';

import i18n from '@/i18n';
import { CarteListe, CarteVedette, iconesInterface, LigneListe } from '@/ui';

import { rendre } from './outils/rendu';

beforeAll(async () => {
  await i18n.changeLanguage('fr');
});

describe('CarteListe', () => {
  it('sépare chaque ligne, fragments aplatis et lignes absentes ignorées', async () => {
    await rendre(
      <CarteListe testID="carte">
        <LigneListe titre="Un" />
        {null}
        <>
          <LigneListe titre="Deux" />
          <LigneListe titre="Trois" />
        </>
      </CarteListe>,
    );
    const carte = screen.getByTestId('carte');
    // 3 lignes + 2 séparateurs.
    expect(carte.children).toHaveLength(5);
    expect(screen.getByText('Trois')).toBeTruthy();
  });

  it('ne rend rien sans ligne', async () => {
    await rendre(<CarteListe testID="vide">{null}</CarteListe>);
    expect(screen.queryByTestId('vide')).toBeNull();
  });
});

describe('CarteVedette', () => {
  it('toute la carte est un bouton dont le libellé dit ce qu’elle fait', async () => {
    const appui = jest.fn();
    await rendre(
      <CarteVedette
        testID="vedette"
        titre="Pilule combinée"
        texte="Depuis le 1er décembre"
        libelleAction="Changer de méthode"
        arrets={[{ couleur: 'lilas' }]}
        icone={iconesInterface.modifier}
        onPress={appui}
      />,
    );
    const carte = screen.getByTestId('vedette');
    expect(carte.props.accessibilityLabel).toBe('Pilule combinée. Depuis le 1er décembre. Changer de méthode');
    await fireEvent.press(carte);
    expect(appui).toHaveBeenCalled();
  });
});
