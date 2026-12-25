/**
 * Miroir JavaScript des variables de global.css, pour les contextes qui
 * n'acceptent pas de classes (SVG, icônes, barre d'état, placeholder).
 * Seul fichier TypeScript autorisé à contenir des valeurs hexadécimales.
 */
export const nomsJetons = [
  'fond',
  'surface',
  'encre',
  'encre-douce',
  'indigo',
  'sur-indigo',
  'terre',
  'ocre',
  'ocre-texte',
  'feuille',
  'voile',
] as const;

export type NomJeton = (typeof nomsJetons)[number];
export type Schema = 'clair' | 'sombre';
export type Palette = Readonly<Record<NomJeton, string>>;

export const jetons: Readonly<Record<Schema, Palette>> = {
  clair: {
    fond: '#FBF6EE',
    surface: '#FFFFFF',
    encre: '#1D2733',
    'encre-douce': '#5A6370',
    indigo: '#1F4B6E',
    'sur-indigo': '#FFFFFF',
    terre: '#AE4029',
    ocre: '#E0A33A',
    'ocre-texte': '#80560B',
    feuille: '#4A6E50',
    voile: '#1D2733',
  },
  sombre: {
    fond: '#14202B',
    surface: '#1E2D3A',
    encre: '#F4ECE0',
    'encre-douce': '#A9B4BF',
    indigo: '#8FBBDD',
    'sur-indigo': '#14202B',
    terre: '#E8866D',
    ocre: '#E9B658',
    'ocre-texte': '#E9B658',
    feuille: '#93BD99',
    voile: '#14202B',
  },
};
