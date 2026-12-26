import { act, fireEvent, screen } from '@testing-library/react-native';

import Compte from '../app/(demarrage)/compte';
import Connexion from '../app/(demarrage)/connexion';
import DemarrageContraception from '../app/(demarrage)/contraception';
import CreerCompte from '../app/(demarrage)/creer-compte';
import Naissance from '../app/(demarrage)/naissance';
import Presentation from '../app/(demarrage)/presentation';
import Entree from '../app/index';
import Aujourdhui from '../app/(onglets)/aujourdhui';
import EcranProfil from '../app/profil';
import { clesCoffre, creerCoffreMemoire, type Coffre } from '@/data/coffre-type';
import type { Base } from '@/data/base';
import { DepotMemoire } from '@/data/depot-memoire';
import { ouvrirBase } from '@/data/ouvrir';
import { biometrieDisponible } from '@/features/confidentialite/biometrie';
import { definirPin } from '@/features/confidentialite/pin';
import { useBrouillonDemarrage } from '@/features/session/demarrage';
import { useSession } from '@/features/session/session';
import i18n from '@/i18n';

import { rendre } from './outils/rendu';

jest.mock('@/data/ouvrir', () => ({ ouvrirBase: jest.fn(), effacerBase: jest.fn() }));
jest.mock('@/features/confidentialite/biometrie', () => ({
  biometrieDisponible: jest.fn(async () => false),
  authentifier: jest.fn(async () => true),
}));

const mockRouteur = { push: jest.fn(), back: jest.fn(), replace: jest.fn() };
const mockRedirections: string[] = [];
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    useRouter: () => mockRouteur,
    useLocalSearchParams: () => ({}),
    useFocusEffect: (cb: () => void) => useEffect(cb, [cb]),
    Redirect: ({ href }: { href: string }) => {
      mockRedirections.push(href);
      return null;
    },
  };
});

let depot: DepotMemoire;
let coffre: Coffre;

const aleatoire = (n: number) => new Uint8Array(n).map((_, i) => (i * 37 + 11) % 256);

async function taper(code: string) {
  for (const c of code) await fireEvent.press(screen.getByTestId(`pin-${c}`));
}

/** Laisse les écritures asynchrones (empreinte du code, dépôt) se terminer. */
async function patienter() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 50));
  });
}

beforeEach(async () => {
  Object.values(mockRouteur).forEach((f) => f.mockClear());
  mockRedirections.length = 0;
  (biometrieDisponible as jest.Mock).mockResolvedValue(false);
  depot = new DepotMemoire();
  coffre = creerCoffreMemoire();
  const base: Base = { depot, coffre, persistante: false, effacerTout: jest.fn(async () => undefined) };
  (ouvrirBase as jest.Mock).mockResolvedValue(base);
  useBrouillonDemarrage.getState().reinitialiser();
  await act(async () => {
    await i18n.changeLanguage('fr');
    await useSession.getState().demarrer();
    useSession.setState({ jour: '2026-12-14' });
  });
});

describe('aiguillage (D74)', () => {
  it('sans compte : la présentation ; compte créé : les questions ; démarrage fini : l’accueil', async () => {
    await rendre(<Entree />);
    expect(mockRedirections.at(-1)).toBe('/presentation');

    await definirPin(coffre, '246810', aleatoire);
    await act(async () => {
      await useSession.getState().actualiserPin();
    });
    expect(mockRedirections.at(-1)).toBe('/naissance');

    await act(async () => {
      await useSession.getState().modifierReglages({ demarrageTermine: true });
    });
    expect(mockRedirections.at(-1)).toBe('/aujourdhui');
  });
});

describe('présentation', () => {
  it('quatre diapositives : Suivant avance, la dernière mène au compte', async () => {
    await rendre(<Presentation />);
    expect(screen.getByTestId('pagination').props.accessibilityLabel).toBe('Écran 1 sur 4');
    expect(screen.getByText('Ton cycle, en fourchettes', { includeHiddenElements: true })).toBeTruthy();
    for (const n of [2, 3, 4]) {
      await fireEvent.press(screen.getByTestId('presentation-suivant'));
      expect(screen.getByTestId('pagination').props.accessibilityLabel).toBe(`Écran ${n} sur 4`);
    }
    // Seule la diapositive visible est lue par le lecteur d'écran.
    expect(screen.getByTestId('diapo-4').props.accessibilityElementsHidden).toBe(false);
    expect(screen.getByTestId('diapo-1', { includeHiddenElements: true }).props.accessibilityElementsHidden).toBe(true);
    expect(screen.queryByTestId('presentation-passer')).toBeNull();
    await fireEvent.press(screen.getByTestId('presentation-commencer'));
    expect(mockRouteur.push).toHaveBeenLastCalledWith('/compte');
  });

  it('Passer mène directement au compte ; l’aperçu web prévient que rien n’est gardé', async () => {
    await rendre(<Presentation />);
    expect(screen.getByText('Aperçu web : rien n’est conservé après rechargement de la page.', { includeHiddenElements: true })).toBeTruthy();
    await fireEvent.press(screen.getByTestId('presentation-passer'));
    expect(mockRouteur.push).toHaveBeenLastCalledWith('/compte');
  });

  it('ne promet jamais un jour sans risque', async () => {
    await rendre(<Presentation />);
    expect(screen.queryByText(/sans risque|aucun risque/i, { includeHiddenElements: true })).toBeNull();
  });
});

