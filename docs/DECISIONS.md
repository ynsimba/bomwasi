# Décisions

Choix faits quand la spécification ne tranchait pas. Règle : l'option la plus protectrice pour l'utilisatrice.

## Phase 1

### D1. Projet à la racine du dépôt
Le projet Expo est créé directement dans le dossier de travail (et non dans un sous-dossier `bomwasi/`). Le nom, le slug et l'identifiant restent `Bomwasi`, `bomwasi`, `cd.bomwasi.app`.

### D2. Lingala entièrement en Noto Sans
Vérification par fontTools des fichiers embarqués : Bricolage Grotesque 600/700 **n'a pas** `ɛ ɔ Ɛ Ɔ` (ni `ǐ ǒ ǔ`). Noto Sans 400/500/600 couvre tous les caractères testés et possède la fonction OpenType `mark` pour les tons combinés (U+0300, U+0301, U+0302, U+030C). Conformément à la SPEC §4, toute l'interface en lingala utilise Noto Sans, titres compris (600 pour les titres).

### D3. Plugin Worklets déclaré une seule fois
`babel-preset-expo` ajoute automatiquement `react-native-worklets/plugin`, et `nativewind/babel` (react-native-css-interop 0.2.7) ajoute `react-native-reanimated/plugin`, qui renvoie vers le même plugin. On passe `reanimated: false` à `babel-preset-expo` : seule la déclaration de NativeWind subsiste. Vérifié par un test qui charge la configuration Babel.

### D4. Mode sombre par classe
`darkMode: "class"` dans Tailwind : NativeWind suit l'apparence du système par défaut et le choix manuel (clair / sombre / système, écran Profil) reste possible. Les variables sont déclarées dans `global.css` sous `:root` et `.dark:root`.

### D5. Valeurs hexadécimales hors CSS
SVG, icônes, barre d'état et `placeholderTextColor` n'acceptent pas les classes. Les mêmes valeurs sont donc recopiées dans `src/ui/jetons.ts` et lues via `useCouleurs()`. Un test vérifie que `global.css` et `jetons.ts` sont identiques et qu'aucun hexadécimal n'apparaît dans `app/`, `src/features/` ou `src/ui/` (hors `jetons.ts`).

### D6. Polices chargées par `useFonts` depuis `assets/fonts`
Les fichiers TTF (licence OFL, copiée à côté) sont dans le paquet de l'application : aucun téléchargement, fonctionnement hors ligne. `useFonts` donne des noms de famille identiques sur Android et iOS.

### D7. Lingala : brouillon à faire relire
Les chaînes de `ln.json` sont un premier jet. Elles doivent être relues par une locutrice avant la phase 8 (SPEC §8).

### D8. Grille du sélecteur de date
Sept colonnes de 48 dp font 336 dp, plus que la largeur utile d'un écran de 360 dp avec des marges de 20. Le calendrier du `SelecteurDate` utilise donc des marges internes de 12 dp, ce qui garde des cibles de 48 dp.

### D9. Taille de police plafonnée à 200 %
`maxFontSizeMultiplier={2}` sur tous les textes et champs : la police système est respectée jusqu'à 200 %, comme demandé, sans casser les mises en page au-delà.

### D10. Fichiers du modèle retirés
Le `LICENSE` (MIT, Expo) et l'`AGENTS.md` du modèle `create-expo-app` sont retirés : ils ne concernaient pas Bomwasi, et `AGENTS.md` plaçait les routes dans `src/app/`, contraire à la SPEC §10. La licence du projet reste à choisir par la propriétaire.

### D11. Neon hors périmètre
Un projet Neon a été fourni. Conformément à la SPEC §13, il n'est pas utilisé en version 1 : aucune connexion, aucune variable d'environnement. L'accès aux données sera isolé derrière des interfaces dans `src/data/` (phase 2).

### D12. Jeton supplémentaire `voile`
La SPEC ne prévoit pas de couleur pour le voile qui assombrit l'écran derrière une feuille. Ajout de `voile` (clair : `#1D2733`, sombre : `#14202B`), toujours employé avec transparence. Ce n'est ni un dégradé ni une ombre.

### D13. Palette et échelle fermées
`tailwind.config.js` remplace (et non étend) `colors`, `fontSize` et `boxShadow` : seules les couleurs de la direction artistique, l'échelle 32/24/18/16/14 et l'absence d'ombre existent. Une classe hors charte ne produit donc aucun style.

### D14. Ajustements d'outillage (SDK 58)
- `babel-preset-expo` installé en dépendance de développement, comme l'indique la documentation de NativeWind : sans lui, `babel.config.js` ne le trouve pas depuis la racine.
- TypeScript 6 ne charge plus les `@types` implicitement : `types: ["jest", "node"]` et une déclaration `*.css` (`types/styles.d.ts`).
- Jest : résolveur `react-native-reanimated/jest/resolver`, et version CommonJS de `lucide-react-native` (Jest ne transforme pas les `.mjs`).
- `@testing-library/react-native` 14 : `render` et `fireEvent` sont asynchrones, d'où `await` dans les tests.
- `expo-system-ui` ajouté : requis sur Android pour que `userInterfaceStyle: automatic` règle aussi le fond natif.

### D15. Icône originale
Les icônes du modèle Expo sont remplacées par un dessin original : un ruban sinueux couleur kaolin et un galet terre sur fond indigo (le « fleuve »). Les images sont générées par script, sans aucune ressource tierce.

### D16. Préférences d'affichage non persistées en phase 1
Le thème et la langue choisis sur la page de démonstration valent pour la session. Ils seront enregistrés dans la table `reglages` de la base chiffrée en phase 2.
