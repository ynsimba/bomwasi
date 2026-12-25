/** @type {import('tailwindcss').Config} */
const jetons = [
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
];

const couleurs = Object.fromEntries(
  jetons.map((nom) => [nom, `rgb(var(--${nom}) / <alpha-value>)`]),
);

module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    // Palette fermée : seules les couleurs de la direction artistique existent.
    colors: { transparent: 'transparent', ...couleurs },
    // Échelle typographique fermée : rien sous 14.
    fontSize: {
      grand: ['48px', { lineHeight: '54px' }],
      'titre-1': ['32px', { lineHeight: '38px' }],
      'titre-2': ['24px', { lineHeight: '30px' }],
      'titre-3': ['18px', { lineHeight: '26px' }],
      corps: ['16px', { lineHeight: '24px' }],
      petit: ['14px', { lineHeight: '20px' }],
    },
    fontFamily: {
      'titre-600': ['Bricolage-600'],
      'titre-700': ['Bricolage-700'],
      'texte-400': ['NotoSans-400'],
      'texte-500': ['NotoSans-500'],
      'texte-600': ['NotoSans-600'],
    },
    // Ombres : style `boxShadow` depuis src/ui/jetons.ts (ombres), jamais de classe.
    boxShadow: { none: 'none' },
    extend: {
      borderRadius: {
        champ: '6px',
        bouton: '999px',
        carte: '28px',
        feuille: '28px',
      },
      spacing: {
        ecran: '20px',
      },
    },
  },
  plugins: [],
};
