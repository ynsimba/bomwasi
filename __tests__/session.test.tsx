import { randomBytes } from 'node:crypto';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { ErreurBaseIllisible, type Base } from '@/data/base';
import { creerCoffreMemoire } from '@/data/coffre-type';
import { DepotMemoire } from '@/data/depot-memoire';
import { ErreurVersionBase } from '@/data/migrations';
import { ouvrirBase } from '@/data/ouvrir';
import { authentifier, typeBiometrie } from '@/features/confidentialite/biometrie';
import { definirPin } from '@/features/confidentialite/pin';
import { libelleAttente, Verrou } from '@/features/confidentialite/Verrou';
import { bornesAnnee, brouillonInitial, nettoyerPseudo, terminerDemarrage } from '@/features/session/demarrage';
import { estHormonale, methodeCourante, plaquetteEnCours, predictionDe } from '@/features/session/selecteurs';
import { useSession } from '@/features/session/session';
import i18n from '@/i18n';
import type { Methode } from '@/domain/types';

import { rendre } from './outils/rendu';

jest.mock('@/data/ouvrir', () => ({ ouvrirBase: jest.fn(), effacerBase: jest.fn() }));
jest.mock('@/features/confidentialite/biometrie', () => ({
  biometrieDisponible: jest.fn(async () => false),
  typeBiometrie: jest.fn(async () => null),
  estVisage: (t: string | null) => t === 'faceId' || t === 'visage',
  authentifier: jest.fn(async () => false),
}));

const ouvrir = ouvrirBase as jest.MockedFunction<typeof ouvrirBase>;
const aleatoire = (n: number) => new Uint8Array(randomBytes(n));

function nouvelleBase(): Base {
  const depot = new DepotMemoire();
  const coffre = creerCoffreMemoire();
  const base: Base = {
    depot,
    coffre,
    persistante: false,
    effacerTout: jest.fn(async () => {
      await depot.toutEffacer();
      await coffre.effacer('bomwasi.pin');
    }),
  };
  return base;
}

beforeEach(async () => {
  ouvrir.mockReset();
  await act(async () => {
    await i18n.changeLanguage('fr');
  });
});

