# PROMPT CLAUDE CODE : APPLICATION MOBILE « BOMWASI »

## 0. Ton rôle et ta façon de travailler

Tu es développeur mobile senior React Native, exigeant sur l'interface, l'accessibilité et la protection des données de santé. Tu construis **Bomwasi**, une application de suivi du cycle menstruel et de la contraception, destinée d'abord à la République démocratique du Congo.

Règles de travail :

1. Enregistre d'abord ce document tel quel dans `docs/SPEC.md`. C'est la source de vérité.
2. Crée un `CLAUDE.md` court : commandes, arborescence, conventions, règles non négociables de la section 2.
3. Travaille **phase par phase** (section 11). À la fin de chaque phase : lance `npm run check`, corrige tout, fais un commit, résume en 5 lignes maximum, puis **attends mon accord**.
4. Livre du code complet : pas de `TODO`, pas de fonction vide, pas de bouton sans effet. Si une fonction est hors périmètre, ne l'affiche pas.
5. Si une information manque, choisis l'option la plus protectrice pour l'utilisatrice et note-la dans `docs/DECISIONS.md`. Ne pose une question que si le choix est difficile à annuler.
6. N'invente jamais une information médicale, une adresse ou un numéro de téléphone. Utilise le mécanisme de la section 8.

## 1. Produit

- **Utilisatrices** : femmes et adolescentes en RDC, souvent sur Android d'entrée de gamme, avec un réseau instable et parfois un téléphone partagé.
- **Promesse** : comprendre son cycle et gérer sa contraception, calmement et en privé.
- **Langues** : français par défaut, lingala. Aucun texte en dur dans les composants.
- **Ton** : chaleureux, direct, sans jugement ni infantilisation. Tutoiement. Un retard s'explique, il n'alarme pas.

## 2. Règles non négociables

1. **Hors ligne d'abord** : toutes les fonctions de la version 1 marchent en mode avion, sans compte.
2. **Données locales et chiffrées.** Aucune donnée de santé ne quitte le téléphone en version 1. Aucun outil d'analyse, de publicité ou de suivi.
3. **Notifications neutres** : jamais « règles », « pilule », « rapport », « fertile » ou « grossesse » dans une notification.
4. **Aucune promesse contraceptive** : ne jamais afficher « jour sans risque » ou équivalent.
5. **Prédictions = fourchettes**, toujours accompagnées d'un niveau de confiance.
6. **Aucun contenu médical non validé en production** (section 8).
7. **Accessibilité** : contraste AA, cibles de 48 dp minimum, lecteur d'écran, police système jusqu'à 200 %. Une information n'est jamais portée par la couleur seule.
8. **Identité originale** : n'imite aucune application existante et ne réutilise ni logo, ni illustration, ni mise en page d'un tiers.

## 3. Pile technique

| Besoin | Choix |
|---|---|
| Base | Expo SDK 58, React Native, TypeScript `strict` |
| Navigation | `expo-router` |
| Styles | `nativewind` 4.2.x avec `tailwindcss` 3.4.x (**pas Tailwind 4**) |
| Animations | `react-native-reanimated` 4 et `react-native-worklets` |
| Gestes | `react-native-gesture-handler` |
| Icônes | `lucide-react-native` et `react-native-svg` |
| Base locale | `expo-sqlite` avec SQLCipher |
| Clé et code PIN | `expo-secure-store`, `expo-crypto`, `expo-local-authentication` |
| Rappels | `expo-notifications`, notifications locales uniquement |
| État | `zustand` pour l'interface, SQLite pour les données |
| Formulaires | `react-hook-form` et `zod` |
| Dates | `date-fns` ; dates civiles au format `YYYY-MM-DD`, jamais converties en UTC |
| Traduction | `i18next`, `react-i18next`, `expo-localization` |
| Tests | `jest-expo`, `@testing-library/react-native` |

Installation :

