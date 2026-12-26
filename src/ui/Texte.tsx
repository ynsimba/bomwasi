import { Text, type TextProps } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { Langue } from '@/i18n';

import type { NomJeton } from './jetons';
import { usePreferences } from './preferences';

export type VarianteTexte =
  | 'grand'
  | 'titre-1'
  | 'titre-2'
  | 'titre-3'
  | 'corps'
  | 'corps-fort'
  | 'etiquette'
  | 'petit';

export type TonTexte = Extract<
  NomJeton,
  'encre' | 'encre-douce' | 'indigo' | 'sur-indigo' | 'terre' | 'ocre-texte' | 'feuille'
>;

/** Échelle 48/54 (chiffre de l'anneau), 32/38, 24/30, 18/26, 16/24, 14/20 : rien sous 14. */
const tailles: Record<VarianteTexte, string> = {
  grand: 'text-grand',
  'titre-1': 'text-titre-1',
  'titre-2': 'text-titre-2',
  'titre-3': 'text-titre-3',
  corps: 'text-corps',
  'corps-fort': 'text-corps',
  etiquette: 'text-corps',
  petit: 'text-petit',
};

const famillesFr: Record<VarianteTexte, string> = {
  grand: 'font-titre-600',
  'titre-1': 'font-titre-700',
  'titre-2': 'font-titre-600',
  'titre-3': 'font-titre-600',
  corps: 'font-texte-400',
  'corps-fort': 'font-texte-600',
  etiquette: 'font-texte-500',
  petit: 'font-texte-400',
};

/** Bricolage Grotesque n'a pas ɛ ni ɔ : le lingala est tout en Noto Sans (DECISIONS D2). */
const famillesLn: Record<VarianteTexte, string> = {
  ...famillesFr,
  grand: 'font-texte-600',
  'titre-1': 'font-texte-600',
  'titre-2': 'font-texte-600',
  'titre-3': 'font-texte-600',
};

const tons: Record<TonTexte, string> = {
  encre: 'text-encre',
  'encre-douce': 'text-encre-douce',
  indigo: 'text-indigo',
  'sur-indigo': 'text-sur-indigo',
  terre: 'text-terre',
  'ocre-texte': 'text-ocre-texte',
  feuille: 'text-feuille',
};

/** Taille et interligne de base (px), identiques à tailwind.config.js. */
const metriques: Record<VarianteTexte, readonly [number, number]> = {
  grand: [48, 54],
  'titre-1': [32, 38],
  'titre-2': [24, 30],
  'titre-3': [18, 26],
  corps: [16, 24],
  'corps-fort': [16, 24],
  etiquette: [16, 24],
  petit: [14, 20],
};

/** Agrandissement total (application × système) plafonné à 200 %. */
export const AGRANDISSEMENT_MAX = 2;

const titres: ReadonlySet<VarianteTexte> = new Set(['titre-1', 'titre-2', 'titre-3']);

export function langueActive(code: string | undefined): Langue {
  return code === 'ln' || code === 'en' ? code : 'fr';
}

/** Classes de taille et de famille, réutilisées par les champs de saisie. */
export function classesTexte(variante: VarianteTexte, langue: Langue): string {
  const familles = langue === 'ln' ? famillesLn : famillesFr;
  return `${tailles[variante]} ${familles[variante]}`;
}

export interface PropsTexte extends TextProps {
  variante?: VarianteTexte;
  ton?: TonTexte;
  /** Force une langue (sinon celle de l'interface). */
  langue?: Langue;
  className?: string;
}

export function Texte({
  variante = 'corps',
  ton = 'encre',
  langue,
  className,
  accessibilityRole,
  style,
  ...reste
}: PropsTexte) {
  const { i18n } = useTranslation();
  const echelle = usePreferences((s) => s.echelle);
  const l = langue ?? langueActive(i18n.language);
  const [taille, interligne] = metriques[variante];
  const agrandi = echelle === 1 ? null : { fontSize: taille * echelle, lineHeight: interligne * echelle };
  return (
    <Text
      maxFontSizeMultiplier={AGRANDISSEMENT_MAX / echelle}
      style={agrandi ? [agrandi, style] : style}
      accessibilityRole={accessibilityRole ?? (titres.has(variante) ? 'header' : undefined)}
      className={[classesTexte(variante, l), tons[ton], className].filter(Boolean).join(' ')}
      {...reste}
    />
  );
}
