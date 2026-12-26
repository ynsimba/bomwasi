import type { ComponentType } from 'react';
import { act } from '@testing-library/react-native';
import type { ReactTestRendererJSON } from 'react-test-renderer';

import Aujourdhui from '../app/(onglets)/aujourdhui';
import Calendrier from '../app/(onglets)/calendrier';
import Contraception from '../app/(onglets)/contraception';
import Moi from '../app/(onglets)/moi';
import Compte from '../app/(demarrage)/compte';
import Connexion from '../app/(demarrage)/connexion';
import CreerCompte from '../app/(demarrage)/creer-compte';
import Presentation from '../app/(demarrage)/presentation';
import DemarrageContraception from '../app/(demarrage)/contraception';
import MonCycle from '../app/(demarrage)/mon-cycle';
import Naissance from '../app/(demarrage)/naissance';
import APropos from '../app/a-propos';
import Aide from '../app/aide';
import Article from '../app/article/[id]';
import Comprendre from '../app/comprendre';
import Donnees from '../app/donnees';
import Methode from '../app/methode';
import Oubli from '../app/oubli';
import Profil from '../app/profil';
import Rappels from '../app/rappels';
import Rapport from '../app/rapport';
import DetailRapport from '../app/rapports/[id]';
import HistoriqueRapports from '../app/rapports/index';
import Sante from '../app/sante';
import Securite from '../app/securite';
import Tendances from '../app/tendances';
import UrgenceSituation from '../app/urgence/[id]';
import UrgenceSaisie from '../app/urgence/index';
import PasVoulu from '../app/urgence/pas-voulu';
import type { Base } from '@/data/base';
import { creerCoffreMemoire } from '@/data/coffre-type';
import { DepotMemoire } from '@/data/depot-memoire';
import { ouvrirBase } from '@/data/ouvrir';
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
jest.mock('@/features/confidentialite/biometrie', () => ({
  biometrieDisponible: jest.fn(async () => false),
  typeBiometrie: jest.fn(async () => null),
  estVisage: () => false,
  authentifierBiometrie: jest.fn(async () => false),
}));

let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn(), canGoBack: () => true }),
    useLocalSearchParams: () => mockParams,
    useFocusEffect: (cb: () => void) => useEffect(cb, [cb]),
  };
});

/** Rôles qui exigent un nom accessible (lu par TalkBack). */
const ROLES_INTERACTIFS = new Set(['button', 'link', 'switch', 'radio', 'checkbox', 'tab', 'adjustable', 'menuitem', 'togglebutton']);

interface Probleme {
  ecran: string;
  quoi: string;
}

function texteDe(n: ReactTestRendererJSON | string): string {
  if (typeof n === 'string') return n;
  return (n.children ?? []).map(texteDe).join('');
}

function estCache(props: Record<string, unknown>): boolean {
  return (
    props.accessibilityElementsHidden === true ||
    props.importantForAccessibility === 'no-hide-descendants' ||
    props['aria-hidden'] === true
  );
}

/** Parcourt l'arbre rendu et relève ce qui gênerait TalkBack ou la police à 200 %. */
function auditer(ecran: string, racine: ReactTestRendererJSON | ReactTestRendererJSON[] | null): Probleme[] {
  const problemes: Probleme[] = [];
  // `etiquete` : un parent accessible porte déjà un libellé, que TalkBack lit à la place du texte visuel.
  const visiter = (n: ReactTestRendererJSON | string, cache: boolean, etiquete: boolean) => {
    if (typeof n === 'string') return;
    const props = n.props as Record<string, unknown>;
    const masque = cache || estCache(props);
    const role = (props.accessibilityRole ?? props.role) as string | undefined;
    const porteLibelle = etiquete || (props.accessible === true && Boolean(props.accessibilityLabel)) || Boolean(role && props.accessibilityLabel);
    if (!masque && role && ROLES_INTERACTIFS.has(role)) {
      const nom = String(props.accessibilityLabel ?? props['aria-label'] ?? '').trim() || texteDe(n).trim();
      if (!nom) problemes.push({ ecran, quoi: `${role} sans nom (testID ${String(props.testID ?? '?')})` });
    }
    if (n.type === 'TextInput' && !props.accessibilityLabel) {
      problemes.push({ ecran, quoi: `champ sans libellé (testID ${String(props.testID ?? '?')})` });
    }
    if ((n.type === 'Text' || n.type === 'TextInput') && typeof props.maxFontSizeMultiplier === 'number') {
      const max = props.maxFontSizeMultiplier;
      // Un visuel de taille fixe (case, anneau) peut plafonner son texte s'il est lu par un libellé ; jamais sous 1,25×.
      const exception = porteLibelle && max >= 1.25;
      if (max > 0 && max < 2 && !exception) problemes.push({ ecran, quoi: `texte bloqué à ${max}× (« ${texteDe(n).slice(0, 30)} »)` });
    }
    (n.children ?? []).forEach((c) => visiter(c, masque, porteLibelle));
  };
  const racines = racine === null ? [] : Array.isArray(racine) ? racine : [racine];
  racines.forEach((r) => visiter(r, false, false));
  return problemes;
}

