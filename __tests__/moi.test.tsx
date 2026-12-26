import { act, fireEvent, screen } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';

import Presentation from '../app/(demarrage)/presentation';
import OngletMoi from '../app/(onglets)/moi';
import EcranAPropos from '../app/a-propos';
import EcranAide from '../app/aide';
import EcranArticle from '../app/article/[id]';
import EcranComprendre from '../app/comprendre';
import EcranDonnees from '../app/donnees';
import EcranProfil from '../app/profil';
import EcranSecurite from '../app/securite';
import { clesCoffre, creerCoffreMemoire, type Coffre } from '@/data/coffre-type';
import { effacerSecrets, type Base } from '@/data/base';
import { DepotMemoire } from '@/data/depot-memoire';
import { ouvrirBase } from '@/data/ouvrir';
import { enregistrerNettoyage } from '@/features/confidentialite/effacement';
import { definirPin } from '@/features/confidentialite/pin';
import { partagerFichier } from '@/features/donnees/partage';
import { useBrouillonDemarrage } from '@/features/session/demarrage';
import { useSession } from '@/features/session/session';
import i18n from '@/i18n';
import { Texte, usePreferences } from '@/ui';

import { rendre } from './outils/rendu';

jest.mock('@/data/ouvrir', () => ({ ouvrirBase: jest.fn(), effacerBase: jest.fn() }));
// Annuaire vide en production ; un test le remplit avec une structure fictive (jamais livrée).
let mockStructures: unknown[] | null = null;
jest.mock('@/features/contraception/contenus', () => {
  const reel = jest.requireActual<typeof import('@/features/contraception/contenus')>('@/features/contraception/contenus');
  // defineProperty : un accesseur dans un littéral avec « ... » serait lu une seule fois par Babel.
  return Object.defineProperty({ ...reel, __esModule: true }, 'structuresAnnuaire', {
    get: () => mockStructures ?? reel.structuresAnnuaire,
    enumerable: true,
  });
});
jest.mock('@/features/donnees/partage', () => ({
  partagerFichier: jest.fn(async () => undefined),
  partageDisponible: jest.fn(async () => true),
  nettoyerExports: jest.fn(async () => undefined),
}));
jest.mock('@/features/confidentialite/biometrie', () => ({
  biometrieDisponible: jest.fn(async () => true),
  typeBiometrie: jest.fn(async () => 'empreinte'),
  estVisage: () => false,
  authentifier: jest.fn(async () => true),
}));
jest.mock('expo-notifications', () => ({
  cancelAllScheduledNotificationsAsync: jest.fn(async () => undefined),
}));

const mockRouteur = { push: jest.fn(), back: jest.fn(), replace: jest.fn() };
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouteur,
  useLocalSearchParams: () => mockParams,
}));

const JOUR = '2026-12-14';
let depot: DepotMemoire;
let coffre: Coffre;
let base: Base;

/** Octets pseudo-aléatoires déterministes pour le sel du PIN. */
const aleatoire = (n: number) => new Uint8Array(n).map((_, i) => (i * 37 + 11) % 256);

async function taper(code: string) {
  for (const c of code) await fireEvent.press(screen.getByTestId(`pin-${c}`));
}

beforeEach(async () => {
  mockParams = {};
  Object.values(mockRouteur).forEach((f) => f.mockClear());
  depot = new DepotMemoire();
  coffre = creerCoffreMemoire();
  base = {
    depot,
    coffre,
    persistante: false,
    effacerTout: jest.fn(async () => {
      await depot.toutEffacer();
      await effacerSecrets(coffre);
    }),
  };
  (ouvrirBase as jest.Mock).mockResolvedValue(base);
  await act(async () => {
    await i18n.changeLanguage('fr');
    await useSession.getState().demarrer();
    useSession.setState({ jour: JOUR });
  });
});

describe('onglet Moi', () => {
  it('liste les écrans et y conduit', async () => {
    await rendre(<OngletMoi />);
    expect(screen.getByText('Aucun code : l’application s’ouvre sans protection')).toBeTruthy();
    for (const [id, route] of [
      ['moi-profil', '/profil'],
      ['moi-securite', '/securite'],
      ['moi-sante', '/sante'],
      ['moi-donnees', '/donnees'],
      ['moi-comprendre', '/comprendre'],
      ['moi-aide', '/aide'],
      ['moi-a-propos', '/a-propos'],
    ] as const) {
      await fireEvent.press(screen.getByTestId(id));
      expect(mockRouteur.push).toHaveBeenLastCalledWith(route);
    }
  });
});

