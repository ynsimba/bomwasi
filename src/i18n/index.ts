import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';

import en from './en.json';
import fr from './fr.json';
import ln from './ln.json';

export const langues = ['fr', 'ln', 'en'] as const;
export type Langue = (typeof langues)[number];

export function estLangue(valeur: unknown): valeur is Langue {
  return typeof valeur === 'string' && (langues as readonly string[]).includes(valeur);
}

/** La langue de l'appareil si Bomwasi la parle (lingala, anglais), sinon le français (langue par défaut). */
export function langueAppareil(): Langue {
  const code = getLocales()[0]?.languageCode;
  return estLangue(code) ? code : 'fr';
}

export const ressources = {
  fr: { translation: fr },
  ln: { translation: ln },
  en: { translation: en },
} as const;

const i18n = createInstance();

void i18n.use(initReactI18next).init({
  resources: ressources,
  lng: langueAppareil(),
  fallbackLng: 'fr',
  supportedLngs: [...langues],
  interpolation: { escapeValue: false },
  returnNull: false,
  initAsync: false,
});

export default i18n;