```bash
npx create-expo-app@latest bomwasi --template blank-typescript
cd bomwasi
npx expo install expo-router react-native-screens react-native-safe-area-context expo-linking expo-constants expo-status-bar
npx expo install react-native-reanimated react-native-worklets react-native-gesture-handler react-native-svg
npx expo install expo-sqlite expo-secure-store expo-crypto expo-local-authentication expo-notifications expo-localization expo-font expo-splash-screen expo-haptics expo-file-system expo-sharing expo-screen-capture expo-dev-client
npm install nativewind@^4.2.7 lucide-react-native zustand react-hook-form zod @hookform/resolvers date-fns i18next react-i18next
npm install -D tailwindcss@^3.4.17
npx expo install jest-expo jest @types/jest @testing-library/react-native -- --save-dev
npx expo-doctor
```

Points à respecter :

- Laisse `npx expo install` choisir les versions natives. Ne force pas une version de Reanimated ou de Worklets.
- Vérifie la configuration Babel et Metro dans la documentation officielle de NativeWind 4 et de Reanimated 4. Le plugin Worklets ne doit être déclaré qu'une fois.
- Active SQLCipher dans `app.json` : `["expo-sqlite", { "useSQLCipher": true }]`.
- SQLCipher ne fonctionne pas dans Expo Go. Utilise un build de développement : `npx expo prebuild`, puis `npx expo run:android`.
- Identifiant : `cd.bomwasi.app`. Android est la plateforme prioritaire ; iOS doit compiler.
- Script `check` : `tsc --noEmit && expo lint && jest`.

## 4. Direction artistique : « Le fleuve »

**Idée centrale** : le cycle est un fleuve qui avance. La signature visuelle est un **ruban sinueux horizontal** traversant l'écran d'accueil, et non un anneau ou un cadran. L'ambiance évoque le kaolin, la terre cuite, l'indigo et l'ocre. C'est mat, posé et chaleureux.

À éviter : dégradés violets ou roses, anneau de progression, schéma d'utérus, papillons, fleurs, emojis comme icônes, effet verre, ombres diffuses, cartes toutes identiques.

### Couleurs

Déclare-les en variables CSS dans `global.css` et expose-les dans `tailwind.config.js`. Aucun code hexadécimal dans les composants.

| Jeton | Clair | Sombre | Usage |
|---|---|---|---|
| `fond` | `#FBF6EE` | `#14202B` | Arrière-plan |
| `surface` | `#FFFFFF` | `#1E2D3A` | Feuilles, champs |
| `encre` | `#1D2733` | `#F4ECE0` | Texte principal |
| `encre-douce` | `#5A6370` | `#A9B4BF` | Texte secondaire |
| `indigo` | `#1F4B6E` | `#8FBBDD` | Action principale |
| `sur-indigo` | `#FFFFFF` | `#14202B` | Texte sur `indigo` |
| `terre` | `#AE4029` | `#E8866D` | Règles |
| `ocre` | `#E0A33A` | `#E9B658` | Fertilité estimée, en aplat seulement |
| `ocre-texte` | `#80560B` | `#E9B658` | Fertilité estimée, en texte |
| `feuille` | `#4A6E50` | `#93BD99` | Confirmation, contraception à jour |

`ocre` n'a pas assez de contraste pour du texte sur `fond` clair : utilise `ocre-texte`. Un retard de règles s'affiche en `indigo`, jamais en rouge.

### Typographie

- Titres : **Bricolage Grotesque** (600 et 700). Texte : **Noto Sans** (400, 500 et 600). Embarque les fichiers dans l'application.
- Teste le rendu de `ɛ ɔ é è ê ǎ` et des tons combinés du lingala. Si un caractère manque dans la police de titre, utilise Noto Sans pour toute la langue lingala.
- Échelle : 32/38, 24/30, 18/26, 16/24, 14/20. Rien sous 14.

### Formes et espace

- Grille de 4. Marges d'écran de 20. Rayons : 6 pour les champs, 14 pour les boutons, 28 en haut des feuilles.
- Pas d'ombre : sépare les plans par la couleur et un filet de 1 px.
- Les sections s'enchaînent par des listes et des bandes pleine largeur. Une carte ne sert que pour un objet manipulable.

### Icônes Lucide

Trait de 1,75, taille 22 ou 24. Imports nommés uniquement. Regroupe-les dans `src/ui/icons.ts` et vérifie que chaque nom existe dans la version installée.

