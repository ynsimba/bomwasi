import { act, fireEvent, screen } from '@testing-library/react-native';

import EcranSante from '../app/sante';
import { creerCoffreMemoire } from '@/data/coffre-type';
import type { Base } from '@/data/base';
import { DepotMemoire } from '@/data/depot-memoire';
import { ouvrirBase } from '@/data/ouvrir';
import { lireNombreSaisi, trierConstantes, validerMesure, type Constante } from '@/domain/sante';
import { useSession } from '@/features/session/session';
import i18n from '@/i18n';

import { rendre } from './outils/rendu';

jest.mock('@/data/ouvrir', () => ({ ouvrirBase: jest.fn(), effacerBase: jest.fn() }));
const mockRouteur = { push: jest.fn(), back: jest.fn(), replace: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouteur }));

const vide = { systolique: '', diastolique: '', temperature: '', saturation: '' };
const mesure = (id: string, date: string, heure: string, modifs: Partial<Constante> = {}): Constante => ({
  id,
  date,
  heure,
  systolique: null,
  diastolique: null,
  temperature: null,
  saturation: null,
  ...modifs,
});

describe('validation des constantes', () => {
  it('lit les nombres avec virgule ou point', () => {
    expect(lireNombreSaisi(' 37,2 ')).toBe(37.2);
    expect(lireNombreSaisi('37.2')).toBe(37.2);
    expect(lireNombreSaisi('')).toBeNull();
    expect(lireNombreSaisi('3a')).toBeNaN();
  });

  it('accepte une mesure partielle cohérente', () => {
    expect(validerMesure({ ...vide, temperature: '37,5' })).toEqual({
      ok: true,
      valeurs: { systolique: null, diastolique: null, temperature: 37.5, saturation: null },
    });
    expect(validerMesure({ systolique: '120', diastolique: '80', temperature: '', saturation: '98' })).toMatchObject({ ok: true });
  });

  it('refuse une mesure vide, hors bornes, mal écrite ou incohérente', () => {
    expect(validerMesure(vide)).toEqual({ ok: false, vide: true, erreurs: {} });
    expect(validerMesure({ ...vide, temperature: '370' })).toMatchObject({ ok: false, erreurs: { temperature: 'bornes' } });
    expect(validerMesure({ ...vide, temperature: '37,25' })).toMatchObject({ erreurs: { temperature: 'format' } });
    expect(validerMesure({ ...vide, saturation: '97,5' })).toMatchObject({ erreurs: { saturation: 'format' } });
    expect(validerMesure({ ...vide, saturation: 'x' })).toMatchObject({ erreurs: { saturation: 'format' } });
    expect(validerMesure({ ...vide, systolique: '120' })).toMatchObject({ erreurs: { diastolique: 'paire' } });
    expect(validerMesure({ ...vide, diastolique: '80' })).toMatchObject({ erreurs: { systolique: 'paire' } });
    expect(validerMesure({ ...vide, systolique: '80', diastolique: '90' })).toMatchObject({ erreurs: { diastolique: 'ordre' } });
    expect(validerMesure({ ...vide, systolique: '20', diastolique: '10' })).toMatchObject({ erreurs: { systolique: 'bornes' } });
  });

  it('historique de la plus récente à la plus ancienne', () => {
    const liste = [mesure('a', '2026-12-01', '08:00'), mesure('b', '2026-12-10', '07:00'), mesure('c', '2026-12-10', '21:00')];
    expect(trierConstantes(liste).map((m) => m.id)).toEqual(['c', 'b', 'a']);
  });
});

