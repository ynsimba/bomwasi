import { act, fireEvent, screen } from '@testing-library/react-native';

import Compte from '../app/(demarrage)/compte';
import Connexion from '../app/(demarrage)/connexion';
import DemarrageContraception from '../app/(demarrage)/contraception';
import CreerCompte from '../app/(demarrage)/creer-compte';
import MonCycle from '../app/(demarrage)/mon-cycle';
import Naissance from '../app/(demarrage)/naissance';
import Presentation from '../app/(demarrage)/presentation';
import Entree from '../app/index';
import Aujourdhui from '../app/(onglets)/aujourdhui';
import EcranProfil from '../app/profil';
import { clesCoffre, creerCoffreMemoire, type Coffre } from '@/data/coffre-type';
import type { Base } from '@/data/base';
import { DepotMemoire } from '@/data/depot-memoire';
import { ouvrirBase } from '@/data/ouvrir';
import { typeBiometrie } from '@/features/confidentialite/biometrie';
import { definirPin } from '@/features/confidentialite/pin';
import { formaterSaisieDate, lireDateRegles, useBrouillonDemarrage } from '@/features/session/demarrage';
import { ajouterJours } from '@/domain/dates';
import { useSession } from '@/features/session/session';
import i18n from '@/i18n';

import { rendre } from './outils/rendu';

jest.mock('@/data/ouvrir', () => ({ ouvrirBase: jest.fn(), effacerBase: jest.fn() }));
jest.mock('@/features/confidentialite/biometrie', () => ({
  typeBiometrie: jest.fn(async () => null),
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
  (typeBiometrie as jest.Mock).mockResolvedValue(null);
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
    expect(mockRedirections.at(-1)).toBe('/mon-cycle');

    await act(async () => {
      await useSession.getState().modifierReglages({ demarrageTermine: true });
    });
    expect(mockRedirections.at(-1)).toBe('/aujourdhui');
  });
});

describe('présentation', () => {
  it('quatre diapositives : Suivant avance, la dernière mène au compte', async () => {
    await rendre(<Presentation />);
    // Le logo sert de titre à la première diapositive (D80).
    expect(screen.getByRole('header', { name: 'Bomwasi' })).toBeTruthy();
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
    // Le logo remplace le mot Bomwasi dans le titre, lu en entier par le lecteur d'écran (D81).
    expect(screen.getByRole('header', { name: 'Ton compte Bomwasi' })).toBeTruthy();
    expect(screen.getByText('Ton compte')).toBeTruthy();
    expect(screen.queryByText('Bomwasi')).toBeNull();
    expect(screen.getByTestId('compte-logo', { includeHiddenElements: true })).toBeTruthy();
    await fireEvent.press(screen.getByTestId('compte-creer'));
    expect(mockRouteur.push).toHaveBeenLastCalledWith('/creer-compte');
    await fireEvent.press(screen.getByTestId('compte-connexion'));
    expect(mockRouteur.push).toHaveBeenLastCalledWith('/connexion');
  });

  it('connexion sans compte sur ce téléphone : explique et propose d’en créer un', async () => {
    await rendre(<Connexion />);
    expect(screen.getByText('Aucun compte sur ce téléphone')).toBeTruthy();
    expect(screen.getByTestId('connexion-logo').props.accessibilityLabel).toBe('Bomwasi');
    await fireEvent.press(screen.getByTestId('connexion-creer'));
    expect(mockRouteur.replace).toHaveBeenLastCalledWith('/creer-compte');
  });
});

