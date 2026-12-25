// NativeWind 4 (docs officielles) + Reanimated 4.
// babel-preset-expo ajoute d'office react-native-worklets/plugin, et nativewind/babel
// ajoute déjà react-native-reanimated/plugin (qui renvoie vers Worklets).
// `reanimated: false` empêche la double déclaration (voir docs/DECISIONS.md, D3).
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind', reanimated: false }],
      'nativewind/babel',
    ],
  };
};