const JOUR = '2026-12-14';

beforeAll(async () => {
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
  // Données qui ouvrent le plus d'états : pilule combinée, plaquette, cycles notés, deux rapports.
  await useSession.getState().ecrire(async (d) => {
    await d.enregistrerMethode({ id: 'm1', type: 'pilule_combinee', sousType: null, debut: '2026-11-01', fin: null, dureeMois: null });
    await d.enregistrerPlaquette({ id: 'p1', methodeId: 'm1', format: '21', debut: '2026-12-01' });
    for (const date of ['2026-10-05', '2026-10-06', '2026-11-02', '2026-11-03', '2026-12-01', '2026-12-02']) {
      await d.enregistrerJour({ date, flux: 'moyen', douleur: null, humeur: null, symptomes: [], note: null });
    }
    await d.enregistrerRapport({ id: 'r1', date: JOUR, heure: '08:00', raison: null, priseUrgence: null, protege: false, partenaire: 'Jean' }, []);
    await d.enregistrerConstante({ id: 'c1', date: JOUR, heure: '08:00', systolique: 118, diastolique: 76, temperature: 36.8, saturation: 98 });
    await d.modifierReglages({ sante: { electrophorese: 'AS', groupeSanguin: 'O+', serologieVih: 'negatif', depistageVihLe: '2026-06-01' } });
    await d.enregistrerRapport({ id: 'r2', date: '2026-12-10', heure: '22:00', raison: null, priseUrgence: null, protege: true, partenaire: null }, []);
  });
});

// Toujours trois éléments : avec un paramètre de moins, Jest prendrait le dernier argument pour `done`.
const ecrans: [string, ComponentType, Record<string, string>][] = [
  ['présentation', Presentation, {}],
  ['compte', Compte, {}],
  ['créer un compte', CreerCompte, {}],
  ['connexion', Connexion, {}],
  ['naissance', Naissance, {}],
  ['mon cycle', MonCycle, {}],
  ['contraception (démarrage)', DemarrageContraception, {}],
  ['aujourd’hui', Aujourdhui, {}],
  ['calendrier', Calendrier, {}],
  ['contraception', Contraception, {}],
  ['moi', Moi, {}],
  ['tendances', Tendances, {}],
  ['profil', Profil, {}],
  ['sécurité', Securite, {}],
  ['ma santé', Sante, {}],
  ['rappels', Rappels, {}],
  ['méthode', Methode, {}],
  ['oubli', Oubli, {}],
  ['noter un rapport', Rapport, {}],
  ['historique des rapports', HistoriqueRapports, {}],
  ['détail d’un rapport', DetailRapport, { id: 'r1' }],
  ['saisie d’urgence', UrgenceSaisie, {}],
  ['situation d’urgence', UrgenceSituation, { id: 'r1' }],
  ['rapport non voulu', PasVoulu, {}],
  ['mes données', Donnees, {}],
  ['comprendre', Comprendre, {}],
  ['article', Article, { id: 'urgence' }],
  ['aide', Aide, {}],
  ['à propos', APropos, {}],
];

describe('accessibilité de tous les écrans (SPEC §12)', () => {
  it.each(ecrans)('%s : chaque commande a un nom, aucun texte n’est bloqué sous 200 %', async (nom, Ecran, params) => {
    mockParams = params;
    const rendu = await rendre(<Ecran />);
    expect(auditer(nom, rendu.toJSON())).toEqual([]);
  });

  it('l’audit repère bien un bouton sans nom et un texte bloqué', () => {
    const faux = {
      type: 'View',
      props: {},
      children: [
        { type: 'View', props: { accessibilityRole: 'button', testID: 'x' }, children: null },
        { type: 'Text', props: { maxFontSizeMultiplier: 1.2 }, children: ['petit'] },
        { type: 'View', props: { accessibilityElementsHidden: true }, children: [{ type: 'View', props: { accessibilityRole: 'button' }, children: null }] },
      ],
    } as unknown as ReactTestRendererJSON;
    expect(auditer('faux', faux).map((p) => p.quoi)).toEqual(['button sans nom (testID x)', 'texte bloqué à 1.2× (« petit »)']);
  });
});