describe('machine d’état de la session', () => {
  it('premier lancement : démarrage puis prêt', async () => {
    const base = nouvelleBase();
    ouvrir.mockResolvedValue(base);
    await useSession.getState().demarrer();
    expect(useSession.getState().phase).toBe('demarrage');
    expect(useSession.getState().verrouille).toBe(false);

    await terminerDemarrage(
      base.depot,
      { ...brouillonInitial(), langue: 'ln', derniereRegles: '2026-12-01', dureeCycle: 30, methode: 'pilule_progestative' },
      '2026-12-10',
      { nouvelId: () => 'm1' },
    );
    await useSession.getState().recharger();
    const s = useSession.getState();
    expect(s.phase).toBe('pret');
    expect(s.reglages).toMatchObject({ langue: 'ln', dureeCycle: 30, demarrageTermine: true });
    expect(s.journal).toEqual([expect.objectContaining({ date: '2026-12-01', flux: 'indetermine' })]);
    expect(s.methodes).toEqual([expect.objectContaining({ id: 'm1', sousType: 'classique', debut: '2026-12-10' })]);
  });

  it('sans méthode ni date : rien n’est créé', async () => {
    const base = nouvelleBase();
    await base.depot.modifierReglages({ biometrie: true, pseudo: 'Amani' });
    await terminerDemarrage(base.depot, brouillonInitial(), '2026-12-10', { nouvelId: () => 'x' });
    expect(await base.depot.lireJournal()).toEqual([]);
    expect(await base.depot.lireMethodes()).toEqual([]);
    // Le compte (biométrie, pseudo) choisi avant les questions est conservé.
    expect(await base.depot.lireReglages()).toMatchObject({ biometrie: true, pseudo: 'Amani' });
  });

  it('avec un PIN : verrouillée à l’ouverture, puis déverrouillage', async () => {
    const base = nouvelleBase();
    await base.depot.modifierReglages({ demarrageTermine: true });
    await definirPin(base.coffre, '135790', aleatoire);
    ouvrir.mockResolvedValue(base);
    await useSession.getState().demarrer();
    expect(useSession.getState()).toMatchObject({ phase: 'pret', pinActif: true, verrouille: true });
    useSession.getState().deverrouiller();
    expect(useSession.getState().verrouille).toBe(false);
    useSession.getState().verrouiller();
    expect(useSession.getState().verrouille).toBe(true);
  });

  it('compte créé mais questions non terminées : le code est demandé à la réouverture (D74)', async () => {
    const base = nouvelleBase();
    await definirPin(base.coffre, '135790', aleatoire);
    ouvrir.mockResolvedValue(base);
    await useSession.getState().demarrer();
    expect(useSession.getState()).toMatchObject({ phase: 'demarrage', pinActif: true, verrouille: true });
  });

  it('sans PIN, verrouiller ne fait rien', async () => {
    ouvrir.mockResolvedValue(nouvelleBase());
    await useSession.getState().demarrer();
    useSession.getState().verrouiller();
    expect(useSession.getState().verrouille).toBe(false);
  });

  it.each([
    [new ErreurBaseIllisible(), 'illisible'],
    [new ErreurVersionBase(9), 'version'],
    [new Error('autre'), 'inconnue'],
  ])('erreur d’ouverture %#', async (e, attendu) => {
    ouvrir.mockRejectedValue(e);
    await useSession.getState().demarrer();
    expect(useSession.getState()).toMatchObject({ phase: 'erreur', erreur: attendu, base: null });
  });

  it('écritures et effacement total', async () => {
    const base = nouvelleBase();
    ouvrir.mockResolvedValue(base);
    await useSession.getState().demarrer();
    await useSession.getState().modifierReglages({ demarrageTermine: true, dureeRegles: 4 });
    expect(useSession.getState().phase).toBe('pret');
    await useSession.getState().ecrire((d) => d.definirExclusion('2026-09-01', true));
    expect([...useSession.getState().exclusions]).toEqual(['2026-09-01']);
    await useSession.getState().effacerTout();
    expect(base.effacerTout).toHaveBeenCalled();
    expect(useSession.getState()).toMatchObject({ phase: 'demarrage', pinActif: false });
  });

  it('écrire sans base ouverte échoue', async () => {
    ouvrir.mockRejectedValue(new Error('x'));
    await useSession.getState().demarrer();
    await expect(useSession.getState().ecrire(async () => undefined)).rejects.toThrow();
    await useSession.getState().recharger();
    await useSession.getState().actualiserPin();
    useSession.getState().rafraichirJour();
    expect(useSession.getState().phase).toBe('erreur');
  });
});

