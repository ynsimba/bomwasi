import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import i18n from '@/i18n';
import {
  aria,
  Bandeau,
  Bouton,
  CarteReglage,
  Champ,
  ChoixSegmente,
  ClavierPin,
  EtatVide,
  Feuille,
  iconesMetier,
  Interrupteur,
  LigneListe,
  Puce,
  SelecteurDate,
  Texte,
  usePreferences,
} from '@/ui';
import { jetons } from '@/ui/jetons';
import { classesTexte } from '@/ui/Texte';

afterEach(async () => {
  await act(async () => {
    await i18n.changeLanguage('fr');
  });
});

describe('Texte', () => {
  it('utilise Bricolage pour les titres en français et Noto Sans en lingala', async () => {
    expect(classesTexte('titre-1', 'fr')).toContain('font-titre-700');
    expect(classesTexte('titre-1', 'ln')).toContain('font-texte-600');
    expect(classesTexte('corps', 'ln')).toContain('font-texte-400');
  });

  it('annonce les titres comme en-têtes et plafonne la police à 200 %', async () => {
    await render(<Texte variante="titre-2">Bonjour</Texte>);
    const titre = screen.getByRole('header', { name: 'Bonjour' });
    expect(titre.props.maxFontSizeMultiplier).toBe(2);
  });
});

