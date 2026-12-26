import { act, fireEvent, screen } from '@testing-library/react-native';

import type { Base } from '@/data/base';
import { creerCoffreMemoire } from '@/data/coffre-type';
import { DepotMemoire } from '@/data/depot-memoire';
import { ouvrirBase } from '@/data/ouvrir';
import { FeuilleNoter } from '@/features/journal/FeuilleNoter';
import { useSession } from '@/features/session/session';
import i18n from '@/i18n';

import { rendre } from './outils/rendu';

jest.mock('@/data/ouvrir', () => ({ ouvrirBase: jest.fn(), effacerBase: jest.fn() }));
const mockPousser = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPousser, back: jest.fn(), replace: jest.fn() }) }));

beforeEach(async () => {
  const base: Base = {
    depot: new DepotMemoire(),
    coffre: creerCoffreMemoire(),
    persistante: false,
    effacerTout: jest.fn(async () => undefined),
  };
  (ouvrirBase as jest.Mock).mockResolvedValue(base);
  await act(async () => {
    await i18n.changeLanguage('fr');
    await useSession.getState().demarrer();
  });
});

describe('feuille « Noter »', () => {
  it('« Noter un rapport » ferme la feuille et ouvre la question', async () => {
    await i18n.changeLanguage('fr');
    const fermer = jest.fn();
    await rendre(<FeuilleNoter date="2026-12-10" onFermer={fermer} />);
    await fireEvent.press(screen.getByTestId('noter-rapport'));
    expect(fermer).toHaveBeenCalled();
    expect(mockPousser).toHaveBeenCalledWith('/rapport');
  });

  it('enregistre flux, douleur et symptômes puis se ferme', async () => {
    const fermer = jest.fn();
    const enregistre = jest.fn();
    await rendre(<FeuilleNoter date="2026-12-10" onFermer={fermer} onEnregistre={enregistre} />);
    expect(screen.getByText('Noter : jeudi 10 décembre')).toBeTruthy();
    expect(screen.queryByTestId('flux-abondant')).toBeNull();
    await fireEvent.press(screen.getByTestId('liste-flux'));
    await fireEvent.press(screen.getByTestId('flux-abondant'));
    expect(screen.queryByTestId('flux-abondant')).toBeNull();
    expect(screen.getByTestId('liste-flux').props.accessibilityLabel).toBe('Flux, Abondant');
    await fireEvent.press(screen.getByTestId('liste-douleur'));
    await fireEvent.press(screen.getByTestId('douleur-3'));
    await fireEvent.press(screen.getByTestId('liste-symptomes'));
    await fireEvent.press(screen.getByTestId('symptome-crampes'));
    await fireEvent.press(screen.getByTestId('symptome-fatigue'));
    await fireEvent.press(screen.getByTestId('symptome-fatigue'));
    await fireEvent.press(screen.getByTestId('noter-enregistrer'));
    expect(useSession.getState().journal).toEqual([
      { date: '2026-12-10', flux: 'abondant', douleur: 3, humeur: null, symptomes: ['crampes'], note: null },
    ]);
    expect(enregistre).toHaveBeenCalled();
    expect(fermer).toHaveBeenCalled();
  });

  it('reprend les valeurs existantes et permet d’effacer le jour', async () => {
    await useSession.getState().ecrire((d) =>
      d.enregistrerJour({ date: '2026-12-10', flux: 'leger', douleur: null, humeur: 'calme', symptomes: [], note: 'ok' }),
    );
    const fermer = jest.fn();
    await rendre(<FeuilleNoter date="2026-12-10" onFermer={fermer} />);
    await fireEvent.press(screen.getByTestId('liste-flux'));
    expect(screen.getByTestId('flux-leger').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByDisplayValue('ok')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('noter-supprimer'));
    expect(useSession.getState().journal).toEqual([]);
    expect(fermer).toHaveBeenCalled();
  });

  it('flux présélectionné pour « Mes règles ont commencé » et note trop longue refusée', async () => {
    await rendre(<FeuilleNoter date="2026-12-10" fluxInitial="moyen" onFermer={jest.fn()} />);
    await fireEvent.press(screen.getByTestId('liste-flux'));
    expect(screen.getByTestId('flux-moyen').props.accessibilityState).toMatchObject({ checked: true });
    await fireEvent.changeText(screen.getByLabelText('Note libre'), 'x'.repeat(501));
    expect(screen.getByText('500 caractères au maximum.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('noter-enregistrer'));
    expect(useSession.getState().journal).toEqual([]);
  });

  it('fermée sans date', async () => {
    await rendre(<FeuilleNoter date={null} onFermer={jest.fn()} />);
    expect(screen.queryByTestId('noter-enregistrer')).toBeNull();
  });
});