describe('compte', () => {
  it('créer un compte ou se connecter', async () => {
    await rendre(<Compte />);
    expect(screen.getByText(/Ton compte reste sur ce téléphone/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('compte-creer'));
    expect(mockRouteur.push).toHaveBeenLastCalledWith('/creer-compte');
    await fireEvent.press(screen.getByTestId('compte-connexion'));
    expect(mockRouteur.push).toHaveBeenLastCalledWith('/connexion');
  });

  it('connexion sans compte sur ce téléphone : explique et propose d’en créer un', async () => {
    await rendre(<Connexion />);
    expect(screen.getByText('Aucun compte sur ce téléphone')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('connexion-creer'));
    expect(mockRouteur.replace).toHaveBeenLastCalledWith('/creer-compte');
  });
});

describe('créer un compte', () => {
  it('prénom obligatoire, code confirmé, rien d’autre n’est demandé', async () => {
    useBrouillonDemarrage.getState().modifier({ langue: 'ln' });
    await rendre(<CreerCompte />);
    await fireEvent.press(screen.getByTestId('pseudo-continuer'));
    expect(screen.getByText('Écris un prénom ou un surnom.')).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId('champ-pseudo'), '  Amani  ');
    await fireEvent.press(screen.getByTestId('pseudo-continuer'));
    expect(screen.getByTestId('ecran-pin-saisie')).toBeTruthy();

    await taper('246810');
    await taper('111111');
    expect(screen.getByText('Les deux codes ne correspondent pas. Recommence.')).toBeTruthy();
    await taper('246810');
    await taper('246810');
    await patienter();

    expect(await coffre.lire(clesCoffre.pin)).not.toBeNull();
    expect(await depot.lireReglages()).toMatchObject({ pseudo: 'Amani', langue: 'ln', biometrie: false, demarrageTermine: false });
    expect(useSession.getState()).toMatchObject({ pinActif: true, phase: 'demarrage' });
    expect(mockRouteur.replace).toHaveBeenLastCalledWith('/');
  });

  it('propose la biométrie quand le téléphone la permet', async () => {
    (biometrieDisponible as jest.Mock).mockResolvedValue(true);
    await rendre(<CreerCompte />);
    await fireEvent.changeText(screen.getByTestId('champ-pseudo'), 'Neema');
    await fireEvent.press(screen.getByTestId('pseudo-continuer'));
    await taper('135790');
    await taper('135790');
    await patienter();
    expect(screen.getByText(/Bienvenue, Neema !/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('biometrie-activer'));
    await patienter();
    expect(useSession.getState().reglages.biometrie).toBe(true);
    expect(mockRouteur.replace).toHaveBeenLastCalledWith('/');
  });

  it('retour : du code au prénom, du prénom à l’écran précédent', async () => {
    await rendre(<CreerCompte />);
    await fireEvent.changeText(screen.getByTestId('champ-pseudo'), 'Neema');
    await fireEvent.press(screen.getByTestId('pseudo-continuer'));
    await fireEvent.press(screen.getByLabelText('Retour'));
    expect(screen.getByTestId('ecran-creer-compte')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Retour'));
    expect(mockRouteur.back).toHaveBeenCalled();
  });
});

describe('questions après le compte', () => {
  beforeEach(async () => {
    await definirPin(coffre, '246810', aleatoire);
    await act(async () => {
      await useSession.getState().actualiserPin();
      await useSession.getState().modifierReglages({ pseudo: 'Amani' });
    });
  });

  it('la première question salue le compte, sans retour vers la création', async () => {
    await rendre(<Naissance />);
    expect(screen.getByText('Étape 1 sur 4')).toBeTruthy();
    expect(screen.getByText(/Bienvenue, Amani !/)).toBeTruthy();
    expect(screen.queryByLabelText('Retour')).toBeNull();
  });

  it('la dernière question termine le démarrage et ouvre l’application', async () => {
    await rendre(<DemarrageContraception />);
    expect(screen.getByText('Étape 4 sur 4')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('methode-preservatif'));
    await fireEvent.press(screen.getByTestId('contraception-continuer'));
    await patienter();
    expect(useSession.getState().phase).toBe('pret');
    expect(useSession.getState().methodes).toEqual([expect.objectContaining({ type: 'preservatif' })]);
    expect(useSession.getState().reglages.pseudo).toBe('Amani');
    expect(mockRouteur.replace).toHaveBeenLastCalledWith('/');
  });
});

describe('prénom dans l’application', () => {
  beforeEach(async () => {
    await act(async () => {
      await useSession.getState().modifierReglages({ demarrageTermine: true, pseudo: 'Amani' });
    });
  });

  it('l’accueil salue par le prénom', async () => {
    await rendre(<Aujourdhui />);
    expect(screen.getByText(/^(Bonjour|Bonsoir), Amani !$/)).toBeTruthy();
  });

  it('le profil permet de le changer, jamais de le vider', async () => {
    await rendre(<EcranProfil />);
    const champ = screen.getByTestId('profil-pseudo');
    await fireEvent.changeText(champ, '   ');
    expect(screen.getByText('Écris un prénom ou un surnom.')).toBeTruthy();
    await fireEvent(champ, 'blur');
    expect(useSession.getState().reglages.pseudo).toBe('Amani');
    await fireEvent.changeText(champ, 'Neema');
    await fireEvent(champ, 'blur');
    await patienter();
    expect(useSession.getState().reglages.pseudo).toBe('Neema');
  });
});
