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

### D17. Regroupement des jours de règles en épisodes
Deux jours de règles séparés par au plus deux jours sans règles appartiennent au même épisode (écart ≤ 3 jours calendaires). Le spotting n'ouvre ni ne prolonge un épisode. Sans cette règle, un jour oublié au milieu des règles créerait un faux cycle de 2 jours.

### D18. Aperçu web en mémoire
Sur le web, le dépôt et le coffre sont en mémoire : rien n'est écrit dans le navigateur (ni `localStorage` ni IndexedDB), et tout disparaît au rechargement. Le web sert d'aperçu de développement ; l'application réelle est Android et iOS avec SQLCipher. Choix le plus protecteur : aucune donnée de santé en clair sur un ordinateur partagé.

### D19. PBKDF2 en TypeScript pur
`expo-crypto` ne propose ni HMAC ni PBKDF2. L'empreinte du PIN utilise PBKDF2-HMAC-SHA256 écrit en TypeScript (15 000 itérations, sel de 16 octets, empreinte de 32 octets), vérifié contre FIPS 180-2, RFC 4231, RFC 7914 et `node:crypto`. Un PIN à 6 chiffres reste faible face à une attaque hors ligne : la vraie protection est le coffre matériel (Keystore / trousseau, `WHEN_UNLOCKED_THIS_DEVICE_ONLY`) et le délai croissant après 5 erreurs. Le compteur d'erreurs est conservé dans le coffre pour survivre au redémarrage.

### D20. Rapports non protégés enregistrés sans récit
La date, l'heure et la raison facultative du rapport sont enregistrées dans la base chiffrée : elles sont nécessaires pour recalculer le temps écoulé à chaque ouverture et programmer la proposition de test à 21 jours. Le parcours « Ce rapport n'était pas voulu » n'enregistre rien. Les rappels d'urgence ont des heures absolues (table `rappels`), pour ne pas être recréés à chaque ouverture.

### D21. Textes des notifications
Deux textes seulement, tirés de la SPEC §9, avec une variante sans le nom « Bomwasi ». Les relances (30 min et 2 h) et toutes les autres notifications utilisent « un petit point t'attend ». Les rappels d'échéance et de test sont programmés à 9 h. Le plan est recalculé à chaque ouverture et après chaque prise confirmée (ce qui annule les relances du jour). Plafond : 60 notifications ; en cas de dépassement, les rappels d'urgence passent en premier. Les textes lingala sont des brouillons à faire relire (D7).

### D22. Seuils d'oubli de pilule hors du code
Les fonctions de `src/domain/pilule.ts` reçoivent les seuils (nombre de comprimés, heures de retard, jours de protection, semaine 3) en paramètres. Les valeurs viennent du fichier de contenu médical (phase 6), conformément à la SPEC §7.

### D23. Dernières règles saisies au démarrage
La date des dernières règles saisie au démarrage est enregistrée comme un jour du journal (flux « non précisé »). Elle démarre ainsi un épisode comme une saisie normale, sans champ particulier.

### D24. Taille du texte dans l'application
En plus de la taille système (jusqu'à 200 %), le profil propose trois tailles : normale, grande (×1,15) et très grande (×1,3). Le produit des deux reste plafonné par `maxFontSizeMultiplier`.

### D25. Thème sombre sur le web
Avec `darkMode: 'class'`, les variables sombres de `global.css` ne s'appliquent que si la racine porte la classe `dark`. Sur le web, NativeWind ne la pose pas quand le thème suit le système : la racine de l'application l'ajoute elle-même selon le schéma actif. Sans cela, les classes restaient claires alors que les couleurs brutes (icônes, barre d'onglets) passaient en sombre.

### D26. Vues animées sans classes NativeWind
Les vues `Animated.View` de Reanimated ne reçoivent pas les classes NativeWind (constaté sur le web : ni position, ni taille, ni couleur). La vue animée porte seulement l'animation ; le style est sur une vue interne (`Feuille`) ou en style explicite tiré de `useCouleurs()` (galet et onde du fleuve).

### D27. Barre d'onglets à largeur de libellé
Avec quatre onglets de largeur égale, « Contraception » en 14 px était tronqué sur un écran de 360 dp. La barre d'onglets est donc dessinée par l'application : chaque entrée prend la largeur de son libellé, sans jamais descendre sous 14 px ni tronquer.

### D28. Conseil du jour et causes de retard différés au contenu médical
L'accueil prévoit « un conseil court lié à la situation » et l'accueil en retard « les causes fréquentes ». Ce sont des informations médicales : elles seront tirées des fichiers de contenu sourcés (phase 6) et porteront le bandeau « Non validé ». En phase 4, l'accueil en retard affiche un message calme, le bouton « Mes règles ont commencé » et la proposition de test (logique de la SPEC §7), sans texte médical inventé.

### D29. Fin probable des règles en cours
Pendant les règles, les jours à venir jusqu'à la durée habituelle des règles s'affichent en « règles estimées » (pointillés terre). Les jours passés non notés ne sont jamais présentés comme des règles.