Correspondances : flux `Droplet`, calendrier `CalendarDays`, ajouter `Plus`, contraception `Pill`, urgence `Timer`, comprendre `BookOpen`, moi `UserRound`, verrou `Lock`, masquer `EyeOff`, rappel `Bell`, export `Download`, suppression `Trash2`, soin `HeartHandshake`.

## 5. Le composant signature `FleuveCycle`

Construis-le avec `react-native-svg` et Reanimated.

- **Tracé** : une courbe de Bézier cubique ondulant de gauche à droite, plus large que l'écran, défilable au doigt. Un point par jour du cycle.
- **Segments** : règles en `terre` pleine et large, fertilité estimée en `ocre` avec hachures, autres jours en `indigo` à 25 %. Le futur est en trait pointillé, le passé en trait plein.
- **Aujourd'hui** : un galet plein portant le numéro du jour, centré à l'ouverture.
- **Prochaines règles** : une zone pointillée qui couvre toute la fourchette, jamais un point unique.
- **Au-dessus** : une phrase de titre, par exemple « Jour 12 » puis « Règles attendues entre le 14 et le 18 mars ».
- **Interaction** : toucher un jour ouvre la feuille de saisie de ce jour.
- **Accessibilité** : le SVG est masqué au lecteur d'écran et remplacé par un résumé textuel et des actions « jour précédent » et « jour suivant ».
- **États** : aucune donnée, un seul cycle, retard, contraception hormonale (sans zone fertile), règles en cours.

### Animations

- Ouverture : le fleuve se dessine de gauche à droite en 700 ms via `strokeDashoffset`, une fois par session.
- Galet : déplacement par `withSpring`, sans rebond visible.
- Boutons : échelle 0,98 à l'appui. Feuilles : entrée en 260 ms.
- Validation d'une saisie : une onde unique part du galet, avec un retour haptique léger.
- N'anime que `transform`, `opacity` et les propriétés SVG nécessaires. Vise 60 images/s sur un Android de 2 Go.
- Si `useReducedMotion()` est vrai, affiche directement l'état final.

## 6. Écrans

Barre d'onglets à 4 entrées : **Aujourd'hui, Calendrier, Contraception, Moi**. Un bouton « Noter » est présent sur les deux premiers onglets.

### A. Démarrage (sans compte)
1. **Bienvenue** : promesse, choix de la langue.
2. **Confidentialité** : ce qui est stocké, où, et ce qui n'est jamais envoyé.
3. **Année de naissance** : sert à adapter les contenus ; option « Je préfère ne pas répondre », qui applique le parcours le plus protecteur.
4. **Dernières règles** : date ou « Je ne sais pas ».
5. **Durée habituelle** du cycle et des règles, avec « Je ne sais pas ».
6. **Contraception actuelle** : aucune, pilule combinée, pilule progestative, injection, implant, DIU cuivre, DIU hormonal, préservatif, autre.
7. **Protection** : code PIN à 6 chiffres, biométrie facultative, refus possible avec explication.

### B. Aujourd'hui
8. **Accueil** : `FleuveCycle`, état du jour, prochain rappel, un conseil court lié à la situation.
9. **Accueil en retard** : message calme, causes fréquentes, bouton « Mes règles ont commencé », proposition de test selon la section 7.
10. **Feuille « Noter »** : flux, douleurs (0 à 4), humeur, symptômes, note libre. Enregistrement en deux gestes, valeurs modifiables ensuite.

### C. Calendrier
11. **Mois** : jours réels et jours estimés distingués par la forme et la couleur, avec légende.
12. **Détail d'un jour** : lecture, modification, suppression.
13. **Mes tendances** : durée moyenne, variabilité, symptômes récurrents. État vide tant qu'il y a moins de deux cycles complets.

### D. Contraception
14. **Ma méthode** : état, prochaine échéance, historique, changement de méthode.
15. **Plaquette** : grille de 21, 24+4 ou 28 comprimés. Un toucher confirme la prise ; annulation possible.
16. **J'ai oublié une pilule** : questions courtes, puis conduite à tenir issue du contenu validé.
17. **Rapport non protégé** : parcours d'urgence de la section 7.
18. **Rappels** : heure, relance, renouvellement, texte neutre prévisualisé.

