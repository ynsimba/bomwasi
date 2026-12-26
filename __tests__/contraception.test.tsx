import { act, fireEvent, screen } from '@testing-library/react-native';

import Aujourdhui from '../app/(onglets)/aujourdhui';
import Contraception from '../app/(onglets)/contraception';
import EcranMethode from '../app/methode';
import EcranOubli from '../app/oubli';
import EcranRapport from '../app/rapport';
import DetailRapport from '../app/rapports/[id]';
import HistoriqueRapports from '../app/rapports/index';
import EcranRappels from '../app/rappels';
import UrgenceSituation from '../app/urgence/[id]';
import UrgenceSaisie from '../app/urgence/index';
import UrgencePasVoulu from '../app/urgence/pas-voulu';
import type { Base } from '@/data/base';
import { creerCoffreMemoire } from '@/data/coffre-type';
import { DepotMemoire } from '@/data/depot-memoire';
import { ouvrirBase } from '@/data/ouvrir';
import type { Methode, Rapport } from '@/domain/types';
import * as notifications from '@/features/contraception/notifications';
import { useSynchroRappels } from '@/features/contraception/synchro';
import { useSession } from '@/features/session/session';
import i18n from '@/i18n';

import { rendre } from './outils/rendu';

jest.mock('@/data/ouvrir', () => ({ ouvrirBase: jest.fn(), effacerBase: jest.fn() }));
jest.mock('@/features/contraception/notifications', () => ({
  configurerNotifications: jest.fn(async () => undefined),
  lirePermission: jest.fn(async () => 'refusee'),
  demanderPermission: jest.fn(async () => 'refusee'),
  alarmesExactesAccordees: jest.fn(async () => true),
  demanderAlarmesExactes: jest.fn(async () => true),
  ouvrirReglagesSysteme: jest.fn(),
  synchroniserNotifications: jest.fn(async () => undefined),
}));

const mockRouteur = { push: jest.fn(), back: jest.fn(), replace: jest.fn() };
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    useRouter: () => mockRouteur,
    useLocalSearchParams: () => mockParams,
    useFocusEffect: (cb: () => void) => useEffect(cb, [cb]),
  };
});

const JOUR = '2026-12-14';

/** Seule l'horloge est simulée ; les minuteries restent réelles pour le rendu asynchrone. */
function figerHorloge(iso: string) {
  jest.useFakeTimers({
    now: new Date(iso),
    doNotFake: [
      'setTimeout',
      'clearTimeout',
      'setInterval',
      'clearInterval',
      'setImmediate',
      'clearImmediate',
      'nextTick',
      'queueMicrotask',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'requestIdleCallback',
      'cancelIdleCallback',
      'hrtime',
      'performance',
    ],
  });
}

async function ajouterMethode(m: Partial<Methode> & Pick<Methode, 'type'>) {
  await useSession.getState().ecrire((d) =>
    d.enregistrerMethode({ id: 'm1', sousType: null, debut: '2026-11-01', fin: null, dureeMois: null, ...m }),
  );
}

beforeEach(async () => {
  jest.useRealTimers();
  mockParams = {};
  Object.values(mockRouteur).forEach((f) => f.mockClear());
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
    useSession.setState({ jour: JOUR });
  });
});

afterAll(() => jest.useRealTimers());

