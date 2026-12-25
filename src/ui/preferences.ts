import { colorScheme } from 'nativewind';
import { create } from 'zustand';

import i18n, { langueAppareil, type Langue } from '@/i18n';

export type ChoixTheme = 'systeme' | 'clair' | 'sombre';

const versNativewind = {
  systeme: 'system',
  clair: 'light',
  sombre: 'dark',
} as const;

interface Preferences {
  theme: ChoixTheme;
  langue: Langue;
  choisirTheme: (theme: ChoixTheme) => void;
  choisirLangue: (langue: Langue) => void;
}

/**
 * Préférences d'affichage (état d'interface). Leur persistance dans la table
 * `reglages` arrive avec la base chiffrée (phase 2).
 */
export const usePreferences = create<Preferences>()((set) => ({
  theme: 'systeme',
  langue: langueAppareil(),
  choisirTheme: (theme) => {
    colorScheme.set(versNativewind[theme]);
    set({ theme });
  },
  choisirLangue: (langue) => {
    void i18n.changeLanguage(langue);
    set({ langue });
  },
}));