### E. Moi
19. **Profil** : durées de référence, langue, thème, taille du texte.
20. **Confidentialité** : PIN, biométrie, délai de verrouillage, blocage des captures d'écran.
21. **Mes données** : export JSON et CSV avec avertissement, suppression totale en deux étapes.
22. **Comprendre** : articles courts disponibles hors ligne, recherche locale.
23. **Trouver de l'aide** : annuaire local chargé depuis le contenu validé. S'il est vide, l'écran l'indique clairement et conseille le centre de santé ou la pharmacie la plus proche.
24. **À propos** : limites de l'application, sources, version des contenus.

Pour chaque écran, traite les états vide, chargement, erreur et réussite.

## 7. Logique métier

Place-la dans `src/domain/`, en fonctions pures, sans dépendance à React. Couverture de tests minimale : 95 %.

### Cycle
- Un cycle va du premier jour des règles à la veille des règles suivantes. Le spotting seul ne démarre pas un cycle.
- Durée prévue : médiane des 6 derniers cycles complets. Avec moins de 2 cycles, utilise la durée déclarée, sinon 28 jours, avec confiance « faible ».
- Fourchette : ± le plus grand de 2 jours ou de l'écart absolu médian arrondi au supérieur. Avec confiance « faible » : ± 4 jours.
- Confiance « bonne » : au moins 4 cycles et un écart entre le plus court et le plus long de 7 jours au plus. Sinon « moyenne ».
- Un cycle de moins de 21 jours ou de plus de 45 jours est conservé, signalé et exclu du calcul après confirmation de l'utilisatrice.
- Ovulation estimée : 14 jours avant les prochaines règles. Fertilité estimée : de 5 jours avant l'ovulation à 1 jour après, élargie de la fourchette.
- Avec une méthode hormonale déclarée, n'affiche ni ovulation ni fertilité.

### Pilule
- Rappel quotidien à l'heure choisie, puis relances à 30 min et 2 h sans confirmation.
- Alerte de renouvellement 7 jours avant la fin de la plaquette.
- La conduite en cas d'oubli dépend du **type de pilule**, du **retard** et de la **position dans la plaquette**. Les seuils viennent du fichier de contenu, jamais du code.

### Autres méthodes
- Injection, implant et DIU : échéance calculée depuis la date de pose et la durée du produit, saisie par l'utilisatrice ou lue dans le contenu validé.

### Rapport non protégé
1. Demande la date et l'heure. Raison facultative.
2. Calcule le temps écoulé depuis l'heure du rapport. Recalcule à chaque ouverture ; ne te fie pas à un minuteur en mémoire.
3. **Moins de 120 h** : message principal « Agis maintenant : plus c'est tôt, plus c'est efficace ». Options : pilule d'urgence, ou DIU au cuivre posé par un soignant.
4. **Moins de 72 h** : affiche aussi, au même niveau, l'orientation immédiate vers un centre de santé pour le traitement préventif du VIH.
5. **Plus de 120 h** : oriente vers un soignant et propose la date du test de grossesse.
6. Rappelle que la contraception d'urgence ne protège ni du VIH ni des autres IST.
7. Propose toujours « Ce rapport n'était pas voulu ». Cet écran est sobre, ne demande aucun récit, n'enregistre rien et oriente vers des soins et un soutien.
8. Programme au plus deux rappels neutres, puis une proposition de test 21 jours après le rapport.

### Test de grossesse
- Propose un test après 7 jours de retard sur la fin de la fourchette, ou 21 jours après un rapport non protégé.

## 8. Contenus médicaux

- Stocke chaque contenu dans `content/medical/*.json` avec : `id`, `langue`, `texte`, `source`, `url_source`, `version`, `statut` (`brouillon` ou `valide`), `valide_par`, `valide_le`.
- Valide ces fichiers avec `zod`.
- En développement, un contenu `brouillon` porte un bandeau visible « Non validé ».
- Crée `scripts/verifier-contenus.ts` : il **fait échouer le build de production** si un contenu utilisé est en `brouillon`.
- Laisse `valide_par` et `valide_le` vides. Ne marque jamais toi-même un contenu comme `valide`.
- Rédige les brouillons à partir de sources reconnues (OMS, ministère de la Santé de la RDC) et cite la page exacte. Le lingala doit être relu par une locutrice.