describe('Bouton', () => {
  it('déclenche son action', async () => {
    const action = jest.fn();
    await render(<Bouton libelle="Valider" onPress={action} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Valider' }));
    expect(action).toHaveBeenCalledTimes(1);
  });

  it('est inactif et occupé pendant le chargement', async () => {
    const action = jest.fn();
    await render(<Bouton libelle="Valider" onPress={action} chargement />);
    const bouton = screen.getByRole('button', { name: 'Valider' });
    expect(bouton.props.accessibilityState).toMatchObject({ disabled: true, busy: true });
    await fireEvent.press(bouton);
    expect(action).not.toHaveBeenCalled();
  });
});

describe('Puce', () => {
  it("expose l'état coché et réagit au toucher", async () => {
    const action = jest.fn();
    await render(<Puce libelle="Calme" selectionnee mode="radio" onPress={action} />);
    const puce = screen.getByRole('radio', { name: 'Calme' });
    expect(puce.props.accessibilityState).toMatchObject({ checked: true });
    await fireEvent.press(puce);
    expect(action).toHaveBeenCalled();
  });
});

describe('Champ', () => {
  it("affiche l'erreur en texte, pas seulement en couleur", async () => {
    await render(<Champ libelle="Surnom" erreur="20 caractères au maximum." value="" onChangeText={() => undefined} />);
    expect(screen.getByText('20 caractères au maximum.')).toBeTruthy();
    expect(screen.getByLabelText('Surnom').props.accessibilityHint).toContain('20 caractères');
  });

  it("affiche l'aide quand il n'y a pas d'erreur et transmet la saisie", async () => {
    const saisie = jest.fn();
    await render(<Champ libelle="Surnom" aide="Visible ici seulement." value="" onChangeText={saisie} />);
    expect(screen.getByText('Visible ici seulement.')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Surnom'), 'Mado');
    expect(saisie).toHaveBeenCalledWith('Mado');
  });
});

describe('ClavierPin', () => {
  it('rend les 6 chiffres puis vide la saisie', async () => {
    const complet = jest.fn();
    await render(<ClavierPin onComplet={complet} />);
    for (const c of ['1', '2', '3', '4', '5']) await fireEvent.press(screen.getByTestId(`pin-${c}`));
    expect(screen.getByTestId('pin-progression').props.accessibilityLabel).toBe('5 chiffres saisis sur 6');
    expect(complet).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('pin-0'));
    expect(complet).toHaveBeenCalledWith('123450');
    expect(screen.getByTestId('pin-progression').props.accessibilityLabel).toBe('0 chiffres saisis sur 6');
  });

  it('efface le dernier chiffre, ou tout par appui long', async () => {
    const complet = jest.fn();
    await render(<ClavierPin onComplet={complet} />);
    await fireEvent.press(screen.getByTestId('pin-7'));
    await fireEvent.press(screen.getByTestId('pin-8'));
    await fireEvent.press(screen.getByTestId('pin-effacer'));
    expect(screen.getByTestId('pin-progression').props.accessibilityLabel).toBe('1 chiffres saisis sur 6');
    await fireEvent(screen.getByTestId('pin-effacer'), 'longPress');
    expect(screen.getByTestId('pin-progression').props.accessibilityLabel).toBe('0 chiffres saisis sur 6');
  });

  it('ignore la saisie quand il est désactivé et propose la biométrie si fournie', async () => {
    const complet = jest.fn();
    const biometrie = jest.fn();
    await render(<ClavierPin onComplet={complet} onBiometrie={biometrie} erreur="Code incorrect." desactive />);
    expect(screen.getByText('Code incorrect.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('pin-1'));
    expect(screen.getByTestId('pin-progression').props.accessibilityLabel).toBe('0 chiffres saisis sur 6');
    expect(screen.getByRole('button', { name: "Utiliser l'empreinte ou le visage" })).toBeTruthy();
  });

  it('les points suivent la saisie : remplis, point courant, vides', async () => {
    await render(<ClavierPin onComplet={jest.fn()} />);
    expect(screen.queryByTestId('pin-point-0-rempli')).toBeNull();
    expect(screen.getByTestId('pin-point-0')).toHaveStyle({ borderColor: jetons.clair.pervenche });
    await fireEvent.press(screen.getByTestId('pin-4'));
    await fireEvent.press(screen.getByTestId('pin-2'));
    expect(screen.getByTestId('pin-point-0-rempli')).toBeTruthy();
    expect(screen.getByTestId('pin-point-1-rempli')).toBeTruthy();
    expect(screen.getByTestId('pin-point-2')).toHaveStyle({ borderColor: jetons.clair.pervenche });
    expect(screen.getByTestId('pin-point-3')).toHaveStyle({ borderColor: jetons.clair['encre-douce'] });
    await fireEvent.press(screen.getByTestId('pin-effacer'));
    expect(screen.queryByTestId('pin-point-1-rempli')).toBeNull();
    expect(screen.getByTestId('pin-point-1')).toHaveStyle({ borderColor: jetons.clair.pervenche });
  });

  it('en erreur, les points vides passent en terre', async () => {
    await render(<ClavierPin onComplet={jest.fn()} erreur="Code incorrect." />);
    expect(screen.getByTestId('pin-point-3')).toHaveStyle({ borderColor: jetons.clair.terre });
  });
});

describe('aria (web)', () => {
  it('traduit l’état accessible en attributs ARIA, sans clé superflue', () => {
    expect(aria({ checked: true, disabled: false })).toEqual({ 'aria-checked': true, 'aria-disabled': false });
    expect(aria({ selected: true, expanded: false })).toEqual({ 'aria-selected': true, 'aria-expanded': false });
    expect(aria({})).toEqual({});
  });

  it('sur iOS et Android, les attributs ARIA se fondent dans l’état accessible de la puce', async () => {
    await render(<Puce testID="p" libelle="Je ne sais pas" selectionnee onPress={() => undefined} />);
    expect(screen.getByTestId('p').props.accessibilityState).toMatchObject({ checked: true });
  });
});

describe('CarteReglage', () => {
  it('en-tête, contenu et lignes pleine largeur, fragments compris', async () => {
    await render(
      <CarteReglage
        testID="c"
        icone={iconesMetier.verrou}
        fond="bg-lilas"
        ton="indigo"
        titre="Code d’accès"
        aide="Aide"
        lignes={
          <>
            <>
              <LigneListe testID="l1" titre="Changer" />
              <LigneListe testID="l2" titre="Supprimer" />
            </>
            <LigneListe testID="l3" titre="Biométrie" />
          </>
        }
      >
        <Texte>Contenu</Texte>
      </CarteReglage>,
    );
    expect(screen.getByText('Code d’accès')).toBeTruthy();
    expect(screen.getByText('Aide')).toBeTruthy();
    expect(screen.getByText('Contenu')).toBeTruthy();
    for (const id of ['l1', 'l2', 'l3']) expect(screen.getByTestId(id)).toBeTruthy();
  });
});

describe('ChoixSegmente', () => {
  it('groupe radio : l’option choisie est cochée, un appui en choisit une autre', async () => {
    const choisir = jest.fn();
    await render(
      <ChoixSegmente
        testID="s"
        libelle="Thème"
        valeur="clair"
        onChoisir={choisir}
        options={[
          { valeur: 'clair', libelle: 'Clair', icone: iconesMetier.calendrier, testID: 's-clair' },
          { valeur: 'sombre', libelle: 'Sombre', visuel: () => <Texte>Aa</Texte>, testID: 's-sombre' },
        ]}
      />,
    );
    expect(screen.getByTestId('s').props.accessibilityRole).toBe('radiogroup');
    expect(screen.getByRole('radio', { name: 'Clair' }).props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByRole('radio', { name: 'Sombre' }).props.accessibilityState).toMatchObject({ checked: false });
    expect(screen.getByText('Aa')).toBeTruthy();
    expect(screen.getByTestId('s-pastille')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('s-sombre'));
    expect(choisir).toHaveBeenCalledWith('sombre');
  });
});

describe('Interrupteur', () => {
  it('toute la ligne est un switch qui bascule ; désactivé, rien ne se passe', async () => {
    const change = jest.fn();
    const { rerender } = await render(<Interrupteur testID="i" libelle="Rappel" aide="Chaque jour" valeur={false} onChange={change} />);
    const ligne = screen.getByRole('switch', { name: 'Rappel' });
    expect(ligne.props.accessibilityState).toMatchObject({ checked: false });
    expect(screen.getByText('Chaque jour')).toBeTruthy();
    await fireEvent.press(ligne);
    expect(change).toHaveBeenCalledWith(true);
    await rerender(<Interrupteur testID="i" libelle="Rappel" valeur onChange={change} desactive />);
    expect(screen.getByTestId('i').props.accessibilityState).toMatchObject({ checked: true, disabled: true });
    await fireEvent.press(screen.getByTestId('i'));
    expect(change).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('i-pastille')).toBeTruthy();
  });
});

describe('SelecteurDate', () => {
  it('choisit une date civile et annonce le jour en toutes lettres', async () => {
    const choix = jest.fn();
    await render(<SelecteurDate valeur={null} onChange={choix} aujourdhui="2026-03-12" />);
    expect(screen.getByText('Mars 2026')).toBeTruthy();
    const jour = screen.getByTestId('jour-2026-03-14');
    expect(jour.props.accessibilityLabel).toBe('samedi 14 mars 2026');
    expect(screen.getByTestId('jour-2026-03-12').props.accessibilityLabel).toBe("jeudi 12 mars 2026, aujourd'hui");
    await fireEvent.press(jour);
    expect(choix).toHaveBeenCalledWith('2026-03-14');
  });

  it('respecte les bornes et la navigation entre mois', async () => {
    const choix = jest.fn();
    await render(<SelecteurDate valeur="2026-03-12" onChange={choix} min="2026-03-05" max="2026-04-10" aujourdhui="2026-03-12" />);
    expect(screen.getByRole('button', { name: 'Mois précédent' }).props.accessibilityState).toMatchObject({ disabled: true });
    const avant = screen.getByTestId('jour-2026-03-04');
    expect(avant.props.accessibilityLabel).toContain('indisponible');
    await fireEvent.press(avant);
    expect(choix).not.toHaveBeenCalled();
    expect(screen.getByTestId('jour-2026-03-12').props.accessibilityState).toMatchObject({ selected: true });

    await fireEvent.press(screen.getByRole('button', { name: 'Mois suivant' }));
    expect(screen.getByText('Avril 2026')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mois suivant' }).props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(screen.getByRole('button', { name: 'Mois précédent' }));
    expect(screen.getByText('Mars 2026')).toBeTruthy();
  });

  it('affiche les mois en lingala', async () => {
    await act(async () => {
      await i18n.changeLanguage('ln');
    });
    await render(<SelecteurDate valeur={null} onChange={() => undefined} aujourdhui="2026-03-12" />);
    expect(screen.getByText('Sánzá ya mísáto 2026')).toBeTruthy();
    expect(screen.getByTestId('jour-2026-03-14').props.accessibilityLabel).toBe('mpɔ́sɔ, 14 sánzá ya mísáto 2026');
  });
});

describe('Bandeau, LigneListe, EtatVide, Feuille', () => {
  it('le bandeau « non validé » porte toujours son titre', async () => {
    await render(<Bandeau ton="non-valide" message="En attente de relecture." />);
    expect(screen.getByText('Non validé')).toBeTruthy();
    expect(screen.getByLabelText('Non validé. En attente de relecture.')).toBeTruthy();
  });

  it('une ligne avec action est un bouton, sans action elle est informative', async () => {
    const action = jest.fn();
    await render(
      <>
        <LigneListe titre="Date choisie" valeur="Aucune" onPress={action} icone={iconesMetier.calendrier} />
        <LigneListe titre="Version" sousTitre="Application" valeur="1.0.0" />
      </>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Date choisie, Aucune' }));
    expect(action).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /Version/ })).toBeNull();
    expect(screen.getByLabelText('Version, Application, 1.0.0')).toBeTruthy();
  });

  it("l'état vide propose une action", async () => {
    const action = jest.fn();
    await render(
      <EtatVide
        icone={iconesMetier.calendrier}
        titre="Rien ici"
        message="Commence par une date."
        action={{ libelle: 'Choisir', onPress: action }}
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Choisir' }));
    expect(action).toHaveBeenCalled();
  });

  it('la feuille se ferme par la croix', async () => {
    const fermer = jest.fn();
    await render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 360, height: 800 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <Feuille visible titre="Choisir une date" onFermer={fermer}>
          <Texte>Contenu</Texte>
        </Feuille>
      </SafeAreaProvider>,
    );
    expect(screen.getByText('Contenu')).toBeTruthy();
    const boutons = screen.getAllByRole('button', { name: 'Fermer' });
    await fireEvent.press(boutons[boutons.length - 1]!);
    expect(fermer).toHaveBeenCalled();
  });
});

describe('préférences', () => {
  it('change la langue de l’interface', async () => {
    await act(async () => {
      usePreferences.getState().choisirLangue('ln');
    });
    expect(i18n.language).toBe('ln');
    expect(usePreferences.getState().langue).toBe('ln');
  });

  it('mémorise le choix de thème', async () => {
    act(() => usePreferences.getState().choisirTheme('sombre'));
    expect(usePreferences.getState().theme).toBe('sombre');
    act(() => usePreferences.getState().choisirTheme('systeme'));
    expect(usePreferences.getState().theme).toBe('systeme');
  });
});
