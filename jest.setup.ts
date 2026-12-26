// Appareil de test réglé en français (langue par défaut) : les tests ne dépendent pas de la langue de la machine (D73).
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'fr', languageTag: 'fr-CD' }] }));

import '@/i18n';