describe('Profil', () => {
  it('durées, langue, thème et taille du texte enregistrés', async () => {
    await rendre(<EcranProfil />);
    await fireEvent.press(screen.getByTestId('profil-cycle-nsp'));
    expect(useSession.getState().reglages.dureeCycle).toBe(28);
    await fireEvent.press(screen.getByTestId('profil-cycle-plus'));
    expect(useSession.getState().reglages.dureeCycle).toBe(29);
    await fireEvent.press(screen.getByTestId('profil-cycle-nsp'));
    expect(useSession.getState().reglages.dureeCycle).toBeNull();
    await fireEvent.press(screen.getByTestId('profil-theme-dark'));
    expect(useSession.getState().reglages.theme).toBe('dark');
    await fireEvent.press(screen.getByTestId('profil-taille-1.3'));
    expect(useSession.getState().reglages.echelleTexte).toBe(1.3);
    await fireEvent.press(screen.getByTestId('profil-langue-ln'));
    expect(useSession.getState().reglages.langue).toBe('ln');
    await fireEvent.press(screen.getByTestId('profil-langue-en'));
    expect(useSession.getState().reglages.langue).toBe('en');
    expect(screen.getByTestId('profil-langue-en').props.accessibilityState).toEqual({ checked: true });
    expect(screen.getByTestId('profil-langue-ln').props.accessibilityState).toEqual({ checked: false });
  });

  it('présentation : trois langues, chacune écrite dans sa langue ; l’anglais traduit tout l’écran', async () => {
    await rendre(<Presentation />);
    expect(screen.getByLabelText('Langue').props.accessibilityRole).toBe('radiogroup');
    for (const [id, nom, salut] of [
      ['langue-fr', 'Français', 'Bonjour !'],
      ['langue-ln', 'Lingála', 'Mbote !'],
      ['langue-en', 'English', 'Hello!'],
    ] as const) {
      expect(screen.getByTestId(id).props.accessibilityLabel).toBe(nom);
      expect(screen.getByText(salut)).toBeTruthy();
    }
    await fireEvent.press(screen.getByTestId('langue-en'));
    expect(i18n.language).toBe('en');
    expect(usePreferences.getState().langue).toBe('en');
    expect(useBrouillonDemarrage.getState().langue).toBe('en');
    expect(screen.getByText('Next')).toBeTruthy();
    expect(screen.getByText('Skip')).toBeTruthy();
    expect(screen.getByTestId('langue-en').props.accessibilityState).toEqual({ checked: true });
    await act(async () => {
      usePreferences.getState().choisirLangue('fr');
    });
    useBrouillonDemarrage.getState().reinitialiser();
  });

  it('Texte applique la taille choisie sans dépasser 200 % au total', async () => {
    usePreferences.getState().choisirEchelle(1.3);
    await rendre(<Texte testID="t">Bonjour</Texte>);
    const t = screen.getByTestId('t');
    expect(t.props.maxFontSizeMultiplier).toBeCloseTo(2 / 1.3);
    expect(t.props.style).toEqual([{ fontSize: 16 * 1.3, lineHeight: 24 * 1.3 }, undefined]);
    usePreferences.getState().choisirEchelle(1);
  });
});

describe('Confidentialité', () => {
  it('créer un code, puis le changer après vérification de l’actuel', async () => {
    await rendre(<EcranSecurite />);
    await fireEvent.press(screen.getByTestId('creer-code'));
    await taper('123456');
    await taper('123456');
    expect(useSession.getState().pinActif).toBe(true);
    expect(screen.getByText('Code créé.')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('changer-code'));
    await taper('000000');
    expect(screen.getByText('Code incorrect.')).toBeTruthy();
    await taper('123456');
    await taper('654321');
    await taper('111111');
    expect(screen.getByText('Les deux codes ne correspondent pas. Recommence.')).toBeTruthy();
    await taper('654321');
    await taper('654321');
    expect(screen.getByText('Code changé.')).toBeTruthy();
  });

  it('biométrie, délai, captures ; le code du compte se change mais ne se supprime pas', async () => {
    await definirPin(coffre, '123456', aleatoire);
    await act(async () => {
      await useSession.getState().actualiserPin();
    });
    await rendre(<EcranSecurite />);
    await fireEvent.press(screen.getByTestId('securite-biometrie'));
    expect(useSession.getState().reglages.biometrie).toBe(true);
    await fireEvent.press(screen.getByTestId('delai-300'));
    expect(useSession.getState().reglages.delaiVerrouillage).toBe(300);
    await fireEvent.press(screen.getByTestId('securite-captures'));
    expect(useSession.getState().reglages.bloquerCaptures).toBe(false);

    expect(screen.getByTestId('changer-code')).toBeTruthy();
    expect(screen.queryByTestId('supprimer-code')).toBeNull();
    expect(screen.queryByTestId('creer-code')).toBeNull();
    expect(await coffre.lire(clesCoffre.pin)).not.toBeNull();
  });
});