describe('onglet Contraception', () => {
  it('sans méthode : invite à noter une méthode, accès à l’urgence et aux rappels', async () => {
    await rendre(<Contraception />);
    expect(screen.getByText('Aucune méthode notée')).toBeTruthy();
    expect(screen.queryByTestId('lien-oubli')).toBeNull();
    await fireEvent.press(screen.getByTestId('lien-urgence'));
    expect(mockRouteur.push).toHaveBeenCalledWith('/urgence');
    await fireEvent.press(screen.getByTestId('changer-methode'));
    expect(mockRouteur.push).toHaveBeenCalledWith('/methode');
    // Sans rappel programmé : la ligne le dit, la cloche n'a pas de point.
    expect(screen.getByTestId('lien-rappels').props.accessibilityLabel).toBe('Mes rappels, Aucun rappel programmé');
    expect(screen.getByTestId('cloche')).toBeTruthy();
    expect(screen.queryByTestId('cloche-active')).toBeNull();
  });

  it('pilule combinée : commencer une plaquette, confirmer une prise puis l’annuler', async () => {
    await ajouterMethode({ type: 'pilule_combinee' });
    await rendre(<Contraception />);
    await fireEvent.press(screen.getByTestId('plaquette-ouvrir'));
    await fireEvent.press(screen.getByTestId('format-28'));
    await fireEvent.press(screen.getByTestId('jour-2026-12-10'));
    await fireEvent.press(screen.getByTestId('plaquette-commencer'));
    expect(useSession.getState().plaquettes).toMatchObject([{ format: '28', debut: '2026-12-10', methodeId: 'm1' }]);

    // 14/12 = comprimé 5 ; les comprimés 22 à 28 n'ont pas d'hormone ; le comprimé 6 est à venir.
    expect(screen.getByTestId('comprime-5').props.accessibilityLabel).toContain('à prendre aujourd’hui');
    expect(screen.getByTestId('comprime-22').props.accessibilityLabel).toContain('sans hormone');
    expect(screen.getByTestId('comprime-6').props.accessibilityState).toMatchObject({ disabled: true });

    await fireEvent.press(screen.getByTestId('comprime-5'));
    expect(useSession.getState().prises).toMatchObject([{ jour: 5 }]);
    expect(screen.getByText('Comprimé 5 confirmé.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('annuler-prise'));
    expect(useSession.getState().prises).toEqual([]);

    await fireEvent.press(screen.getByTestId('lien-oubli'));
    expect(mockRouteur.push).toHaveBeenCalledWith('/oubli');
  });

  it('alerte de renouvellement 7 jours avant la fin', async () => {
    await ajouterMethode({ type: 'pilule_combinee' });
    await useSession
      .getState()
      .ecrire((d) => d.enregistrerPlaquette({ id: 'p1', methodeId: 'm1', format: '21', debut: '2026-11-27' }));
    await rendre(<Contraception />);
    expect(screen.getByTestId('alerte-renouvellement')).toBeTruthy();
    expect(screen.getByText(/7 jours de pause/)).toBeTruthy();
  });

  it('injection : échéance calculée, proche ou dépassée ; durée inconnue', async () => {
    await ajouterMethode({ type: 'injection', debut: '2026-09-20', dureeMois: 3 });
    const r1 = await rendre(<Contraception />);
    expect(screen.getByText('Prochaine date : dimanche 20 décembre 2026')).toBeTruthy();
    expect(screen.getByText('Dans 6 jours')).toBeTruthy();
    expect(screen.getByTestId('echeance-proche')).toBeTruthy();
    await r1.unmount();

    await ajouterMethode({ type: 'injection', debut: '2026-08-01', dureeMois: 3 });
    const r2 = await rendre(<Contraception />);
    expect(screen.getByTestId('echeance-depassee')).toBeTruthy();
    await r2.unmount();

    await ajouterMethode({ type: 'implant', dureeMois: null });
    await rendre(<Contraception />);
    await fireEvent.press(screen.getByTestId('echeance-a-renseigner'));
    expect(mockRouteur.push).toHaveBeenCalledWith({ pathname: '/methode', params: { modifier: '1' } });
  });
});

describe('écran Ma méthode', () => {
  it('changer de méthode clôt la précédente et enregistre la durée', async () => {
    await ajouterMethode({ type: 'pilule_combinee' });
    await rendre(<EcranMethode />);
    await fireEvent.press(screen.getByTestId('choix-implant'));
    await fireEvent.press(screen.getByTestId('duree-inconnue'));
    await fireEvent.press(screen.getByTestId('methode-duree-plus'));
    await fireEvent.press(screen.getByTestId('methode-enregistrer'));
    const methodes = useSession.getState().methodes;
    expect(methodes).toHaveLength(2);
    expect(methodes.find((m) => m.id === 'm1')?.fin).toBe('2026-12-13');
    expect(methodes.find((m) => m.id !== 'm1')).toMatchObject({ type: 'implant', debut: JOUR, dureeMois: 24, fin: null });
    expect(mockRouteur.back).toHaveBeenCalled();
  });

  it('modifier la méthode en cours : sous-type de pilule progestative', async () => {
    mockParams = { modifier: '1' };
    await ajouterMethode({ type: 'pilule_progestative' });
    await rendre(<EcranMethode />);
    expect(screen.getByTestId('sous-type-nsp').props.accessibilityState).toMatchObject({ checked: true });
    await fireEvent.press(screen.getByTestId('sous-type-desogestrel'));
    await fireEvent.press(screen.getByTestId('methode-enregistrer'));
    expect(useSession.getState().methodes).toEqual([
      { id: 'm1', type: 'pilule_progestative', sousType: 'desogestrel', debut: '2026-11-01', fin: null, dureeMois: null },
    ]);
  });
});

describe('écran J’ai oublié une pilule', () => {
  it('combinée : trois oublis en dernière semaine, dosage inconnu, rapport récent', async () => {
    await ajouterMethode({ type: 'pilule_combinee' });
    await useSession
      .getState()
      .ecrire((d) => d.enregistrerPlaquette({ id: 'p1', methodeId: 'm1', format: '28', debut: '2026-11-27' }));
    await rendre(<EcranOubli />);
    // Aucune prise confirmée : 17 comprimés passés non confirmés (plafonné à 7), le premier est le n° 1.
    expect(screen.getByTestId('oubli-calculer').props.accessibilityState).toMatchObject({ disabled: true });
    for (let i = 0; i < 4; i += 1) await fireEvent.press(screen.getByTestId('oubli-nombre-moins'));
    for (let i = 0; i < 15; i += 1) await fireEvent.press(screen.getByTestId('oubli-position-plus'));
    await fireEvent.press(screen.getByTestId('dose-nsp'));
    await fireEvent.press(screen.getByTestId('oubli-rapport-oui'));
    await fireEvent.press(screen.getByTestId('oubli-calculer'));
    expect(screen.getByTestId('medical-oubli.combinee.important')).toBeTruthy();
    expect(screen.getByText(/Pendant les 7 prochains jours/)).toBeTruthy();
    expect(screen.getByTestId('medical-oubli.combinee.derniereSemaine')).toBeTruthy();
    expect(screen.getByTestId('medical-oubli.urgence')).toHaveTextContent(/dans les 5 derniers jours/);
    expect(screen.queryByTestId('bandeau-non-valide')).toBeNull();
    await fireEvent.press(screen.getByTestId('oubli-vers-urgence'));
    expect(mockRouteur.push).toHaveBeenCalledWith('/urgence');
  });

  it('combinée faible dose : un oubli reste léger, deux deviennent importants', async () => {
    await ajouterMethode({ type: 'pilule_combinee' });
    await rendre(<EcranOubli />);
    await fireEvent.press(screen.getByTestId('dose-faible'));
    await fireEvent.press(screen.getByTestId('oubli-rapport-non'));
    await fireEvent.press(screen.getByTestId('oubli-calculer'));
    expect(screen.getByTestId('medical-oubli.combinee.leger')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('oubli-nombre-plus'));
    await fireEvent.press(screen.getByTestId('oubli-calculer'));
    expect(screen.getByTestId('medical-oubli.combinee.important')).toBeTruthy();
    expect(screen.queryByTestId('oubli-vers-urgence')).toBeNull();
  });

  it('progestative au désogestrel : 5 h de retard reste dans le délai ; type inconnu : seuil de 3 h', async () => {
    await ajouterMethode({ type: 'pilule_progestative', sousType: 'desogestrel' });
    const r = await rendre(<EcranOubli />);
    expect(screen.getByText(/un retard de 12 h ou plus/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('oubli-heures-plus'));
    await fireEvent.press(screen.getByTestId('oubli-heures-plus'));
    await fireEvent.press(screen.getByTestId('oubli-rapport-non'));
    await fireEvent.press(screen.getByTestId('oubli-calculer'));
    expect(screen.getByTestId('medical-oubli.progestative.dansDelai')).toBeTruthy();
    await r.unmount();

    await ajouterMethode({ type: 'pilule_progestative', sousType: null });
    await rendre(<EcranOubli />);
    expect(screen.getByText(/un retard de 3 h ou plus/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('oubli-rapport-oui'));
    await fireEvent.press(screen.getByTestId('oubli-calculer'));
    expect(screen.getByTestId('medical-oubli.progestative.retard')).toBeTruthy();
    expect(screen.getByText(/Pendant les 2 prochains jours/)).toBeTruthy();
  });

  it('sans pilule : état vide', async () => {
    await rendre(<EcranOubli />);
    expect(screen.getByText('Aucune pilule notée')).toBeTruthy();
  });
});

describe('parcours d’urgence', () => {
  it('enregistre le rapport et ses rappels, puis ouvre la situation', async () => {
    figerHorloge('2026-12-14T12:02:00');
    await rendre(<UrgenceSaisie />);
    await fireEvent.press(screen.getByTestId('raison-preservatif'));
    await fireEvent.press(screen.getByTestId('urgence-continuer'));
    const { rapports, ponctuels } = useSession.getState();
    expect(rapports).toMatchObject([{ date: JOUR, heure: '12:00', raison: 'preservatif', priseUrgence: null, protege: false, partenaire: null }]);
    // Toutes les 2 h jusqu'à 120 h (pause la nuit), puis le test à 21 jours (D64).
    expect(ponctuels.at(-1)?.type).toBe('test');
    expect(ponctuels.filter((p) => p.type === 'point')).toHaveLength(39);
    expect(ponctuels[0]?.quand).toEqual(new Date(2026, 11, 14, 14, 0));
    expect(notifications.demanderPermission).toHaveBeenCalled();
    expect(mockRouteur.replace).toHaveBeenCalledWith({ pathname: '/urgence/[id]', params: { id: rapports[0]?.id } });
  });

  it('refuse une heure future', async () => {
    figerHorloge('2026-12-14T12:02:00');
    await rendre(<UrgenceSaisie />);
    await fireEvent.press(screen.getByTestId('urgence-heure-heures-plus'));
    await fireEvent.press(screen.getByTestId('urgence-continuer'));
    expect(screen.getByTestId('urgence-erreur')).toBeTruthy();
    expect(useSession.getState().rapports).toEqual([]);
  });

  describe('limites 71 h 59, 72 h, 119 h 59 et 120 h', () => {
    const rapport: Rapport = { id: 'r1', date: '2026-12-10', heure: '12:00', raison: null, priseUrgence: null, protege: false, partenaire: null };
    const cas: [string, string, { vih: boolean; contraception: boolean }][] = [
      ['71 h 59', '2026-12-13T11:59:00', { vih: true, contraception: true }],
      ['72 h', '2026-12-13T12:00:00', { vih: false, contraception: true }],
      ['119 h 59', '2026-12-15T11:59:00', { vih: false, contraception: true }],
      ['120 h', '2026-12-15T12:00:00', { vih: false, contraception: false }],
    ];
    it.each(cas)('%s', async (_nom, maintenant, attendu) => {
      await useSession.getState().ecrire((d) => d.enregistrerRapport(rapport, []));
      mockParams = { id: 'r1' };
      figerHorloge(maintenant);
      await rendre(<UrgenceSituation />);
      expect(!!screen.queryByTestId('section-vih')).toBe(attendu.vih);
      expect(!!screen.queryByTestId('section-contraception')).toBe(attendu.contraception);
      expect(!!screen.queryByTestId('section-soignant')).toBe(!attendu.contraception);
      expect(screen.getByTestId('medical-urgence.ist')).toBeTruthy();
      expect(screen.queryAllByTestId('bandeau-non-valide', { includeHiddenElements: true })).toHaveLength(0);
      expect(screen.getByText(/test de grossesse à partir du jeudi 31 décembre 2026/)).toBeTruthy();
      expect(screen.getByTestId('lien-pas-voulu')).toBeTruthy();
    });
  });

  it('affiche le temps écoulé et restant, puis supprime le rapport en deux temps', async () => {
    await useSession
      .getState()
      .ecrire((d) => d.enregistrerRapport({ id: 'r1', date: '2026-12-14', heure: '08:00', raison: null, priseUrgence: null, protege: false, partenaire: null }, []));
    mockParams = { id: 'r1' };
    figerHorloge('2026-12-14T10:30:00');
    await rendre(<UrgenceSituation />);
    expect(screen.getByText('Il y a 2 heures.')).toBeTruthy();
    expect(screen.getByText('Il reste environ 117 heures pour la contraception d’urgence.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('urgence-supprimer'));
    await fireEvent.press(screen.getByTestId('urgence-confirmer-suppression'));
    expect(useSession.getState().rapports).toEqual([]);
  });

  it('« Ce rapport n’était pas voulu » : sobre et rien n’est enregistré', async () => {
    await rendre(<UrgencePasVoulu />);
    expect(screen.getByText(/n’est pas de ta faute/)).toBeTruthy();
    expect(screen.getByText('Rien n’est enregistré sur cet écran.')).toBeTruthy();
    expect(useSession.getState().rapports).toEqual([]);
  });
});

describe('noter un rapport (D64, D65)', () => {
  it('« Oui » : le rapport protégé est gardé avec son partenaire, sans rappel', async () => {
    figerHorloge('2026-12-14T21:47:00');
    await rendre(<EcranRapport />);
    await fireEvent.changeText(screen.getByTestId('rapport-partenaire'), '  Jean   Paul ');
    await fireEvent.press(screen.getByTestId('rapport-oui'));
    expect(screen.getByTestId('rapport-bravo')).toBeTruthy();
    expect(screen.getByText('Félicitations !')).toBeTruthy();
    expect(useSession.getState().rapports).toMatchObject([
      { date: JOUR, heure: '21:45', raison: null, priseUrgence: null, protege: true, partenaire: 'Jean Paul' },
    ]);
    expect(useSession.getState().ponctuels).toEqual([]);
    await fireEvent.press(screen.getByTestId('rapport-voir-historique'));
    expect(mockRouteur.replace).toHaveBeenCalledWith('/rapports');
    await fireEvent.press(screen.getByTestId('rapport-terminer'));
    expect(mockRouteur.back).toHaveBeenCalled();
  });

  it('refuse une heure future', async () => {
    figerHorloge('2026-12-14T12:02:00');
    await rendre(<EcranRapport />);
    await fireEvent.press(screen.getByTestId('rapport-heure-heures-plus'));
    await fireEvent.press(screen.getByTestId('rapport-oui'));
    expect(screen.getByTestId('rapport-erreur')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('rapport-non'));
    expect(mockRouteur.replace).not.toHaveBeenCalled();
    expect(useSession.getState().rapports).toEqual([]);
  });

  it('« Non » : ouvre le parcours d’urgence prérempli, qui garde le partenaire', async () => {
    figerHorloge('2026-12-14T12:02:00');
    await rendre(<EcranRapport />);
    await fireEvent.press(screen.getByTestId('rapport-heure-heures-moins'));
    await fireEvent.changeText(screen.getByTestId('rapport-partenaire'), 'Mado');
    await fireEvent.press(screen.getByTestId('rapport-non'));
    expect(useSession.getState().rapports).toEqual([]);
    expect(mockRouteur.replace).toHaveBeenCalledWith({
      pathname: '/urgence',
      params: { date: JOUR, heure: '11:00', partenaire: 'Mado' },
    });

    mockParams = { date: JOUR, heure: '11:00', partenaire: 'Mado' };
    await rendre(<UrgenceSaisie />);
    await fireEvent.press(screen.getByTestId('urgence-continuer'));
    expect(useSession.getState().rapports).toMatchObject([{ heure: '11:00', protege: false, partenaire: 'Mado' }]);
  });

  it('ignore des paramètres d’urgence invalides', async () => {
    figerHorloge('2026-12-14T12:02:00');
    mockParams = { date: '2020-01-01', heure: '99:99' };
    await rendre(<UrgenceSaisie />);
    await fireEvent.press(screen.getByTestId('urgence-continuer'));
    expect(useSession.getState().rapports).toMatchObject([{ date: JOUR, heure: '12:00', partenaire: null }]);
  });

  it('noter la prise arrête les rappels toutes les 2 h ; annuler les rétablit', async () => {
    figerHorloge('2026-12-14T12:02:00');
    await rendre(<UrgenceSaisie />);
    await fireEvent.press(screen.getByTestId('raison-preservatif'));
    await fireEvent.press(screen.getByTestId('urgence-continuer'));
    const id = useSession.getState().rapports[0]!.id;
    mockParams = { id };
    figerHorloge('2026-12-14T15:30:00');
    await rendre(<UrgenceSituation />);
    await fireEvent.press(screen.getByTestId('prise-faite'));
    const apres = useSession.getState();
    expect(apres.rapports[0]?.priseUrgence).toBe(new Date(2026, 11, 14, 15, 30).toISOString());
    expect(apres.ponctuels.map((p) => p.type)).toEqual(['test']);
    expect(screen.getByText(/Notée le lundi 14 décembre 2026 à 15 h 30/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('prise-annuler'));
    const retour = useSession.getState();
    expect(retour.rapports[0]?.priseUrgence).toBeNull();
    expect(retour.ponctuels[0]?.quand).toEqual(new Date(2026, 11, 14, 16, 0));
    expect(retour.ponctuels.filter((p) => p.type === 'point').length).toBeGreaterThan(30);
  });

  it('l’accueil propose « Un petit point t’attend » tant que la prise n’est pas notée', async () => {
    await useSession
      .getState()
      .ecrire((d) => d.enregistrerRapport({ id: 'r1', date: JOUR, heure: '08:00', raison: 'sans_methode', priseUrgence: null, protege: false, partenaire: null }, []));
    figerHorloge('2026-12-14T10:00:00');
    await rendre(<Aujourdhui />);
    await fireEvent.press(screen.getByTestId('carte-point-attend'));
    expect(mockRouteur.push).toHaveBeenCalledWith({ pathname: '/urgence/[id]', params: { id: 'r1' } });
  });

  it('l’accueil ne la montre plus une fois la prise notée', async () => {
    await useSession.getState().ecrire((d) =>
      d.enregistrerRapport(
        { id: 'r1', date: JOUR, heure: '08:00', raison: 'sans_methode', priseUrgence: '2026-12-14T09:00:00.000Z', protege: false, partenaire: null },
        [],
      ),
    );
    figerHorloge('2026-12-14T10:00:00');
    await rendre(<Aujourdhui />);
    expect(screen.queryByTestId('carte-point-attend')).toBeNull();
  });
});

describe('historique des rapports (D65)', () => {
  const protege = { id: 'a', date: '2026-12-10', heure: '22:00', raison: null, priseUrgence: null, protege: true, partenaire: 'Jean' };
  const nonProtege = { id: 'b', date: '2026-11-28', heure: '08:30', raison: null, priseUrgence: null, protege: false, partenaire: null };

  async function noter() {
    await useSession.getState().ecrire(async (d) => {
      await d.enregistrerRapport(protege, []);
      await d.enregistrerRapport(nonProtege, [{ id: 'urgence-b-0', quand: new Date(2026, 11, 18, 9), type: 'test' }]);
    });
  }

  it('l’onglet Contraception mène à l’historique et résume les rapports', async () => {
    await rendre(<Contraception />);
    expect(screen.getByText('Dates, heures et partenaires des rapports notés')).toBeTruthy();
    await noter();
    expect(await screen.findByText('2 rapports notés, le dernier le 10 décembre')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('lien-historique-rapports'));
    expect(mockRouteur.push).toHaveBeenCalledWith('/rapports');
  });

  it('vide : propose de noter un rapport', async () => {
    await rendre(<HistoriqueRapports />);
    expect(screen.getByText('Aucun rapport noté')).toBeTruthy();
    await fireEvent.press(screen.getByText('Noter un rapport'));
    expect(mockRouteur.push).toHaveBeenCalledWith('/rapport');
  });

  it('liste par mois, avec date, heure, partenaire et protection écrite', async () => {
    await noter();
    await rendre(<HistoriqueRapports />);
    expect(screen.getByText('Décembre 2026')).toBeTruthy();
    expect(screen.getByText('Novembre 2026')).toBeTruthy();
    expect(screen.getByText('jeudi 10 décembre à 22 h')).toBeTruthy();
    expect(screen.getByText('Protégé · Avec Jean')).toBeTruthy();
    expect(screen.getByText('Non protégé')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('historique-b'));
    expect(mockRouteur.push).toHaveBeenCalledWith({ pathname: '/rapports/[id]', params: { id: 'b' } });
  });

  it('des années de rapports : 12 mois d’abord, puis 12 de plus à chaque appui', async () => {
    await useSession.getState().ecrire(async (d) => {
      for (let i = 0; i < 30; i++) {
        const mois = new Date(2026, 11 - i, 5);
        const date = `${mois.getFullYear()}-${String(mois.getMonth() + 1).padStart(2, '0')}-05`;
        await d.enregistrerRapport({ ...protege, id: `m${i}`, date }, []);
      }
    });
    await rendre(<HistoriqueRapports />);
    expect(screen.getByTestId('historique-mois-2026-01')).toBeTruthy();
    expect(screen.queryByTestId('historique-mois-2025-12')).toBeNull();
    await fireEvent.press(screen.getByTestId('historique-plus-anciens'));
    expect(screen.getByTestId('historique-mois-2025-01')).toBeTruthy();
    expect(screen.queryByTestId('historique-mois-2024-12')).toBeNull();
    await fireEvent.press(screen.getByText('Mois précédents'));
    expect(screen.getByTestId('historique-mois-2024-07')).toBeTruthy();
    expect(screen.queryByTestId('historique-plus-anciens')).toBeNull();
  });

  it('détail : modifier le partenaire garde les rappels, puis supprimer', async () => {
    await noter();
    mockParams = { id: 'b' };
    figerHorloge('2026-11-28T10:00:00');
    await rendre(<DetailRapport />);
    expect(screen.getByText('Non protégé')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('detail-voir-suivi'));
    expect(mockRouteur.push).toHaveBeenCalledWith({ pathname: '/urgence/[id]', params: { id: 'b' } });

    await fireEvent.changeText(screen.getByTestId('detail-partenaire'), 'Mado');
    await fireEvent.press(screen.getByTestId('detail-enregistrer-partenaire'));
    expect(useSession.getState().rapports.find((r) => r.id === 'b')?.partenaire).toBe('Mado');
    expect(screen.getByTestId('detail-partenaire-enregistre', { includeHiddenElements: true })).toBeTruthy();
    // Rappels recalculés : toutes les 2 h depuis 08:30, puis le test.
    const ponctuels = useSession.getState().ponctuels;
    expect(ponctuels[0]?.quand).toEqual(new Date(2026, 10, 28, 10, 30));
    expect(ponctuels.at(-1)?.type).toBe('test');

    await fireEvent.press(screen.getByTestId('detail-supprimer'));
    await fireEvent.press(screen.getByTestId('detail-confirmer-suppression'));
    expect(useSession.getState().rapports.map((r) => r.id)).toEqual(['a']);
    expect(useSession.getState().ponctuels).toEqual([]);
    expect(mockRouteur.back).toHaveBeenCalled();
  });

  it('détail d’un rapport protégé : pas de suivi d’urgence, partenaire effaçable', async () => {
    await noter();
    mockParams = { id: 'a' };
    await rendre(<DetailRapport />);
    expect(screen.getByText('Aucun rappel n’est programmé pour ce rapport.')).toBeTruthy();
    expect(screen.queryByTestId('detail-voir-suivi')).toBeNull();
    await fireEvent.changeText(screen.getByTestId('detail-partenaire'), '   ');
    await fireEvent.press(screen.getByTestId('detail-enregistrer-partenaire'));
    expect(useSession.getState().rapports.find((r) => r.id === 'a')?.partenaire).toBeNull();
  });

  it('détail introuvable', async () => {
    mockParams = { id: 'zzz' };
    await rendre(<DetailRapport />);
    expect(screen.getByText('Rapport introuvable')).toBeTruthy();
  });
});

describe('écran Rappels', () => {
  it('permission refusée : le rappel reste désactivé et la marche à suivre s’affiche', async () => {
    await rendre(<EcranRappels />);
    await fireEvent.press(screen.getByTestId('rappel-quotidien'));
    expect(notifications.demanderPermission).toHaveBeenCalled();
    expect(useSession.getState().reglages.rappels.quotidienActif).toBe(false);
    expect(screen.getByTestId('rappels-refuses')).toBeTruthy();
  });

  it('permission accordée : rappel activé, heure réglable, aperçu neutre, nom masquable', async () => {
    (notifications.lirePermission as jest.Mock).mockResolvedValueOnce('accordee');
    (notifications.demanderPermission as jest.Mock).mockResolvedValueOnce('accordee');
    (notifications.alarmesExactesAccordees as jest.Mock).mockResolvedValue(false);
    await rendre(<EcranRappels />);
    await fireEvent.press(screen.getByTestId('rappel-quotidien'));
    expect(useSession.getState().reglages.rappels.quotidienActif).toBe(true);
    expect(screen.getByTestId('rappels-alarmes-exactes')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('rappel-heure-heures-moins'));
    expect(useSession.getState().reglages.rappels.heure).toBe('19:00');
    expect(screen.getByTestId('rappel-heure-affichee', { includeHiddenElements: true })).toHaveTextContent('19 h');
    expect(screen.getByText('Bomwasi : ton rappel de 19 h')).toBeTruthy();
    expect(screen.getByText('Bomwasi : un petit point t’attend')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('masquer-nom'));
    expect(screen.getByText('Ton rappel de 19 h')).toBeTruthy();
    (notifications.alarmesExactesAccordees as jest.Mock).mockResolvedValue(true);
  });
});

describe('synchronisation des notifications', () => {
  function Sonde() {
    useSynchroRappels();
    return null;
  }

  it('reprogramme le plan à l’ouverture avec des textes neutres', async () => {
    await useSession.getState().modifierReglages({
      rappels: { quotidienActif: true, heure: '20:00', relances: false, renouvellement: false, echeance: false },
      masquerNom: true,
    });
    await act(async () => {
      useSession.setState({ phase: 'pret' });
    });
    const synchro = notifications.synchroniserNotifications as jest.Mock;
    synchro.mockClear();
    await rendre(<Sonde />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(synchro).toHaveBeenCalled();
    const [plan, texte] = synchro.mock.calls.at(-1) as [{ nature: string }[], (r: unknown) => string];
    expect(plan.length).toBeGreaterThan(0);
    expect(plan.every((r) => r.nature === 'quotidien')).toBe(true);
    expect(texte(plan[0])).toBe('Ton rappel de 20 h');
  });
});