describe('écran Ma santé', () => {
  let depot: DepotMemoire;

  beforeEach(async () => {
    Object.values(mockRouteur).forEach((f) => f.mockClear());
    depot = new DepotMemoire();
    const base: Base = { depot, coffre: creerCoffreMemoire(), persistante: false, effacerTout: jest.fn(async () => undefined) };
    (ouvrirBase as jest.Mock).mockResolvedValue(base);
    await act(async () => {
      await i18n.changeLanguage('fr');
      await useSession.getState().demarrer();
      await useSession.getState().modifierReglages({ demarrageTermine: true });
      useSession.setState({ jour: '2026-12-14' });
    });
  });

  it('électrophorèse, groupe sanguin et état sérologique, « je ne sais pas » par défaut', async () => {
    await rendre(<EcranSante />);
    expect(screen.getByText(/Bomwasi ne les interprète pas/)).toBeTruthy();
    expect(screen.getByTestId('electrophorese-aucun').props.accessibilityState).toEqual({ checked: true });
    await fireEvent.press(screen.getByTestId('electrophorese-AS'));
    await fireEvent.press(screen.getByTestId('groupe-O+'));
    await fireEvent.press(screen.getByTestId('serologie-negatif'));
    expect(useSession.getState().reglages.sante).toEqual({
      electrophorese: 'AS',
      groupeSanguin: 'O+',
      serologieVih: 'negatif',
      depistageVihLe: null,
    });
    await fireEvent.press(screen.getByTestId('serologie-aucun'));
    expect(useSession.getState().reglages.sante.serologieVih).toBeNull();
    expect(screen.getByTestId('electrophorese-AS').props.accessibilityState).toEqual({ checked: true });
  });

  it('date du dernier dépistage : format vérifié, jamais dans le futur, effaçable', async () => {
    await rendre(<EcranSante />);
    const champ = screen.getByTestId('champ-depistage');
    await fireEvent.changeText(champ, '20261220');
    expect(screen.getByText('Cette date est dans le futur.')).toBeTruthy();
    await fireEvent(champ, 'blur');
    expect(useSession.getState().reglages.sante.depistageVihLe).toBeNull();
    await fireEvent.changeText(champ, '2026-13-01');
    expect(screen.getByText(/format AAAA-MM-JJ/)).toBeTruthy();
    await fireEvent.changeText(champ, '20260915');
    await fireEvent(champ, 'blur');
    expect(useSession.getState().reglages.sante.depistageVihLe).toBe('2026-09-15');
    await fireEvent.changeText(champ, '');
    await fireEvent(champ, 'blur');
    expect(useSession.getState().reglages.sante.depistageVihLe).toBeNull();
  });

  it('ajouter une mesure : erreurs lisibles, puis enregistrée dans l’historique', async () => {
    await rendre(<EcranSante />);
    expect(screen.getByText('Aucune mesure pour l’instant.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('constante-ajouter'));
    await fireEvent.press(screen.getByTestId('constante-enregistrer'));
    expect(screen.getByText('Entre au moins une valeur.')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('champ-systolique'), '120');
    await fireEvent.changeText(screen.getByTestId('champ-temperature'), '370');
    expect(screen.getByText('Entre les deux chiffres de la tension.')).toBeTruthy();
    expect(screen.getByText('Entre une valeur entre 30 et 45.')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('champ-diastolique'), '80');
    await fireEvent.changeText(screen.getByTestId('champ-temperature'), '37,2');
    await fireEvent.changeText(screen.getByTestId('champ-saturation'), '98');
    await fireEvent.press(screen.getByTestId('constante-enregistrer'));
    expect(screen.getByText('Mesure enregistrée.')).toBeTruthy();
    const [m] = useSession.getState().constantes;
    expect(m).toMatchObject({ date: '2026-12-14', systolique: 120, diastolique: 80, temperature: 37.2, saturation: 98 });
    expect(m?.heure).toMatch(/^\d{2}:\d{2}$/);
    expect(screen.getByText('120/80 mmHg · 37,2 °C · SpO2 98 %')).toBeTruthy();
  });

  it('historique paginé, détail et suppression confirmée', async () => {
    await act(async () => {
      for (let i = 1; i <= 12; i++) {
        const date = `2026-12-${String(i).padStart(2, '0')}`;
        await useSession.getState().ecrire((d) => d.enregistrerConstante(mesure(`m${i}`, date, '08:00', { saturation: 90 + (i % 10) })));
      }
    });
    await rendre(<EcranSante />);
    expect(screen.getByTestId('constante-m12')).toBeTruthy();
    expect(screen.queryByTestId('constante-m2')).toBeNull();
    await fireEvent.press(screen.getByTestId('constantes-plus'));
    expect(screen.getByTestId('constante-m1')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('constante-m12'));
    await fireEvent.press(screen.getByTestId('constante-supprimer'));
    expect(screen.getByText('Cette mesure sera supprimée de l’historique.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('constante-confirmer-suppression'));
    expect(useSession.getState().constantes.map((c) => c.id)).not.toContain('m12');
    expect(useSession.getState().constantes).toHaveLength(11);
  });
});
