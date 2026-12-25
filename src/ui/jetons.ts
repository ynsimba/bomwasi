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
  'rose',
  'rose-pale',
  'bleu',
  'pervenche',
  'lilas',
  'peche',
  'citron',
] as const;

export type NomJeton = (typeof nomsJetons)[number];
export type Schema = 'clair' | 'sombre';
export type Palette = Readonly<Record<NomJeton, string>>;

export const jetons: Readonly<Record<Schema, Palette>> = {
  clair: {
    fond: '#FFFFFF',
    surface: '#F4F4F8',
    encre: '#1D1D29',
    'encre-douce': '#5E5F6E',
    indigo: '#25263A',
    'sur-indigo': '#FFFFFF',
    terre: '#C02C68',
    ocre: '#CDD3FA',
    'ocre-texte': '#3C45A6',
    feuille: '#23784A',
    voile: '#1D1D29',
    rose: '#F06A9E',
    'rose-pale': '#FDE4EE',
    bleu: '#A3BDF7',
    pervenche: '#6A74DD',
    lilas: '#EFD3FA',
    peche: '#F9D7C0',
    citron: '#F5EF9E',
  },
  sombre: {
    fond: '#14141E',
    surface: '#1F2030',
    encre: '#F2F2F8',
    'encre-douce': '#A9AABB',
    indigo: '#E6E7F4',
    'sur-indigo': '#14141E',
    terre: '#F592BA',
    ocre: '#3E4485',
    'ocre-texte': '#BCC2FA',
    feuille: '#86CFA4',
    voile: '#000000',
    rose: '#E3649D',
    'rose-pale': '#4B2436',
    bleu: '#6E8FDD',
    pervenche: '#9DA5F6',
    lilas: '#4A2F5E',
    peche: '#553829',
    citron: '#5B5626',
  },
};

/**
 * Ombre douce des cartes et pastilles flottantes (D41). Propriété `boxShadow`
 * de React Native (nouvelle architecture) et du web.
 */
export const ombres = {
  douce: '0px 8px 24px rgba(29, 29, 41, 0.08)',
  pastille: '0px 4px 14px rgba(29, 29, 41, 0.12)',
} as const;