describe('Mes données', () => {
  it('export JSON et CSV après avertissement', async () => {
    await useSession.getState().ecrire((d) =>
      d.enregistrerJour({ date: '2026-12-10', flux: 'moyen', douleur: null, humeur: null, symptomes: [], note: null }),
    );
    await rendre(<EcranDonnees />);
    await fireEvent.press(screen.getByTestId('export-json'));
    expect(screen.getByText(/n’est pas chiffré/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('export-confirmer'));
    const [nom, contenu, format] = (partagerFichier as jest.Mock).mock.calls.at(-1) as [string, string, string];
    expect(nom).toBe('bomwasi-export-2026-12-14.json');
    expect(format).toBe('json');
    expect(JSON.parse(contenu)).toMatchObject({ format: 'bomwasi-export', journal: [{ date: '2026-12-10' }] });
    expect(screen.getByTestId('export-reussi')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('export-csv'));
    await fireEvent.press(screen.getByTestId('export-confirmer'));
    const [nomCsv, csv] = (partagerFichier as jest.Mock).mock.calls.at(-1) as [string, string];
    expect(nomCsv).toBe('bomwasi-export-2026-12-14.csv');
    expect(csv).toContain('2026-12-10,moyen');
  });

  it('erreur d’export signalée', async () => {
    (partagerFichier as jest.Mock).mockRejectedValueOnce(new Error('annulé'));
    await rendre(<EcranDonnees />);
    await fireEvent.press(screen.getByTestId('export-json'));
    await fireEvent.press(screen.getByTestId('export-confirmer'));
    expect(screen.getByTestId('export-erreur')).toBeTruthy();
  });

  it('suppression totale en deux étapes : aucune donnée restante', async () => {
    const nettoyage = jest.fn(async () => undefined);
    enregistrerNettoyage(nettoyage);
    await definirPin(coffre, '123456', aleatoire);
    await coffre.ecrire(clesCoffre.base, 'a'.repeat(64));
    await useSession.getState().ecrire(async (d) => {
      await d.enregistrerJour({ date: '2026-12-10', flux: 'moyen', douleur: 1, humeur: null, symptomes: ['crampes'], note: 'x' });
      await d.enregistrerMethode({ id: 'm', type: 'injection', sousType: null, debut: '2026-12-01', fin: null, dureeMois: 3 });
      await d.enregistrerRapport({ id: 'r', date: '2026-12-12', heure: '10:00', raison: null, priseUrgence: null, protege: false, partenaire: null }, [
        { id: 'p', quand: new Date('2027-01-02T09:00:00'), type: 'test' },
      ]);
      await d.modifierReglages({ masquerNom: true });
    });

    await rendre(<EcranDonnees />);
    await fireEvent.press(screen.getByTestId('effacer-tout'));
    await fireEvent.press(screen.getByTestId('effacement-etape1'));
    await fireEvent.press(screen.getByTestId('effacement-confirmer'));

    expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalled();
    expect(nettoyage).toHaveBeenCalled();
    expect(base.effacerTout).toHaveBeenCalled();
    const restant = await depot.exporter();
    expect(restant).toMatchObject({ journal: [], methodes: [], plaquettes: [], prises: [], rapports: [], cyclesExclus: [] });
    expect(restant.reglages.masquerNom).toBe(false);
    expect(await depot.lireRappelsPonctuels()).toEqual([]);
    for (const cle of Object.values(clesCoffre)) expect(await coffre.lire(cle)).toBeNull();
    expect(useSession.getState()).toMatchObject({ journal: [], rapports: [], pinActif: false, phase: 'demarrage' });
  });
});

describe('Comprendre et articles', () => {
  it('recherche locale insensible aux accents, état vide puis effacement', async () => {
    await rendre(<EcranComprendre />);
    expect(screen.getByTestId('article-urgence')).toBeTruthy();
    expect(screen.queryByTestId('bandeau-non-valide')).toBeNull();
    await fireEvent.changeText(screen.getByTestId('comprendre-recherche'), 'DESOGESTREL');
    expect(screen.getByTestId('article-oubli')).toBeTruthy();
    expect(screen.queryByTestId('article-urgence')).toBeNull();
    await fireEvent.changeText(screen.getByTestId('comprendre-recherche'), 'zzz');
    expect(screen.getByText('Aucun article trouvé')).toBeTruthy();
    await fireEvent.press(screen.getByText('Effacer la recherche'));
    expect(screen.getByTestId('article-injection')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('article-injection'));
    expect(mockRouteur.push).toHaveBeenCalledWith({ pathname: '/article/[id]', params: { id: 'injection' } });
  });

  it('article : paragraphes sans bandeau (D78) ; identifiant inconnu', async () => {
    mockParams = { id: 'injection' };
    const r = await rendre(<EcranArticle />);
    expect(screen.getByText('Les injections : quand revenir')).toBeTruthy();
    expect(screen.getByText(/tous les 3 mois \(13 semaines\)/)).toBeTruthy();
    expect(screen.getByText(/jusqu’à 4 semaines/)).toBeTruthy();
    expect(screen.queryByTestId('bandeau-non-valide')).toBeNull();
    await r.unmount();
    mockParams = { id: 'inconnu' };
    await rendre(<EcranArticle />);
    expect(screen.getByText('Article introuvable')).toBeTruthy();
  });

  it('en anglais, l’article s’affiche en français avec une mention', async () => {
    await act(async () => {
      await i18n.changeLanguage('en');
    });
    mockParams = { id: 'urgence' };
    await rendre(<EcranArticle />);
    expect(screen.getByText('This text is not available in English yet: it is shown in French.')).toBeTruthy();
    await act(async () => {
      await i18n.changeLanguage('fr');
    });
  });

  it('en lingala, l’article s’affiche en français avec une mention', async () => {
    await act(async () => {
      await i18n.changeLanguage('ln');
    });
    mockParams = { id: 'urgence' };
    await rendre(<EcranArticle />);
    expect(screen.getByText(/ezali na français/)).toBeTruthy();
    await act(async () => {
      await i18n.changeLanguage('fr');
    });
  });
});

describe('Trouver de l’aide et À propos', () => {
  it('annuaire vide : l’écran le dit et oriente vers le plus proche, sans adresse inventée', async () => {
    await rendre(<EcranAide />);
    expect(screen.getByTestId('aide-vide')).toBeTruthy();
    expect(screen.getByText(/centre de santé ou à la pharmacie la plus proche/)).toBeTruthy();
  });

  it('annuaire rempli : une carte par type, adresse et numéro tels que fournis', async () => {
    mockStructures = [
      {
        id: 's1',
        nom: 'Structure fictive de test',
        type: 'pharmacie',
        ville: 'Ville test',
        commune: 'Commune test',
        adresse: 'Adresse test',
        telephone: null,
        horaires: 'Horaires test',
        source: 'test',
        url_source: 'https://exemple.test',
        version: 1,
        statut: 'brouillon',
        valide_par: '',
        valide_le: '',
      },
    ];
    try {
      await rendre(<EcranAide />);
      expect(screen.getByTestId('aide-groupe-pharmacie')).toBeTruthy();
      expect(screen.getByText('Pharmacie')).toBeTruthy();
      expect(screen.getByText('Adresse test, Commune test, Ville test · Horaires test')).toBeTruthy();
      expect(screen.queryByTestId('bandeau-non-valide')).toBeNull();
      expect(screen.queryByTestId('aide-groupe-hopital')).toBeNull();
    } finally {
      mockStructures = null;
    }
  });

  it('limites, version des contenus et sources', async () => {
    await rendre(<EcranAPropos />);
    expect(screen.getByText(/ne remplace pas un avis médical/)).toBeTruthy();
    expect(screen.getByText('Contenus médicaux, version 1')).toBeTruthy();
    expect(screen.getByText(/0 validés sur 32/)).toBeTruthy();
    expect(screen.getByText('https://www.who.int/news-room/fact-sheets/detail/emergency-contraception')).toBeTruthy();
  });
});