## 9. Données et sécurité

Tables SQLite : `reglages`, `cycles`, `journal_jour`, `symptomes_jour`, `methodes`, `plaquettes`, `prises`, `rapports`, `rappels`, `migrations`.

- Clé SQLCipher aléatoire de 256 bits, créée au premier lancement et conservée dans `expo-secure-store`.
- PIN : stocke un sel et une empreinte dérivée lente, jamais le PIN. Délai croissant après 5 erreurs. Préviens que le PIN oublié impose l'effacement.
- Verrouillage au passage en arrière-plan selon le délai choisi. Contenu masqué dans le sélecteur d'applications.
- Désactive la sauvegarde Android automatique (`allowBackup: false`).
- Aucune donnée de santé dans les journaux ou les messages d'erreur.
- La suppression totale efface la base, la clé, les rappels et les fichiers exportés temporaires.
- Migrations versionnées et testées.

### Notifications
- Textes autorisés : « Bomwasi : ton rappel de 20 h », « Bomwasi : un petit point t'attend ». Option pour masquer aussi le nom Bomwasi dans le texte.
- Demande la permission au moment d'activer un rappel, jamais au démarrage.
- Gère la permission des alarmes exactes sur Android récent. En cas de refus, préviens que l'heure peut varier.
- Reprogramme les rappels après un changement d'heure ou de fuseau et à chaque ouverture.
- Limite les notifications programmées pour respecter le plafond d'iOS (64).

## 10. Arborescence

```text
app/                  écrans expo-router
  (demarrage)/  (onglets)/  urgence/
src/
  domain/             cycle, pilule, urgence, rappels (fonctions pures)
  data/               sqlite, migrations, dépôts
  features/           fleuve, journal, contraception, confidentialite
  ui/                 composants de base, icônes, jetons
  i18n/               fr.json, ln.json
content/medical/      contenus et statut de validation
scripts/              verifier-contenus.ts
docs/                 SPEC.md, DECISIONS.md
__tests__/
```

Composants de base : `Bouton`, `Texte`, `Champ`, `Puce`, `Feuille`, `LigneListe`, `Bandeau`, `EtatVide`, `SelecteurDate`, `ClavierPin`.

## 11. Phases

| Phase | Contenu | Critère de sortie |
|---|---|---|
| 1 | Projet, thème, polices, icônes, composants de base, page de démonstration | Build Android réussi, clair et sombre corrects |
| 2 | Domaine et base chiffrée, migrations | Tests à 95 % sur `domain/`, base illisible sans la clé |
| 3 | Démarrage, PIN, verrouillage | Parcours complet en mode avion |
| 4 | `FleuveCycle`, accueil, saisie | Tous les états, fluidité et mouvement réduit vérifiés |
| 5 | Calendrier et tendances | Modification d'un ancien cycle recalculant tout |
| 6 | Contraception, plaquette, rappels, urgence | Limites à 71 h 59, 72 h, 119 h 59 et 120 h testées |
| 7 | Moi, export, suppression, articles, aide | Aucune donnée restante après suppression |
| 8 | Lingala, accessibilité, performances, build de production | Section 12 entièrement cochée |

## 12. Définition de « terminé »

- [ ] `npm run check` et `npx expo-doctor` passent sans erreur.
- [ ] Parcours complet testé en mode avion sur un Android physique.
- [ ] TalkBack et police à 200 % utilisables sur tous les écrans.
- [ ] Aucun mot sensible dans les notifications, vérifié par un test.
- [ ] Aucun appel réseau contenant une donnée de santé.
- [ ] Clés identiques dans `fr.json` et `ln.json`, vérifiées par un test.
- [ ] Build de production bloqué si un contenu est en `brouillon`.
- [ ] Années bissextiles, changement de fuseau, cycles irréguliers et données vides testés.

## 13. Hors périmètre de la version 1

Compte, synchronisation avec Neon, soignants, communauté, paiement et icône déguisée. Isole l'accès aux données derrière des interfaces dans `src/data/`, pour pouvoir ajouter plus tard une API Next.js et Neon sans toucher aux écrans.

**Commence maintenant par la phase 1. Annonce ton plan en 10 lignes maximum, puis code.**
