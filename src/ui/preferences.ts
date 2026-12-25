import { colorScheme } from 'nativewind';
import { create } from 'zustand';

import i18n, { langueAppareil, type Langue } from '@/i18n';

export type ChoixTheme = 'systeme' | 'clair' | 'sombre';

/** Taille du texte dans l'application (D24), en plus de la taille système. */
export type EchelleTexte = 1 | 1.15 | 1.3;

const versNativewind = {
  systeme: 'system',
  clair: 'light',
  sombre: 'dark',
} as const;

interface Preferences {
  theme: ChoixTheme;
  langue: Langue;
  echelle: EchelleTexte;
  choisirTheme: (theme: ChoixTheme) => void;
  choisirLangue: (langue: Langue) => void;
  choisirEchelle: (echelle: EchelleTexte) => void;
}

/**
 * Préférences d'affichage (état d'interface). Leur persistance dans la table
 * `reglages` arrive avec la base chiffrée (phase 2).
 */
export const usePreferences = create<Preferences>()((set) => ({
  theme: 'systeme',
  langue: langueAppareil(),
  echelle: 1,
  choisirTheme: (theme) => {
    colorScheme.set(versNativewind[theme]);
    set({ theme });
  },
  choisirLangue: (langue) => {
    void i18n.changeLanguage(langue);
    set({ langue });
  },
  choisirEchelle: (echelle) => set({ echelle }),
}));
