# Définition de « terminé » (SPEC §12) : état au 26 décembre 2026

✅ vérifié · 🟡 vérifié en partie, reste une action humaine · ⬜ à faire

| Point | État | Preuve |
|---|---|---|
| `npm run check` et `npx expo-doctor` passent | ✅ | `npm run check` : tsc, lint, 409 tests, couverture du domaine 99 %, tests de fuseau dans 6 fuseaux. `expo-doctor` : 20/20. |
| Parcours complet en mode avion sur un Android physique | 🟡 | Fait sur émulateur (Pixel 7, Android 15), APK de release, mode avion vérifié (aucun réseau actif) : démarrage, journal, persistance après redémarrage, rapport non protégé et suivi d'urgence, refus de la permission de notifications, blocage des captures. **Reste : un téléphone physique.** |
| TalkBack et police à 200 % sur tous les écrans | 🟡 | Audit automatique des 28 écrans (`__tests__/accessibilite.test.tsx`) : noms lus, champs étiquetés, texte agrandissable. Sur émulateur, à 200 % : accueil, contraception, Moi, tendances, urgence. **Reste : un passage complet avec TalkBack, à la main.** |
| Aucun mot sensible dans les notifications, par un test | ✅ | `__tests__/rappels.test.ts` |
| Aucun appel réseau contenant une donnée de santé | ✅ | `__tests__/definition-termine.test.ts` : recherche dans le code, espions pendant un parcours et un export, dépendances. |
| Clés identiques dans `fr.json` et `ln.json`, par un test | ✅ | `__tests__/i18n.test.ts`. **Reste : relecture du lingala par une personne locutrice** (voir plus bas). |
| Build de production bloqué si un contenu est en `brouillon` | ✅ | `BOMWASI_PRODUCTION=1 npx expo config` échoue : 26 contenus non validés. `__tests__/contenus.test.ts`. |
| Années bissextiles, changement de fuseau, cycles irréguliers, données vides | ✅ | `__tests__/dates.test.ts`, `__tests__/fuseau.test.ts` (`npm run test:fuseaux`), `__tests__/definition-termine.test.ts`. |

## Défauts trouvés sur l'APK et corrigés

- **Avec « Supprimer les animations » d'Android, l'accueil restait parfois vide** ou sans les jours à venir de la semaine. Reanimated laissait des vues à opacité 0. Désormais, aucune animation d'entrée en mouvement réduit (`useEntree`, vérifié par un test). Après correction : 5 démarrages sur 5 complets.
- **À 200 %, le centre de l'anneau débordait** et la pastille du jour couvrait « Estimation peu sûre ». Le centre s'agrandit désormais jusqu'à 125 %, l'anneau grandit d'autant, et l'anneau entier reste lu d'un bloc par TalkBack.

## Ce qui reste à faire (hors de portée du code)

1. **Validation médicale** des 26 contenus de `content/medical/`, par une personne qualifiée en santé. Elle passe chaque contenu à `valide` et remplit `valide_par` et `valide_le`. Le build de production restera bloqué jusque-là.
2. **Notes de relecture visibles dans « À propos »** : deux sources contiennent des remarques destinées à la validatrice. Elles sont à retirer après validation :
   - `oubli-pilule.json` : « … interprétation de « third week » (D30), à confirmer » ;
   - `urgence.json` : « … source à confirmer par la validatrice ».
3. **Relecture du lingala** par une personne locutrice :
   - envoyer `docs/relecture-lingala.csv` (557 textes) ; elle remplit la colonne `lingala_corrige` ;
   - puis lancer `npm run relecture:importer -- <fichier>`.
4. **Téléphone physique** :
   - installer l'APK de test (`android/app/build/outputs/apk/release/app-release.apk`) ;
   - faire le parcours en mode avion, puis avec TalkBack et la police au maximum.
5. **Signature de production** : créer la clé de l'application (ou un profil EAS `production`). L'APK de test est signé avec la clé de débogage et ne doit pas être distribué.
6. **Annuaire des structures de soins** (`content/annuaire/structures.json`) : vide. À remplir avec des adresses et des numéros vérifiés.