describe('sélecteurs', () => {
  const m = (id: string, debut: string, fin: string | null, type: Methode['type'] = 'pilule_combinee'): Methode => ({
    id,
    type,
    sousType: null,
    debut,
    fin,
    dureeMois: null,
  });

  it('méthode courante et caractère hormonal', () => {
    const liste = [m('a', '2026-01-01', '2026-06-30'), m('b', '2026-07-01', null, 'diu_cuivre')];
    expect(methodeCourante(liste, '2026-03-01')?.id).toBe('a');
    expect(methodeCourante(liste, '2026-12-01')?.id).toBe('b');
    expect(methodeCourante(liste, '2025-12-01')).toBeNull();
    expect(estHormonale(liste[0] ?? null)).toBe(true);
    expect(estHormonale(liste[1] ?? null)).toBe(false);
    expect(estHormonale(null)).toBe(false);
  });

  it('prédiction sans fertilité sous méthode hormonale', () => {
    const d = {
      journal: [{ date: '2026-12-01', flux: 'moyen' as const, douleur: null, humeur: null, symptomes: [], note: null }],
      exclusions: new Set<string>(),
      reglages: { ...useSession.getState().reglages, dureeCycle: 30 },
      methodes: [m('a', '2026-01-01', null)],
    };
    const p = predictionDe(d, '2026-12-05');
    expect(p?.dureePrevue).toBe(30);
    expect(p?.fertilite).toBeNull();
  });

  it('plaquette en cours seulement pour une pilule', () => {
    const plaquettes = [{ id: 'p', methodeId: 'a', format: '21' as const, debut: '2026-12-01' }];
    expect(plaquetteEnCours({ methodes: [m('a', '2026-01-01', null)], plaquettes }, '2026-12-05')?.id).toBe('p');
    expect(plaquetteEnCours({ methodes: [m('a', '2026-01-01', null, 'implant')], plaquettes }, '2026-12-05')).toBeNull();
  });

  it('prénom ou surnom : espaces réduits, 30 caractères au plus, vide refusé', () => {
    expect(nettoyerPseudo('  Amani   Neema ')).toBe('Amani Neema');
    expect(nettoyerPseudo('   ')).toBeNull();
    expect(nettoyerPseudo('a'.repeat(40))).toHaveLength(30);
  });

  it('bornes de l’année de naissance', () => {
    expect(bornesAnnee(2026)).toEqual({ min: 1956, max: 2018 });
  });
});

