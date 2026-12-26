# Bomwasi — guide de travail

Application Expo (SDK 58) de suivi du cycle et de la contraception, RDC. Source de vérité : [docs/SPEC.md](docs/SPEC.md). Décisions prises en l'absence d'information : [docs/DECISIONS.md](docs/DECISIONS.md).

## Commandes

```bash
npm run check              # tsc --noEmit && expo lint && jest && test:fuseaux (obligatoire avant chaque commit)
npx expo install <pkg>     # toujours pour les paquets natifs (versions choisies par le SDK)
npx expo prebuild          # génère android/ et ios/ (jamais modifiés à la main)
npx expo run:android       # build de développement (SQLCipher ne marche pas dans Expo Go)
npx expo start --dev-client --clear   # --clear si une nouvelle classe Tailwind n'apparaît pas
npx expo-doctor
```

Expo change à chaque SDK : vérifier les API dans https://docs.expo.dev/versions/v58.0.0/ plutôt que de mémoire.

## Arborescence

```text
app/            écrans expo-router (racine explicite "./app" ; ne pas créer src/app)
src/domain/     fonctions pures, sans React (couverture >= 95 %)
src/data/       SQLite chiffrée, migrations, dépôts derrière des interfaces (*.web.ts : mémoire)
src/features/   session (état racine), accueil, fleuve (résumé), journal, tendances, contraception, confidentialite, donnees, navigation (barre d'onglets)
src/ui/         composants de base, icons.ts, jetons.ts, theme.ts
src/i18n/       fr.json, ln.json, en.json (mêmes clés, vérifié par test)
content/medical/ contenus médicaux + statut de validation
scripts/        verifier-contenus.ts
__tests__/      tests jest
```

## Conventions

- Phase par phase (SPEC §11). Fin de phase : `npm run check`, commit, résumé de 5 lignes, attendre l'accord.
- Aucun texte en dur dans les composants : tout passe par `t()` (fr par défaut, ln, en). Heures et décimales : `formatHeure(t, …)` et `libelleNombre(t, …)`.
- Couleurs : classes Tailwind issues des variables de `global.css`. Aucun hexadécimal hors de `global.css`, `tailwind.config.js` et `src/ui/jetons.ts` (vérifié par test). Pour SVG/icônes : `useCouleurs()`.
- Typo : composant `Texte` uniquement (variantes de l'échelle 48/54, 32/38 … 14/20, rien sous 14). Le lingala utilise Noto Sans partout (Bricolage n'a pas ɛ/ɔ).
- Icônes : seulement depuis `src/ui/icons.ts`, via `<Icone>` (trait 1,75, taille 22 ou 24).
- Dates civiles en chaîne `YYYY-MM-DD`, jamais converties en UTC (`src/domain/dates.ts`).
- Animations : seulement `transform`, `opacity` et propriétés SVG ; respecter `useReducedMotion()`. États interactifs (appui, survol, focus clavier) avec `useEtats` + `CoucheEtats` + `Decalage` (D50), `usePression` pour un simple appui ; entrée des écrans déjà faite par `Ecran` (cascade), fondu ponctuel avec `Apparition` (D46). Toute prop `entering` passe par `useEntree()` : `entering={siMouvement(FadeIn…)}` (D72, vérifié par test).
- Dégradés seulement avec `<Degrade>` et ombres seulement avec `ombres` de `src/ui/jetons.ts` (D41). Cibles tactiles >= 48 dp.
- Pas de `TODO`, pas de bouton sans effet. Ce qui est hors périmètre n'est pas affiché.
- Babel : `babel-preset-expo` reçoit `reanimated: false` car `nativewind/babel` déclare déjà le plugin Worklets (une seule déclaration).

## Règles non négociables (SPEC §2)

1. Hors ligne d'abord : tout marche en mode avion, sans compte en ligne (le compte est local, D74).
2. Données locales chiffrées ; aucune donnée de santé ne quitte le téléphone ; aucun outil d'analyse, pub ou suivi.
3. Notifications neutres : jamais « règles », « pilule », « rapport », « fertile », « grossesse ».
4. Aucune promesse contraceptive (jamais « jour sans risque »).
5. Prédictions = fourchettes + niveau de confiance.
6. Aucun contenu médical non validé en production (`scripts/verifier-contenus.ts`).
7. Accessibilité : contraste AA, 48 dp, lecteur d'écran, police à 200 %, jamais la couleur seule.
8. Identité originale : rien d'emprunté à une autre application.
9. Ne jamais inventer d'information médicale, d'adresse ou de numéro ; ne jamais marquer un contenu `valide`.
