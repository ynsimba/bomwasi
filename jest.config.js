/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  // Résolveur fourni par Reanimated (inclut celui de Worklets) : charge l'implémentation JS au lieu de la partie native.
  resolver: 'react-native-reanimated/jest/resolver',
  testMatch: ['<rootDir>/__tests__/**/*.test.ts?(x)'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    // Jest ne transforme pas les .mjs : on utilise la version CommonJS livrée par le paquet.
    '^lucide-react-native$': '<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
  },
  transformIgnorePatterns: [
    '/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|lucide-react-native|nativewind|react-native-css-interop|react-native-svg|react-native-reanimated|react-native-worklets))',
    '/node_modules/react-native-reanimated/plugin/',
    '/node_modules/@react-native/babel-preset/',
  ],
  collectCoverage: true,
  collectCoverageFrom: ['src/domain/**/*.ts'],
  coverageReporters: ['text-summary'],
  coverageThreshold: {
    './src/domain/': { statements: 95, branches: 95, functions: 95, lines: 95 },
  },
};