describe('écran de verrouillage', () => {
  async function preparer(pseudo = '') {
    const base = nouvelleBase();
    await base.depot.modifierReglages({ demarrageTermine: true, pseudo });
    await definirPin(base.coffre, '135790', aleatoire);
    ouvrir.mockResolvedValue(base);
    await useSession.getState().demarrer();
    return base;
  }

  const saisir = async (pin: string) => {
    for (const c of pin) await fireEvent.press(screen.getByTestId(`pin-${c}`));
  };

  it('refuse un mauvais code puis accepte le bon', async () => {
    await preparer();
    await rendre(<Verrou />);
    await saisir('000000');
    expect(await screen.findByText('Code incorrect.')).toBeTruthy();
    await saisir('135790');
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });
    expect(useSession.getState().verrouille).toBe(false);
  });

  it('se connecter : salue le compte par son prénom, sinon sans prénom', async () => {
    await preparer();
    await rendre(<Verrou />);
    expect(screen.getByLabelText('Bomwasi')).toBeTruthy();
    expect(screen.getByText('Se connecter')).toBeTruthy();
    expect(screen.getByText('Bon retour')).toBeTruthy();
  });

  it('se connecter avec un prénom', async () => {
    await preparer('Amani');
    await rendre(<Verrou />);
    expect(screen.getByText('Bon retour, Amani')).toBeTruthy();
  });

  it('propose l’effacement en deux étapes si le code est oublié', async () => {
    await preparer();
    await rendre(<Verrou />);
    await fireEvent.press(screen.getByTestId('code-oublie'));
    expect(screen.getByText('Code oublié')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('effacement-etape1'));
    expect(screen.getByText('Effacer toutes les données ?')).toBeTruthy();
  });

  describe('biométrie (D79)', () => {
    const auth = authentifier as jest.Mock;
    const type = typeBiometrie as jest.Mock;
    let ecouteurs: ((e: AppStateStatus) => void)[] = [];

    beforeEach(() => {
      ecouteurs = [];
      jest.spyOn(AppState, 'addEventListener').mockImplementation((_e, f) => {
        ecouteurs.push(f as (e: AppStateStatus) => void);
        return { remove: () => (ecouteurs = ecouteurs.filter((g) => g !== f)) };
      });
      auth.mockReset();
      type.mockReset();
    });
    afterEach(() => jest.restoreAllMocks());

    const changer = async (etat: AppStateStatus) => {
      await act(async () => {
        ecouteurs.forEach((f) => f(etat));
        await new Promise((r) => setTimeout(r, 10));
      });
    };

    it('Face ID demandé à l’affichage ; touche nommée pour le lecteur d’écran', async () => {
      type.mockResolvedValue('faceId');
      auth.mockResolvedValue(true);
      const base = await preparer();
      await base.depot.modifierReglages({ biometrie: true });
      await useSession.getState().recharger();
      useSession.getState().verrouiller();
      await rendre(<Verrou />);
      await changer('active');
      expect(auth).toHaveBeenCalledTimes(1);
      expect(auth).toHaveBeenCalledWith('Déverrouiller Bomwasi', 'Annuler');
      expect(useSession.getState().verrouille).toBe(false);
    });

    it('annulée puis retour dans l’application : redemandée ; la fenêtre Face ID (« inactive ») ne relance rien', async () => {
      type.mockResolvedValue('touchId');
      auth.mockResolvedValue(false);
      const base = await preparer();
      await base.depot.modifierReglages({ biometrie: true });
      await useSession.getState().recharger();
      useSession.getState().verrouiller();
      await rendre(<Verrou />);
      await changer('inactive');
      expect(auth).toHaveBeenCalledTimes(1);
      expect(screen.getByLabelText('Utiliser Touch ID')).toBeTruthy();
      await changer('active');
      expect(auth).toHaveBeenCalledTimes(1);
      await changer('background');
      auth.mockResolvedValue(true);
      await changer('active');
      expect(auth).toHaveBeenCalledTimes(2);
      expect(useSession.getState().verrouille).toBe(false);
    });

    it('la touche relance la demande ; le code reste utilisable', async () => {
      type.mockResolvedValue('empreinte');
      auth.mockResolvedValue(false);
      const base = await preparer();
      await base.depot.modifierReglages({ biometrie: true });
      await useSession.getState().recharger();
      useSession.getState().verrouiller();
      await rendre(<Verrou />);
      await changer('active');
      await fireEvent.press(screen.getByLabelText('Utiliser l’empreinte digitale'));
      expect(auth).toHaveBeenCalledTimes(2);
      await saisir('135790');
      await act(async () => {
        await new Promise((r) => setTimeout(r, 50));
      });
      expect(useSession.getState().verrouille).toBe(false);
    });

    it('désactivée ou absente de l’appareil : ni demande ni touche', async () => {
      type.mockResolvedValue(null);
      const base = await preparer();
      await base.depot.modifierReglages({ biometrie: true });
      await useSession.getState().recharger();
      useSession.getState().verrouiller();
      await rendre(<Verrou />);
      await changer('active');
      expect(auth).not.toHaveBeenCalled();
      expect(screen.queryByTestId('pin-biometrie')).toBeNull();
    });
  });

  it('nom de la biométrie selon l’appareil', () => {
    const reel = jest.requireActual<typeof import('@/features/confidentialite/biometrie')>('@/features/confidentialite/biometrie');
    const [EMPREINTE, VISAGE, IRIS] = [1, 2, 3] as const;
    expect(reel.choisirTypeBiometrie('ios', [VISAGE])).toBe('faceId');
    expect(reel.choisirTypeBiometrie('ios', [EMPREINTE])).toBe('touchId');
    expect(reel.choisirTypeBiometrie('ios', [])).toBe('autre');
    expect(reel.choisirTypeBiometrie('android', [EMPREINTE])).toBe('empreinte');
    expect(reel.choisirTypeBiometrie('android', [VISAGE])).toBe('visage');
    expect(reel.choisirTypeBiometrie('android', [EMPREINTE, VISAGE])).toBe('autre');
    expect(reel.choisirTypeBiometrie('android', [IRIS])).toBe('autre');
    expect(reel.estVisage('faceId')).toBe(true);
    expect(reel.estVisage('empreinte')).toBe(false);
  });

  it('durée d’attente lisible', () => {
    const t = (cle: string, o: { n: number }) => `${o.n}${cle === 'duree.secondes' ? 's' : 'min'}`;
    expect(libelleAttente(30_000, t)).toBe('30s');
    expect(libelleAttente(1_920_000, t)).toBe('32min');
  });
});
