import { useColorScheme } from 'nativewind';

import { jetons, type Palette, type Schema } from './jetons';

/** Schéma actif (système ou choix manuel), tel que l'applique NativeWind. */
export function useSchema(): Schema {
  const { colorScheme } = useColorScheme();
  return colorScheme === 'dark' ? 'sombre' : 'clair';
}

/** Couleurs en valeur brute, pour SVG, icônes et barre d'état. */
export function useCouleurs(): Palette {
  return jetons[useSchema()];
}
