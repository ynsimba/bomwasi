import { act, fireEvent, screen } from '@testing-library/react-native';

import Calendrier from '../app/(onglets)/calendrier';
import Tendances from '../app/tendances';
import type { Base } from '@/data/base';
import { creerCoffreMemoire } from '@/data/coffre-type';
import { DepotMemoire } from '@/data/depot-memoire';
import { ouvrirBase } from '@/data/ouvrir';
import type { Flux } from '@/domain/types';
import { useSession } from '@/features/session/session';
import i18n from '@/i18n';

import { rendre } from './outils/rendu';

jest.mock('@/data/ouvrir', () => ({ ouvrirBase: jest.fn(), effacerBase: jest.fn() }));

const mockPousser = jest.fn();
const mockRetour = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPousser, back: mockRetour, replace: jest.fn() }) }));

async function noter(date: string, flux: Flux | null, symptomes: string[] = []) {
  await useSession.getState().ecrire((d) =>
    d.enregistrerJour({ date, flux, douleur: null, humeur: null, symptomes: symptomes as never, note: null }),
  );
}

beforeEach(async () => {
  mockPousser.mockClear();
  mockRetour.mockClear();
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
  await act(async () => {
    useSession.setState({ jour: '2026-12-14' });
  });
});

describe('écran Calendrier', () => {
  it('affiche le mois courant, la légende et navigue entre les mois', async () => {
    await rendre(<Calendrier />);
    expect(screen.getByText('Décembre 2026')).toBeTruthy();
    expect(screen.getByTestId('legende')).toBeTruthy();
    expect(screen.getByLabelText(/lundi 14 décembre.*aujourd/i)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('mois-suivant'));
    expect(screen.getByText('Janvier 2027')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('lien-tendances'));
    expect(mockPousser).toHaveBeenCalledWith('/tendances');
  });

  it('montre la nature d’un jour noté, permet de le modifier puis de l’effacer', async () => {
    await noter('2026-12-10', 'moyen');
    await rendre(<Calendrier />);
    expect(screen.getByLabelText(/jeudi 10 décembre.*règles/i)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('cal-2026-12-10'));
    expect(screen.getByTestId('feuille-jour')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('jour-modifier'));
    expect(screen.getByTestId('noter-enregistrer')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('flux-abondant'));
    await fireEvent.press(screen.getByTestId('noter-enregistrer'));
    expect(useSession.getState().journal[0]?.flux).toBe('abondant');

    await fireEvent.press(screen.getByTestId('cal-2026-12-10'));
    await fireEvent.press(screen.getByTestId('jour-supprimer'));
    await fireEvent.press(screen.getByTestId('jour-confirmer-suppression'));
    expect(useSession.getState().journal).toEqual([]);
  });

  it('un jour futur estimé n’offre pas de saisie', async () => {
    await noter('2026-12-10', 'moyen');
    await rendre(<Calendrier />);
    await fireEvent.press(screen.getByTestId('mois-suivant'));
    const estimes = screen.getAllByLabelText(/règles estimées/i);
    expect(estimes.length).toBeGreaterThan(0);
    await fireEvent.press(estimes[0]!);
    expect(screen.getByText('Estimation, pas une certitude.')).toBeTruthy();
    expect(screen.queryByTestId('jour-modifier')).toBeNull();
  });
});

describe('écran Tendances', () => {
  it('état vide sans deux cycles complets', async () => {
    await noter('2026-12-01', 'moyen');
    await rendre(<Tendances />);
    expect(screen.getByText('Pas encore de tendances')).toBeTruthy();
  });

  it('calcule les tendances et exclut un cycle atypique après confirmation', async () => {
    // Débuts : 1/08, 29/08 (28 j), 26/09 (28 j), 20/11 (55 j, atypique), 14/12.
    for (const debut of ['2026-08-01', '2026-08-29', '2026-09-26', '2026-11-20', '2026-12-14']) {
      await noter(debut, 'moyen', ['crampes']);
    }
    await rendre(<Tendances />);
    expect(screen.getByText('D’après 4 cycles complets')).toBeTruthy();
    expect(screen.getByText('Crampes')).toBeTruthy();
    expect(screen.getByText('Cycle inhabituel : moins de 21 ou plus de 45 jours.')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('exclure-2026-09-26'));
    expect(screen.getByText('Exclure ce cycle ?')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('confirmer-exclusion'));
    expect(useSession.getState().exclusions).toContain('2026-09-26');
    expect(screen.getByText('D’après 3 cycles complets')).toBeTruthy();
    expect(screen.getByText('Exclu des calculs.')).toBeTruthy();

    await fireEvent.press(screen.getByText('Réintégrer dans les calculs'));
    expect(useSession.getState().exclusions).not.toContain('2026-09-26');
  });
});