describe('créer un compte', () => {
  it('un code confirmé suffit, rien d’autre n’est demandé', async () => {
    useBrouillonDemarrage.getState().modifier({ langue: 'ln' });
    await rendre(<CreerCompte />);
    expect(screen.getByTestId('ecran-pin-saisie')).toBeTruthy();

    await taper('246810');
    await taper('111111');
    expect(screen.getByText('Les deux codes ne correspondent pas. Recommence.')).toBeTruthy();
    await taper('246810');
    await taper('246810');
    await patienter();

    expect(await coffre.lire(clesCoffre.pin)).not.toBeNull();
    expect(await depot.lireReglages()).toMatchObject({ pseudo: '', langue: 'ln', biometrie: false, demarrageTermine: false });
    expect(useSession.getState()).toMatchObject({ pinActif: true, phase: 'demarrage' });
    expect(mockRouteur.replace).toHaveBeenLastCalledWith('/');
  });

  it('propose la biométrie quand le téléphone la permet', async () => {
    (typeBiometrie as jest.Mock).mockResolvedValue('faceId');
    await rendre(<CreerCompte />);
    await taper('135790');
    await taper('135790');
    await patienter();
    expect(screen.getByText('Déverrouiller aussi avec Face ID ?')).toBeTruthy();
    expect(screen.getByText('Ton code est enregistré.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('biometrie-activer'));
    await patienter();
    expect(useSession.getState().reglages.biometrie).toBe(true);
    expect(mockRouteur.replace).toHaveBeenLastCalledWith('/');
  });

  it('retour : de la confirmation à la saisie, de la saisie à l’écran précédent', async () => {
    await rendre(<CreerCompte />);
    await taper('135790');
    expect(screen.getByTestId('ecran-pin-confirmation')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Retour'));
    expect(screen.getByTestId('ecran-pin-saisie')).toBeTruthy();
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

  it('Mon cycle : première étape, sans retour vers la création du compte', async () => {
    await rendre(<MonCycle />);
    expect(screen.getByText('Étape 1 sur 3')).toBeTruthy();
    expect(screen.getByText('Mon cycle')).toBeTruthy();
    expect(screen.queryByLabelText('Retour')).toBeNull();
    expect(screen.getByTestId('cycle-pseudo').props.value).toBe('Amani');
  });

  it('Mon cycle : prénom facultatif, durées, date rapide, puis la naissance', async () => {
    await rendre(<MonCycle />);
    await fireEvent.changeText(screen.getByTestId('cycle-pseudo'), '  ');
    await fireEvent.press(screen.getByTestId('duree-cycle-plus'));
    await fireEvent.press(screen.getByTestId('duree-regles-moins'));
    await fireEvent.press(screen.getByTestId('date-rapide-14'));
    expect(screen.getByTestId('champ-date-regles').props.value).toBe('2026-11-30');
    expect(screen.getByTestId('date-rapide-14').props.accessibilityState).toEqual({ checked: true });
    expect(screen.getByTestId('date-rapide-7').props.accessibilityState).toEqual({ checked: false });
    await fireEvent.press(screen.getByTestId('cycle-enregistrer'));
    await patienter();
    expect(useSession.getState().reglages.pseudo).toBe('');
    expect(useBrouillonDemarrage.getState()).toMatchObject({ dureeCycle: 29, dureeRegles: 4, derniereRegles: '2026-11-30' });
    expect(mockRouteur.push).toHaveBeenLastCalledWith('/naissance');
  });

  it('Mon cycle : la date saisie est vérifiée ; vide, elle n’est pas enregistrée', async () => {
    await rendre(<MonCycle />);
    const champ = screen.getByTestId('champ-date-regles');
    await fireEvent.changeText(champ, '20261231');
    expect(screen.getByTestId('champ-date-regles').props.value).toBe('2026-12-31');
    await fireEvent.press(screen.getByTestId('cycle-enregistrer'));
    expect(screen.getByText('Cette date est dans le futur.')).toBeTruthy();
    expect(mockRouteur.push).not.toHaveBeenCalled();
    await fireEvent.changeText(champ, '2026-02-30');
    expect(screen.getByText('Écris la date au format AAAA-MM-JJ, par exemple 2026-11-30.')).toBeTruthy();
    await fireEvent.changeText(champ, '');
    await fireEvent.press(screen.getByTestId('cycle-enregistrer'));
    await patienter();
    expect(useBrouillonDemarrage.getState()).toMatchObject({ dureeCycle: 28, dureeRegles: 5, derniereRegles: null });
    expect(mockRouteur.push).toHaveBeenLastCalledWith('/naissance');
  });

  it('la naissance revient à Mon cycle et mène à la contraception', async () => {
    await rendre(<Naissance />);
    expect(screen.getByText('Étape 2 sur 3')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Retour'));
    expect(mockRouteur.back).toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('naissance-refus'));
    expect(mockRouteur.push).toHaveBeenLastCalledWith('/contraception');
  });

  it('la dernière question termine le démarrage et ouvre l’application', async () => {
    await rendre(<DemarrageContraception />);
    expect(screen.getByText('Étape 3 sur 3')).toBeTruthy();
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

  it.each([
    ['2026-11-30', 'fertile', 'Risque de grossesse plus élevé', /Période fertile estimée/],
    ['2026-11-20', 'horsFertile', 'Risque de grossesse moins élevé, jamais nul', /reste possible/],
  ])('accueil : message du jour sur la grossesse (règles le %s, D83)', async (debut, cle, titre, texte) => {
    await act(async () => {
      await useSession.getState().ecrire(async (d) => {
        for (let i = 0; i < 4; i++) {
          await d.enregistrerJour({ date: ajouterJours(debut, i), flux: 'moyen', douleur: null, humeur: null, symptomes: [], note: null });
        }
      });
    });
    await rendre(<Aujourdhui />);
    const carte = screen.getByTestId(`message-grossesse-${cle}`);
    expect(carte).toHaveTextContent(titre, { exact: false });
    expect(carte).toHaveTextContent(texte);
    expect(screen.queryByText(/sans risque|zéro risque|aucun risque/i)).toBeNull();
  });

  it('accueil : aucun message sans règles notées ni avec une méthode hormonale (D83)', async () => {
    await rendre(<Aujourdhui />);
    expect(screen.queryByTestId('message-grossesse-fertile')).toBeNull();
    expect(screen.queryByTestId('message-grossesse-horsFertile')).toBeNull();
  });

  it('l’accueil salue par le prénom', async () => {
    await rendre(<Aujourdhui />);
    expect(screen.getByText(/^(Bonjour|Bonsoir), Amani !$/)).toBeTruthy();
    expect(screen.getByTestId('accueil-logo').props.accessibilityLabel).toBe('Bomwasi');
  });

  it('le profil permet de le changer ou de l’effacer (facultatif)', async () => {
    await rendre(<EcranProfil />);
    const champ = screen.getByTestId('profil-pseudo');
    await fireEvent.changeText(champ, 'Neema');
    await fireEvent(champ, 'blur');
    await patienter();
    expect(useSession.getState().reglages.pseudo).toBe('Neema');
    await fireEvent.changeText(champ, '   ');
    await fireEvent(champ, 'blur');
    await patienter();
    expect(useSession.getState().reglages.pseudo).toBe('');
  });

  it('sans prénom, l’accueil salue simplement', async () => {
    await act(async () => {
      await useSession.getState().modifierReglages({ pseudo: '' });
    });
    await rendre(<Aujourdhui />);
    expect(screen.getByText(/^(Bonjour|Bonsoir) !$/)).toBeTruthy();
  });
});

describe('date des dernières règles', () => {
  it('lecture : vide, valide, format, future, trop ancienne', () => {
    expect(lireDateRegles(' ', '2026-12-14')).toEqual({ etat: 'vide' });
    expect(lireDateRegles('2026-12-14', '2026-12-14')).toEqual({ etat: 'valide', date: '2026-12-14' });
    expect(lireDateRegles('2026-8-01', '2026-12-14')).toEqual({ etat: 'format' });
    expect(lireDateRegles('2026-02-29', '2026-12-14')).toEqual({ etat: 'format' });
    expect(lireDateRegles('2026-12-15', '2026-12-14')).toEqual({ etat: 'future' });
    expect(lireDateRegles('2026-08-16', '2026-12-14')).toEqual({ etat: 'valide', date: '2026-08-16' });
    expect(lireDateRegles('2026-08-15', '2026-12-14')).toEqual({ etat: 'ancienne' });
  });

  it('mise en forme de la saisie', () => {
    expect(formaterSaisieDate('2026')).toBe('2026');
    expect(formaterSaisieDate('20261')).toBe('2026-1');
    expect(formaterSaisieDate('2026-12-1')).toBe('2026-12-1');
    expect(formaterSaisieDate('2026121299')).toBe('2026-12-12');
    expect(formaterSaisieDate('ab2026/12/12')).toBe('2026-12-12');
  });
});
