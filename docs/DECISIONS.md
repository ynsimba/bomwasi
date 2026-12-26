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
L'accueil prévoit « un conseil court lié à la situation » et l'accueil en retard « les causes fréquentes ». Ce sont des informations médicales : elles seront tirées des fichiers de contenu sourcés et porteront le bandeau « Non validé ». Mise à jour phase 6 : la phase 6 n'a rédigé que les contenus de contraception (oubli, urgence) ; le conseil du jour et les causes de retard rejoignent les articles « Comprendre » de la phase 7, faute de source vérifiée à ce stade. En phase 4, l'accueil en retard affiche un message calme, le bouton « Mes règles ont commencé » et la proposition de test (logique de la SPEC §7), sans texte médical inventé.

### D29. Fin probable des règles en cours
Pendant les règles, les jours à venir jusqu'à la durée habituelle des règles s'affichent en « règles estimées » (pointillés terre). Les jours passés non notés ne sont jamais présentés comme des règles.

### D30. « Dernière semaine » d'une plaquette combinée
Le guide (FP Handbook, « Managing Missed Pills ») parle de « third week » sans définir les numéros de comprimés. Bomwasi retient les 7 derniers comprimés actifs (paramètre `derniereSemaineComprimes` du contenu) : jours 15 à 21 pour les plaquettes de 21 et de 28, 18 à 24 pour la 24 + 4. C'est la lecture qui garantit 7 comprimés actifs consécutifs avant la pause ; elle est notée dans la source du contenu pour la validatrice.

### D31. Comprimés actifs selon le type de pilule
Pilule combinée : la plaquette de 28 contient 21 comprimés actifs et 7 sans hormone (FP Handbook) ; la 24 + 4, 24 actifs. Pilule progestative : tous les comprimés sont actifs, pris sans pause ; seule la plaquette de 28 est proposée.

### D32. Oubli : choix les plus prudents quand l'information manque
- Pilule combinée : le guide abaisse les seuils pour les pilules à 20 µg d'estrogène ou moins (un oubli léger, deux oublis importants). La question est posée ; « Je ne sais pas » applique ces seuils abaissés.
- Pilule progestative en retard : le guide prévoit 2 jours de protection si les règles sont régulières et ne dit rien sinon. La protection est proposée dans tous les cas.
- Le rapport récent (5 jours, valeur du contenu) déclenche la proposition de contraception d'urgence, comme dans le guide.

### D33. Sous-type de pilule progestative inconnu
Il est enregistré vide (« Je ne sais pas ») et l'oubli applique le seuil de la pilule classique (3 h), le plus court des deux.

### D34. Notifications
Canal Android « Rappels », visibilité « privée » sur l'écran verrouillé, livraison `bestEffort` (le mode `alarmClock` afficherait une icône d'alarme dans la barre d'état). La permission des notifications est demandée à l'activation d'un rappel ; celle des alarmes exactes (`SCHEDULE_EXACT_ALARM`) seulement par un bouton de l'écran Rappels, avec l'avertissement que l'heure peut varier. Tout est annulé puis reprogrammé à l'ouverture, au retour au premier plan et à chaque changement de données. L'aperçu web n'envoie rien et le dit.

### D35. Échéance des méthodes de longue durée
Aucune durée de produit n'est écrite dans le code : l'utilisatrice saisit celle donnée par le soignant, en mois pour l'injection, en années pour l'implant et le DIU, ou choisit « Je ne connais pas la durée ». Un bandeau d'information apparaît 14 jours avant la date ; une date passée oriente vers un soignant.

### D36. Contenus médicaux
Chaque fichier de `content/medical/` est un tableau de contenus `texte` ou `valeurs` (seuils), avec les champs de la SPEC §8. Les brouillons sont rédigés en français ; en lingala, le texte français s'affiche avec une mention. Le bandeau « Non validé » apparaît au-dessus de tout bloc contenant un brouillon. `app.config.js` lance `scripts/verifier-contenus.ts --production` quand `EAS_BUILD_PROFILE=production` ou `BOMWASI_PRODUCTION=1`, ce qui fait échouer le build tant qu'un contenu est en brouillon. La phrase « ne protège ni du VIH ni des IST » est exigée par la SPEC mais n'est pas écrite telle quelle dans la fiche OMS : la source le signale à la validatrice.

### D37. Parcours d'urgence
Saisie limitée aux 60 derniers jours. L'écran « Ce rapport n'était pas voulu » ne propose pas le DIU : la fiche OMS déconseille la pose d'un DIU d'urgence après un rapport non consenti (risque d'IST). Il n'enregistre rien et ne demande aucun récit. La raison du rapport reste facultative et peut être désélectionnée.


### D38. Export
L'export JSON contient toutes les tables ; le CSV, seulement le journal (une ligne par jour, symptômes séparés par « ; »). Les cellules qui commencent par `= + - @` sont préfixées d'une apostrophe pour éviter l'injection de formules dans un tableur. Un avertissement « fichier non chiffré » précède chaque export. Le fichier est écrit dans le cache, partagé, puis supprimé ; les restes éventuels sont effacés avec « Tout effacer ».

### D39. Taille du texte
Trois tailles dans l'application (normale, grande ×1,15, très grande ×1,3), qui s'ajoutent à la taille système. `maxFontSizeMultiplier` vaut 2 / échelle pour que l'agrandissement total reste plafonné à 200 %.

### D40. « Comprendre » et « Trouver de l'aide »
Seuls les sujets dont la source a été vérifiée sont écrits (contraception d'urgence, oubli de pilule, injections), en brouillon. La recherche est locale et ignore accents et majuscules. L'annuaire `content/annuaire/structures.json` est vide : aucune adresse ni aucun numéro n'est inventé, l'écran oriente vers le centre de santé ou la pharmacie le plus proche jusqu'à ce qu'une liste vérifiée soit fournie.

### D41. Refonte visuelle d'après la maquette fournie (25 décembre 2026)
À la demande explicite de l'utilisatrice du projet (« implemente exactement ce design », répété deux fois), l'apparence suit la maquette fournie : palette pastel (rose, bleu pervenche, lilas, pêche, citron) sur fond blanc, cartes arrondies en dégradé, ombres douces, bande de la semaine, grand anneau du cycle, barre d'onglets avec bouton « + » central, calendrier en cases rondes dans un panneau gris, anneau des tendances avec bulles de valeurs. Cela remplace la direction « Le fleuve » de la SPEC §4-5 (palette et visualisation horizontale) et la règle « pas d'ombres, pas de dégradés ». Contrastes AA vérifiés par test dans les deux thèmes.

Écarts gardés par rapport à la maquette, parce qu'ils relèvent des règles non négociables :
- Pas de nom ni de photo sur l'accueil (pas de compte ; discrétion sur un téléphone partagé) : une pastille neutre et la date du jour.
- Fourchettes au lieu de dates uniques (règle 5) : « Prochaines règles dans 9–13 jours », « attendues entre le 1er et le 9 janvier », avec le niveau de confiance.
- Fertilité affichée comme estimation, élargie de la fourchette et absente avec une méthode hormonale (SPEC §191-192) ; pas de « phase » ni de date d'ovulation au centre de l'anneau.
- L'onglet Contraception reste ; la carte « Rapport pour le médecin » mène à l'export existant (Mes données).
- La bande de la semaine ne permet pas de saisir un jour futur. Le chiffre de l'anneau (48 px) est plafonné à 125 % d'agrandissement : il fait déjà trois fois la taille du texte courant et reste lu en entier par le lecteur d'écran.

### D42. Le style de la maquette étendu à tous les écrans
Les composants de base suivent la maquette : lignes groupées dans des cartes arrondies grises (`CarteListe`) au lieu de filets pleine largeur, icônes dans une pastille ronde, boutons et puces en pilule sans bordure, bandeaux en encarts arrondis (« Non validé » garde son tour en pointillés, pour ne pas reposer sur la couleur seule), feuilles blanches avec poignée, sélecteur de date et plaquette dans un panneau gris. Les actions principales d'un écran sont des cartes en dégradé (`CarteVedette`) : ma méthode, rapport non protégé, export pour un soignant ; le temps écoulé après un rapport est mis en avant dans un encart rose. L'accueil du démarrage reçoit un visuel décoratif (l'anneau en miniature, masqué au lecteur d'écran). Comprimé oublié : contour en pointillés `terre` sur fond rose pâle.

### D43. La feuille « Noter » en listes déroulantes
Sur demande, les quatre groupes de puces (flux, douleurs, humeur, symptômes) deviennent des listes déroulantes (`src/ui/ListeDeroulante.tsx`). La liste s'ouvre en place, sous son bouton, plutôt que dans une fenêtre superposée : la feuille est déjà une fenêtre modale, et l'ordre de lecture reste naturel pour le lecteur d'écran. Choix unique : boutons radio, la liste se referme après le choix ; toucher la valeur choisie l'efface (douleur, humeur), « Aucun » efface le flux. Symptômes : cases à cocher, la liste reste ouverte. Le bouton résume la sélection (« Crampes, Fatigue ») et annonce `expanded`.

### D44. L'anneau du cycle animé et vivant
L'anneau se retrace à chaque arrivée sur l'onglet Aujourd'hui (et non plus une fois par session) : les arcs se dessinent depuis leur début, l'un après l'autre (règles, période fertile, fourchette des prochaines règles), et la pastille du jour parcourt le cycle depuis midi jusqu'au jour actuel. Quand les données changent (jour noté, nouveau jour), arcs et pastille glissent vers leur nouvelle place et le centre réapparaît en fondu. Une onde douce pulse derrière la pastille ; elle s'arrête quand l'écran est caché ou qu'une feuille est ouverte. Sans données, un balayage rose fait le tour puis s'efface, et un point de départ pulse à midi, là où le cycle commencera. Seules des propriétés SVG, `opacity` et `transform` sont animées (sur le fil de l'interface) ; en mouvement réduit, l'état final s'affiche directement, sans balayage ni pulsation.

### D45. L'anneau des tendances animé et réaligné
Les bulles ne sont plus posées sur le bord extérieur puis repoussées dans le cadre (ce qui les décalait de leur part) : chacune est centrée sur la ligne médiane de la piste, au milieu exact de sa part. Elles sont plus petites que l'épaisseur de la piste (56 dp pour 60) pour ne plus masquer les petites parts, et un écart de 3° sépare les parts. Le centre est calé sur le trou de l'anneau, la légende répartie en trois colonnes égales. Animations dans le même vocabulaire que l'anneau du cycle (D44) : à l'arrivée sur l'écran, l'anneau se trace depuis midi, chaque bulle surgit quand le tracé atteint son milieu, puis le centre et la légende apparaissent en fondu ; si les valeurs changent (cycle exclu ou réintégré), parts et bulles glissent. Le fondu est partagé (`src/ui/Apparition.tsx`). Mouvement réduit : état final immédiat.

### D46. Animations sur tous les écrans, sans cercles en pointillés
Sur demande, les cercles en pointillés sont retirés : cercle intérieur de l'anneau du cycle et ses arcs pointillés rose et bleu, cercle de l'emblème d'accueil. Restent les tirets qui portent un sens sans dépendre de la couleur : comprimé oublié, jour estimé du calendrier, bandeau « non validé ».
Mouvement commun, toujours sur `transform` et `opacity` et coupé en mouvement réduit : chaque écran (`Ecran`) fait apparaître son en-tête en fondu puis ses blocs en cascade (55 ms d'écart, plafonné au sixième) ; cartes, puces, boutons, bouton central, retour et fermeture rétrécissent légèrement à l'appui et reviennent avec un petit ressort (`usePression`) ; la liste déroulante s'ouvre en glissant, son chevron tourne ; la grille du calendrier arrive du côté du mois choisi ; la coche d'un comprimé pris surgit ; l'icône d'un état vide apparaît en zoom.

### D47. Fourchette des prochaines règles en bande pâle sur l'anneau
Sur demande, les tirets de l'anneau sont retirés. La SPEC (§126) prévoit une zone pointillée pour les prochaines règles ; l'exigence de fond est gardée : la zone couvre toute la fourchette, jamais un point unique. Elle devient une bande pleine, de la largeur des arcs, en rose à 30 % d'opacité. L'information ne repose pas sur la couleur seule : le centre de l'anneau donne la fourchette en chiffres avec son niveau de confiance, et le lecteur d'écran la lit. Le calendrier garde son jour estimé en pointillés.

### D48. Bande de la semaine vivante
La bande montre le cycle : sous chaque jour, un repère aux couleurs de l'anneau (trait plein pour les règles notées, trait pâle pour les règles estimées, trait bleu pour la période fertile estimée, point pour des traces), annoncé aussi au lecteur d'écran (« règles notées », « période fertile estimée »…). Un jour noté a son chiffre dans un disque plein, qui remplace la coche : celle-ci masquait le chiffre sur les cases étroites. Les jours à venir ont un chiffre atténué.
Mouvement : à chaque arrivée sur l'onglet, les jours apparaissent en onde depuis aujourd'hui, dont la pastille surgit avec un léger ressort ; les repères s'étirent, le disque d'un jour noté surgit à l'enregistrement, chaque jour rétrécit à l'appui. Mouvement réduit : affichage direct.
Aujourd'hui (révisé sur demande) : la pastille jaune large, bordée, avec le mot « Aujourd'hui », est remplacée par une capsule verticale de la même largeur que les autres jours, en dégradé rose pâle vers lilas avec une ombre douce ; elle porte l'initiale du jour comme ses voisins. « Aujourd'hui » reste annoncé au lecteur d'écran (état sélectionné et libellé).

### D49. Barre d'onglets animée, avec ses états
La barre sort de `app/(onglets)/_layout.tsx` vers `src/features/navigation/BarreOnglets.tsx` (testable). React Native n'a ni pseudo-éléments ni `:hover` ; les équivalents demandés sont des vues et des événements :
- avant (`::before`) : une pastille lilas glisse avec un ressort derrière l'icône de l'onglet actif, placée d'après la mesure de chaque entrée ;
- après (`::after`) : un point `terre` sous le libellé de l'onglet actif, qui surgit à la sélection ; l'icône actif rebondit une fois ;
- actif (appui) : l'entrée rétrécit puis revient (`usePression`) ; le bouton « Noter » aussi ;
- survol (souris, pavé, stylet ; web et tablettes) : voile léger sur l'entrée et icône qui monte de 2 dp ; sur « Noter », le bouton monte et le + pivote d'un quart de tour ;
- focus clavier : anneau `pervenche`, seulement pour une navigation au clavier (`:focus-visible` sur le web, pas après un clic).
L'onglet actif reste signalé par la couleur, la pastille, le point et l'état sélectionné lu au lecteur d'écran (jamais la couleur seule). Mouvement réduit : la pastille se place sans glisser, rien ne rebondit ni ne monte ; voile et anneau restent.

### D50. Mêmes états pour les cartes et les boutons
Les états de la barre d'onglets (D49) sont généralisés dans `src/ui/Etats.tsx` (`useEtats`, `CoucheEtats`, `Decalage`, `focusClavier`) et appliqués aux boutons (`Bouton`, retour, fermeture), aux cartes (`CarteAction`, `CarteVedette`), aux lignes de liste, aux puces et au déclencheur de la liste déroulante :
- avant : un voile sur l'élément, 6 % au survol et 10 % à l'appui (voile clair sur les fonds sombres) ; il remplace les `active:opacity-*` ;
- après : l'élément final réagit au survol : flèche de la carte vedette vers le haut à droite, pastille de la carte d'action qui monte, chevron des lignes vers la droite, flèche de retour vers la gauche, chevron de la liste vers le bas, icône des boutons vers la droite ;
- actif : l'élément rétrécit à l'appui et revient avec un ressort ;
- survol : les cartes montent de 2 dp, les boutons de 1 dp ;
- focus clavier : anneau `pervenche` de 3 dp aux coins de l'élément, jamais après un clic.
Mouvement réduit : ni rétrécissement, ni montée, ni déplacement ; voile et anneau restent.

### D51. Cases du calendrier et cloche des rappels
Les cases du calendrier et du sélecteur de date reçoivent les états communs (D50) : voile et anneau de focus clavier sur le disque, appui qui rétrécit la case, et au survol le disque monte de 2 dp pendant que le repère du dessous (trait, point) reste en place.
La cloche des rappels devient un composant (`src/ui/Cloche.tsx`), dans la ligne « Mes rappels » de Contraception et dans l'en-tête d'Aujourd'hui. Elle est dynamique : la ligne affiche le prochain rappel (« Prochain rappel : samedi 26 décembre à 20:00 ») ou « Aucun rappel programmé », et un point `terre` surgit quand un rappel est programmé (l'information n'est donc jamais portée par le seul point). Elle est animée : avec un rappel programmé, elle sonne à l'arrivée (balancement amorti, pivot en haut) ; elle sonne aussi au survol et à l'appui de son conteneur. `LigneListe` accepte pour cela un `visuel` qui reçoit les états de la ligne. Mouvement réduit : cloche immobile, le point reste. La clé `contraception.rappelsAide`, devenue inutile, est retirée.

### D52. Flèches du calendrier avec les états communs
Les flèches de mois du calendrier et du sélecteur de date passent par un bouton rond commun, `BoutonIcone` (48 dp, une icône, libellé pour le lecteur d'écran), qui porte les états de D50 : voile, appui qui rétrécit, focus clavier, et au survol la flèche glisse de 3 dp vers le mois où elle mène. Une flèche désactivée reste à 30 % d'opacité, sans état. Le bouton du mois (« Novembre ⌄ ») reçoit les mêmes états, son chevron descend au survol.

### D53. Puces du formulaire avec les états communs
Les options des listes déroulantes de la feuille « Noter » (et de toute `ListeDeroulante`) reçoivent les états de D50 : voile, appui, focus clavier ; au survol, la puce de fin (rond pour un choix unique, case pour un choix multiple) grossit légèrement (`Decalage` accepte désormais une échelle) ; la coche surgit avec un léger ressort quand l'option est choisie. Les puces `Puce` gagnent la même coche animée et montent de 1 dp au survol. Mouvement réduit : ni grossissement, ni montée, ni ressort ; voile, anneau et coche restent.

### D54. Compteur, clavier du code et comprimés avec les états communs ; phrase de fiabilité qui glisse
Les derniers éléments touchables reçoivent les états de D50 :
- boutons ± du compteur de durée : ils passent par `BoutonIcone` (nouvelles options `surface` et `echelleSurvol`) ; au survol, le signe grossit à 1,12 ; désactivés, 30 % d'opacité au lieu de 40 % ;
- touches du clavier du code secret : voile, appui qui rétrécit la touche, chiffre ou icône qui grossit à 1,1 au survol, focus clavier ;
- comprimés de la plaquette : voile sur la pastille (clair sur un comprimé pris), appui qui rétrécit, pastille qui monte de 2 dp au survol. Un comprimé futur, non touchable, n'a aucun état.

Dans la carte « prochaines règles » du calendrier, la phrase de fiabilité (« Estimation peu sûre : il faut encore quelques cycles notés. ») glisse depuis la gauche (24 dp, fondu de 520 ms, après 260 ms pour laisser entrer la carte). Le glissement se rejoue à chaque retour sur l'onglet et quand la phrase change. `Apparition` accepte pour cela un point de départ (`depuis`) et une durée. Mouvement réduit : la phrase est affichée tout de suite.

### D55. Points du code secret animés
Les points de progression du code secret ne sont pas touchables : le survol et l'appui de D50 n'ont pas de sens pour eux. Ils reprennent les repères avant / actif / après de la barre d'onglets (D49) :
- avant (chiffre saisi) : le disque indigo surgit avec un ressort et repart en fondu quand on efface ;
- actif (prochain chiffre) : anneau `pervenche`, 25 % plus grand, qui glisse d'un point au suivant ;
- après : anneau `encre-douce`.

Quand une erreur arrive (code refusé, codes différents), la rangée tremble et les anneaux vides passent en `terre`. Le message d'erreur reste affiché : la couleur ne porte jamais seule l'information. Le libellé lu (« 2 chiffres saisis sur 6 ») ne change pas. Mouvement réduit : ni ressort, ni agrandissement, ni secousse ; les couleurs et le remplissage restent.

### D56. Interrupteurs des réglages avec les états communs
L'interrupteur natif (`Switch`) est remplacé par un interrupteur dessiné. Le natif ne permettait ni voile, ni survol, ni focus maîtrisé, et son pouce changeait de couleur selon la plateforme.
- Toute la ligne est désormais la vraie cible : rôle « switch », état coché lu au lecteur d'écran, `aria-checked` sur le web.
- La ligne reçoit les états de D50 : voile, appui qui la rétrécit à peine, focus clavier.
- Au survol, la pastille grossit de 10 % ; à l'appui, elle s'étire en largeur.
- En basculant, la pastille glisse avec un ressort et le fond indigo apparaît en fondu par-dessus la piste grise. La position de la pastille porte l'état, pas la seule couleur.

Mouvement réduit : la pastille change de côté en 120 ms, sans ressort ni déformation. Les tests basculent maintenant par un appui sur la ligne.

### D57. État coché transmis au navigateur
`react-native-web` ne traduit pas `accessibilityState` : sur le web, un lecteur d'écran ne savait pas qu'une puce, une option de liste, un comprimé ou un interrupteur était coché, ni qu'un comprimé futur était désactivé. Une fonction commune, `aria()` (`src/ui/Etats.tsx`), produit les attributs `aria-checked`, `aria-selected`, `aria-disabled` et `aria-expanded` à partir du même état. Elle est étalée sur le `Pressable` à côté d'`accessibilityState`, qui reste la source pour iOS et Android (React Native y fond les attributs ARIA dans l'état accessible). Elle est appliquée aux puces, aux options des listes déroulantes, aux comprimés et aux interrupteurs.

### D58. Profil modernisé : cartes, choix segmentés, aperçu vivant
L'écran Profil passe d'une liste de puces à des cartes de réglage, qui entrent en cascade avec l'écran. Chacune a une pastille d'icône colorée qui surgit avec un ressort, un titre et une aide.
- **Durées de référence** : la carte compte deux blocs séparés par un filet. Quand la durée est connue, le compteur arrive en glissant ; « Je ne sais pas » le remplace par le seul libellé. Dans tout compteur, la valeur monte quand elle augmente et descend quand elle diminue.
- **Langue, thème, taille du texte** : nouveau composant `ChoixSegmente`, un groupe radio en segments.
  - Une pastille indigo glisse avec un ressort sous l'option choisie. Seule sa position est animée (transform) ; sa taille suit le segment.
  - L'option choisie passe en texte clair et son icône rebondit.
  - Chaque segment a les états communs (D50).
  - Le thème montre téléphone / soleil / lune ; la taille montre « Aa » à trois tailles, pour voir l'écart avant de choisir.
- **Aperçu de la taille** : la phrase est posée dans un encart et se rejoue en fondu à chaque changement.

Mouvement réduit : la pastille saute, rien ne rebondit ni ne glisse. Les identifiants de test et les libellés lus restent les mêmes ; seule la clé `profil.exempleTaille` (« Aa ») est ajoutée.

### D59. Écran Sécurité au design du Profil
L'écran Confidentialité reprend le langage de D58. La carte à pastille d'icône devient un composant partagé, `CarteReglage` (`src/ui/CarteReglage.tsx`), utilisé par le Profil et la Sécurité. Elle accepte des lignes pleine largeur (`lignes`), séparées par un filet.
- **Code d'accès** : carte à pastille lilas. L'avertissement « code oublié » passe en aide de la carte. Les lignes créer / changer / supprimer et l'interrupteur de biométrie sont dans la carte.
- **Verrouiller après** : carte à pastille pêche. Les trois délais passent en `ChoixSegmente` vertical (nouvelle option `sens="colonne"`), car « Dès que je quitte l'application » est trop long pour trois segments côte à côte. La pastille indigo y glisse verticalement.
- **Captures d'écran** : son interrupteur garde sa carte. `Interrupteur` accepte désormais une icône en tête de ligne (pastille ronde, comme `LigneListe`) : empreinte pour la biométrie, œil barré pour les captures.

Le parcours du code (clavier) ne change pas. Les identifiants de test et les libellés lus restent les mêmes ; aucune nouvelle chaîne n'est ajoutée.

### D60. Écran Rappels au design du Profil
L'écran Rappels reprend le langage de D58 et D59, sans nouvelle chaîne :
- **Rappel quotidien et relances** : une carte de lignes. Chaque interrupteur a sa pastille d'icône (cloche, horloge). Les relances apparaissent en fondu quand le rappel quotidien est activé.
- **Heure du rappel** : une `CarteReglage` (pastille lilas) qui arrive en glissant quand le rappel quotidien est activé. L'heure choisie est affichée en grand (« 20 h ») et glisse à chaque changement ; les deux compteurs sont dessous. `ChoixHeure` accepte pour cela `marge` et `afficherLibelle`. L'affichage en grand est masqué au lecteur d'écran : les compteurs annoncent déjà l'heure.
- **Fin de plaquette et prochaine date** : une carte de lignes avec pastilles (comprimé, calendrier).
- **Aperçu** : une `CarteReglage` (pastille pêche). Les notifications d'exemple ont l'allure d'une notification (pastille cloche indigo, ombre douce) et se rejouent en cascade quand leur texte change. L'interrupteur « Masquer aussi le nom Bomwasi », qui modifie justement ce texte, est dans la même carte.

Mouvement réduit : rien ne glisse ni ne se rejoue ; le contenu est affiché directement.

### D61. Écran Méthode au design du Profil
L'écran Méthode (choisir ou modifier) reprend le langage de D58 à D60, sans nouvelle chaîne :
- **Méthode** : `CarteReglage` à pastille lilas (comprimé). Les neuf méthodes passent de puces empilées à un `ChoixSegmente` vertical : la pastille indigo glisse d'une méthode à l'autre.
- **Type de pilule progestative** : carte à pastille rose pâle, qui arrive en glissant quand on choisit la pilule progestative. Même choix vertical ; « Je ne sais pas » y est une option comme les autres (valeur interne `nsp`, enregistrée comme `null`).
- **Date de début / de pose** : carte à pastille pêche (calendrier) avec le sélecteur de date.
- **Durée** : carte à pastille rose pâle (horloge). Le compteur arrive en glissant quand la durée est connue ; la case « Je ne connais pas la durée » reste dessous.

Les cartes qui dépendent du type choisi arrivent en glissant. Les identifiants de test et les libellés lus restent les mêmes. Le bouton « Enregistrer » reste fixé en pied d'écran.

### D62. Onglet Contraception au design du Profil
L'onglet Contraception reprend le langage de D58 à D61, sans nouvelle chaîne. Les deux cartes vedettes en dégradé (« Ma méthode », « Contraception d'urgence ») restent les points forts de l'écran.
- Leurs titres de section reçoivent l'en-tête à pastille des cartes de réglage, extrait en `EnteteReglage` (`src/ui/CarteReglage.tsx`, option `marge` hors d'une carte).
- **Ma plaquette** devient une `CarteReglage` (pastille rose pâle). La période, ou « aucune plaquette » / « terminée », passe en aide de la carte. Le bandeau de renouvellement et le bouton « Commencer une plaquette » sont dans la carte. La grille des comprimés, le bouton « plaquette suivante » et le lien « J'ai oublié une pilule » sont des lignes pleine largeur. `GrillePlaquette` accepte `marge={false}` : pleine largeur, sans fond propre. Ainsi les sept comprimés de 44 dp tiennent encore sur un écran de 360 dp.
- **Mes rappels** et **Historique** deviennent des `CarteReglage` à lignes (pastilles horloge et calendrier). La cloche animée de la ligne des rappels est conservée.

### D63. Onglet Moi au design du Profil
Les deux groupes de l'onglet Moi, « Réglages » et « Informations », deviennent des `CarteReglage` à lignes, comme l'écran Sécurité (D59). Leurs titres passent dans la carte avec une pastille d'icône qui surgit : curseurs sur fond lilas pour les réglages, bibliothèque sur fond pêche pour les informations. Deux icônes propres (`reglages`, `informations`) évitent de répéter celle de la première ligne. Les lignes, leurs sous-titres (dont l'état du code d'accès) et leurs destinations ne changent pas.

### D64. Noter un rapport et rappels jusqu'à la prise
Décision de l'utilisatrice du projet (2026-12-26) : on peut noter un rapport ; l'application demande s'il était protégé ; sinon, elle propose la contraception d'urgence et la rappelle toutes les 2 h jusqu'à ce qu'une prise soit notée.
- **Entrées** : une ligne « Noter un rapport » dans la feuille « Noter », et la carte « Contraception d'urgence » existante de l'onglet Contraception. Nouvel écran `app/rapport.tsx` avec une seule question.
- **Oui** : félicitations, et **rien n'est enregistré** (choix de l'utilisatrice du projet ; moins de données sensibles).
- **Non, ou doute** : le parcours d'urgence existant (`/urgence`) enregistre le rapport. Le doute (préservatif qui glisse, oubli de méthode) est explicitement rangé du côté « Non ».
- **Écart à SPEC §7.8** (« au plus deux rappels neutres ») : rappels toutes les 2 h à partir de l'heure du rapport, jusqu'à 120 h (fenêtre de SPEC §7, limites inchangées). Pause la nuit de 22 h à 7 h : un rappel qui tomberait la nuit est reporté à 7 h, sans doublon. La proposition de test à 21 jours reste.
- **Prise notée** : `Rapport.priseUrgence` (instant ISO), colonne `prise_urgence` (migration v2). Sur l'écran de la situation, « C'est fait » note la prise et ne garde que le rappel du test ; « Annuler » rétablit les rappels restants. Sans prise notée et tant qu'il est encore temps d'agir, l'accueil affiche « Un petit point t'attend », qui ouvre la situation.
- **Notifications** : le texte reste neutre et inchangé (règle 3). La permission est demandée juste après l'enregistrement du rapport, quand des rappels sont programmés.
- Les textes en lingala sont des brouillons à relire (D7).

### D65. Historique des rapports, avec partenaire facultatif
Décision de l'utilisatrice du projet (2026-12-26) : on peut consulter l'historique des rapports notés, avec leur date, leur heure et le nom du partenaire (facultatif). Les rapports protégés sont désormais enregistrés aussi, ce qui remplace le « rien n'est enregistré » de D64.
- **Modèle** : `Rapport.protege` (booléen) et `Rapport.partenaire` (texte ou null), migration v3 (`protege INTEGER NOT NULL DEFAULT 0`, `partenaire TEXT`). Les rapports existants deviennent « non protégés » sans partenaire, ce qu'ils étaient. Le nom est nettoyé (espaces) et limité à 40 caractères (`nettoyerPartenaire`).
- **Saisie** : « Noter un rapport » demande d'abord quand (date, heure) et avec qui (facultatif), puis la question. Oui : le rapport protégé est enregistré sans aucun rappel, puis félicitations (avec un lien vers l'historique). Non : le parcours d'urgence s'ouvre prérempli (date, heure, partenaire). La saisie d'urgence directe a aussi le champ partenaire. Une heure future est refusée dans les deux cas.
- **Rapport protégé** : jamais de carte « Un petit point t'attend » ni de rappel (`urgenceEnCours`, `rappelsPonctuelsRapport`).
- **Historique** (`/rapports`) : ouvert depuis l'onglet Contraception, où il remplace la liste des rapports des 30 derniers jours. Les rapports sont regroupés par mois, du plus récent au plus ancien. Chaque ligne donne la date et l'heure, « Protégé » ou « Non protégé » en toutes lettres (le bouclier et sa couleur ne sont pas seuls), et le partenaire s'il est noté.
- **Détail** (`/rapports/[id]`) : état du rapport ; lien vers le suivi d'urgence s'il n'était pas protégé ; partenaire modifiable ou effaçable (les rappels sont recalculés à l'identique) ; suppression en deux temps.
- **Confidentialité** : le nom reste sur le téléphone, dans la base chiffrée. Il n'apparaît jamais dans une notification. Il figure dans l’export JSON de « Mes données », comme les autres données (le CSV ne contient que le journal).
- Les textes en lingala sont des brouillons à relire (D7).

### D66. Écran Mes données au design du Profil
L'écran Mes données reprend le langage de D58 à D63, sans nouvelle chaîne :
- **Exporter** : `CarteReglage` à pastille lilas (téléchargement). Les deux exports sont des lignes pleine largeur ; l'export du journal (CSV) prend l'icône calendrier pour se distinguer de l'export complet (JSON). Le bandeau « Export terminé » apparaît en fondu dans la carte.
- **Effacer** : `CarteReglage` à pastille pêche (corbeille), avec la ligne « Tout effacer ».

L'avertissement avant export (feuille), l'effacement en deux temps, les identifiants de test et les libellés lus ne changent pas.

### D67. Écran Comprendre au design du Profil
L'écran Comprendre reprend le langage de D58 à D66 :
- **Recherche** : `CarteReglage` à pastille pêche (loupe). Le titre de la carte nomme le champ, qui masque donc son libellé visible ; le libellé reste lu au lecteur d'écran. `Champ` accepte pour cela `afficherLibelle={false}`, comme `ChoixHeure`.
- **Articles** : `CarteReglage` à pastille lilas (bibliothèque). Son titre donne le nombre d'articles trouvés (« 3 articles »), mis à jour pendant la recherche : c'est la seule nouvelle chaîne (`comprendre.articles`, brouillon lingala à relire, D7). Les articles sont des lignes pleine largeur avec l'icône livre ouvert.
- Le bandeau « Non validé » reste entre les deux cartes. Sans résultat, l'état vide remplace la carte des articles.

Les identifiants de test et la recherche locale ne changent pas. Le projet n'a pas de configuration Prettier : `app/rapports/index.tsx`, qu'un formatage par défaut avait passé en guillemets doubles, revient au style du projet (guillemets simples).

### D68. Écran Trouver de l'aide au design du Profil
L'écran Aide reprend le langage de D58 à D67, sans nouvelle chaîne :
- **Annuaire vide** (cas actuel, `content/annuaire/structures.json` est vide) : une `CarteReglage` à pastille lilas (soin) dit qu'aucune adresse vérifiée n'existe encore. Le conseil « rends-toi au centre de santé ou à la pharmacie la plus proche » est mis en avant dans la carte, dans un encart pêche avec l'icône info.
- **Annuaire rempli** : une carte par type de structure (centre de santé, pharmacie, hôpital, soutien), dans cet ordre, sans carte pour un type absent. La pharmacie a le comprimé sur fond pêche ; les autres types ont le soin sur fond lilas ou rose pâle. Chaque structure est une ligne : nom, puis adresse, numéro et horaires tels que fournis par l'annuaire. Le type n'y est plus répété, puisque la carte le nomme. Le bandeau « Non validé » reste au-dessus.

Rien n'est inventé : le test du cas rempli utilise une structure fictive, déclarée dans le test seulement.

### D69. Écran À propos au design du Profil
L'écran À propos reprend le langage de D58 à D68, sans nouvelle chaîne :
- **Ce que Bomwasi ne fait pas** : `CarteReglage` à pastille pêche (alerte). Les quatre limites deviennent des lignes informatives, chacune avec son icône : soin (avis médical), calendrier (prévisions), bouclier (protection), verrou (données).
- **Versions** : carte à pastille lilas (info). Ligne de l'application (téléphone, numéro de version à droite) et ligne des contenus médicaux (livre ouvert) avec leur état de validation.
- **Sources** : carte à pastille rose pâle (bibliothèque). L'aide « nécessite une connexion » passe sous le titre. Chaque source s'ouvre dans le navigateur ; son icône devient la flèche « ouvrir » au lieu de « info ».

Les identifiants de test et les textes ne changent pas.

### D70. Écrans d'urgence au design du Profil
La saisie (« Rapport non protégé ») et la situation d'un rapport reprennent le langage de D58 à D69, sans nouvelle chaîne :
- **Saisie** : mêmes cartes « Quand ? » (date et heure) et « Avec qui ? » que « Noter un rapport ». Elles sont extraites en `CarteQuand` et `CartePartenaire` (`src/features/contraception/SaisieRapport.tsx`) et partagées par les deux écrans. Le titre « Quand ? » nomme déjà l'heure : le libellé « Heure » est masqué (lu au lecteur d'écran), les compteurs gardent « Heures » et « Minutes ». La raison facultative passe dans une carte à pastille lilas (info), avec ses puces. Les libellés devenus inutiles (`urgence.date`, `urgence.heure`) sont retirés.
- **Situation** : la carte en dégradé (temps écoulé et restant) reste le point fort. La carte de prise et le bloc « Contraception d'urgence » formaient deux cartes au même titre et à la même icône ; elles deviennent une seule carte, avec quoi faire puis, sous un filet, l'état de la prise et « C'est fait » / « Annuler ». `urgence.priseTitre` est retiré. « Délai dépassé » (soin, pêche), « Prévention du VIH » (bouclier, rose pâle), « À savoir » (info, lilas) et « Test de grossesse » (calendrier, pêche, texte en aide) deviennent des `CarteReglage`. `BlocMedical` accepte `marge={false}` pour se placer dans une carte.

L'écran « Ce rapport n'était pas voulu » reste sobre et inchangé (SPEC §7, point 7). Les identifiants de test sont conservés (`section-contraception` est désormais le bloc médical dans la carte de prise).

### D71. Écran « J'ai oublié une pilule » au design du Profil
L'écran Oubli reprend le langage de D58 à D70, sans nouvelle chaîne :
- **Une question par carte** (`CarteReglage`) : nombre de comprimés oubliés (comprimé, lilas), numéro du premier oublié (calendrier, pêche), dosage d'estrogène (info, rose pâle), ou retard en heures pour la pilule progestative (horloge, lilas), puis rapport récent (partenaire, pêche). La question est le titre de la carte et son aide passe dessous. Les compteurs masquent leur libellé, qui répétait la question ; il reste lu au lecteur d'écran. `Compteur` accepte pour cela `afficherLibelle={false}`, comme `ChoixHeure` et `Champ`.
- **Ce qu'il faut faire** : le résultat arrive en fondu dans une carte à pastille lilas (coche), avec le texte médical (`BlocMedical marge={false}`, bandeau « Non validé » compris) et, si besoin, le bouton vers le parcours d'urgence. Le conseil « demande en pharmacie » reste en bandeau sous la carte.

Le calcul, les identifiants de test et l'état vide (« Aucune pilule notée ») ne changent pas.

### D72. Phase 8 : lingala, accessibilité, performances, build
- **Audit d'accessibilité automatique** (`__tests__/accessibilite.test.tsx`) : les 28 écrans sont rendus avec des données. Tout élément interactif (bouton, lien, interrupteur, case, onglet…) doit avoir un nom lu au lecteur d'écran, tout champ un `accessibilityLabel`. Un texte ne peut pas plafonner son agrandissement sous 200 % (`maxFontSizeMultiplier` < 2), sauf un texte décoratif dans un élément déjà nommé, plafonné à 125 % au moins (bulles des anneaux). Les initiales des jours du calendrier et du sélecteur de date ne sont plus plafonnées ; les bulles des anneaux passent de 100 % à 125 %.
- **Nombres décimaux** : `libelleNombre` écrit « 28,5 » et non « 28.5 » (tendances).
- **Fuseaux horaires** : Jest fige `process.env` par fichier ; changer `TZ` dans un test ne fait rien. `__tests__/fuseau.test.ts` est donc lancé par `npm run test:fuseaux` dans six fuseaux réels (Kinshasa, Lubumbashi, Paris et New York avec changement d'heure, Kiritimati UTC+14, Pago Pago UTC−11), inclus dans `npm run check`.
- **Définition de « terminé »** (`__tests__/definition-termine.test.ts`) : aucun appel réseau dans le code (recherche statique de `fetch`, XHR, WebSocket, envoi de fichiers, jeton de notification push) ni pendant un parcours et un export (espions) ; aucune dépendance d'analyse, de suivi ou de mise à jour à distance ; seul « À propos » ouvre un lien, vers une source https sans paramètre. Cycles irréguliers : confiance jamais « bonne », fourchette large, cycles atypiques signalés. Données vides : aucune prédiction, listes vides, export valide.
- **Relecture du lingala** : aucune correction faite sans locuteur. `npm run relecture:exporter` écrit `docs/relecture-lingala.csv` (clé, français, brouillon lingala, colonne « lingala_corrige » à remplir, remarque ; UTF-8 avec BOM pour les tableurs). `npm run relecture:importer -- <fichier>` reporte les corrections dans `ln.json` ; il refuse tout le fichier si une clé est inconnue ou si une correction change les variables `{{x}}`, et n'écrit rien sans correction. Logique pure et testée dans `src/domain/relecture.ts`.
- **Performances** : prédiction sur cinq ans de journal mesurée à 2,6 ms ; les écrans principaux la mémorisent déjà. La seule liste sans limite, l'historique des rapports, affiche les 12 derniers mois puis 12 de plus par « Mois précédents » (`historique.plusAnciens`, brouillon lingala à relire).
- **Mouvement réduit** : sur l'APK, avec « Supprimer les animations » d'Android, l'accueil restait parfois vide, ou sans les jours à venir de la bande de la semaine. Reanimated, en sautant une animation `entering` réglée sur `ReduceMotion.System`, laissait la vue à opacité 0. Désormais, `useEntree()` (dans `Apparition.tsx`) ne donne aucune animation d'entrée en mouvement réduit, et les 27 `entering` du code passent par lui (`entering={siMouvement(…)}`, vérifié par test). Après correction, 5 démarrages sur 5 sont complets.
- **Anneau du cycle à 200 %** : le centre débordait de l'anneau et la pastille du jour couvrait « Estimation peu sûre ». Les textes du centre s'agrandissent désormais jusqu'à 125 % (`AGRANDISSEMENT_CENTRE`), et l'anneau grandit d'autant quand la largeur le permet. L'anneau reste un seul élément lu en entier par TalkBack.
- **Build** : `BOMWASI_PRODUCTION=1` (ou le profil EAS `production`) refuse la configuration tant qu'un contenu médical est en `brouillon` (26 aujourd'hui). Un APK de test est construit sans ce drapeau (`./gradlew assembleRelease`, signé avec la clé de débogage) ; il ne doit pas être distribué.

L'état de chaque point de la section 12 est tenu dans `docs/TERMINE.md`.

### D73. Anglais et nouveau choix de la langue
- **Anglais** (`src/i18n/en.json`), à la demande de l'utilisatrice du projet : mêmes clés et mêmes variables que le français, vérifié par test comme le lingala. Un appareil réglé en anglais démarre en anglais ; toute autre langue non prise en charge démarre en français. Les polices restent celles du français (Bricolage et Noto) ; seul le lingala passe tout en Noto.
- **Contenus médicaux** : ils n'existent qu'en français. En anglais comme en lingala, ils s'affichent en français avec la mention « This text is not available in English yet: it is shown in French. ». Le schéma des contenus accepte désormais `en`, sans aucun contenu anglais écrit.
- **Heures et décimales selon la langue** : « 20 h », « 7 h 30 » et « 28,5 » en français et en lingala, « 20:00 », « 7:30 » et « 28.5 » en anglais (`heure.formatPile`, `heure.formatMinutes`, `commun.separateurDecimal`). `formatHeure(t, …)` remplace `libelleHeure` du domaine ; les rappels gardent l'heure brute (« 20:00 »), mise en forme au moment d'écrire la notification. L'heure du prochain rappel et celle de la prise d'urgence, écrites jusqu'ici « 15:30 » en français, deviennent « 15 h 30 » comme ailleurs.
- **Notifications** : le test des mots sensibles couvre aussi l'anglais (period, pill, tablet, intercourse, sex, fertile, pregnant, blood, menstruation). Le rapport sexuel se dit « intercourse » dans l'interface, jamais dans une notification.
- **Choix de la langue** (`ChoixLangue`), au démarrage et dans Profil : une carte par langue, avec une pastille à son code (FR, LN, EN), son nom écrit dans cette langue et dans sa police (Noto pour « Lingála »), une salutation pour la reconnaître (« Bonjour ! », « Mbote ! », « Hello! ») et un rond coché pour la langue choisie. La sélection se voit au bord indigo et à la coche, jamais à la couleur seule. Groupe de boutons radio pour le lecteur d'écran ; états d'appui et de survol de D50. Noms, codes et salutations sont identiques dans les trois fichiers (vérifié par test). L'anglais n'a pas besoin de relecture externe ; le lingala reste à relire (D72).
- **Tests** : l'appareil de test est réglé en français dans `jest.setup.ts`, sinon l'anglais de la machine aurait changé la langue de départ des tests.

### D74. Présentation animée et compte local
- **Demande** : une présentation moderne et animée, puis « se connecter ou créer un compte » avant d'entrer dans l'application. Choix validés par l'utilisatrice du projet : un **compte local** et les questions de démarrage **après** le compte.
- **Compte local, jamais en ligne** : un prénom ou surnom (`reglages.pseudo`, 30 caractères au plus, espaces réduits, jamais vide) et le code à 6 chiffres déjà gardé dans le coffre (empreinte salée). Pas d'e-mail, pas de mot de passe, aucun serveur : la règle « sans compte » de SPEC §2 vise un compte en ligne, qui n'existe toujours pas. Les textes « pas de compte » deviennent « pas de compte en ligne ». « Se connecter », c'est saisir son code sur l'écran Verrou, qui salue désormais par le prénom (« Bon retour, … »).
- **Parcours** : présentation (4 diapositives) → compte (créer / « J'ai déjà un compte ») → créer le compte (prénom, code saisi deux fois, biométrie facultative) → 4 questions (naissance, dernières règles, durées, contraception) → accueil. Sans compte sur le téléphone, « J'ai déjà un compte » explique que le compte reste sur le téléphone où il a été créé et propose d'en créer un ; il n'y a rien à retrouver ailleurs. Les écrans `bienvenue`, `confidentialite` et `protection` disparaissent : la langue se choisit sur la première diapositive, la confidentialité est la quatrième.
- **Aiguillage** (`app/index.tsx`) : démarrage terminé → accueil ; compte créé mais questions non finies → première question ; sinon → présentation. Dans `(demarrage)`, les questions sont protégées par `Stack.Protected guard={pinActif}` : après un effacement total, on revient à la présentation.
- **Code obligatoire** : le compte n'existe pas sans code, il est donc demandé à chaque ouverture, même au milieu des questions (`verrouille: pinActif`). « Supprimer le code » quitte l'écran Sécurité ; le code se change toujours. « Créer un code » n'y reste que pour une installation antérieure sans code.
- **Présentation** : défilement horizontal page par page. Le visuel glisse plus vite que le texte (parallaxe), avec fondu et léger zoom, et un trait indigo suit le doigt sur la pagination. Les visuels sont faits de formes en dégradé et de pastilles d'icônes de 24 dp qui flottent doucement. Tout passe par `transform` et `opacity`. En mouvement réduit, il n'y a ni parallaxe ni flottement, et la pagination saute d'un point à l'autre. Seule la diapositive visible est lue par le lecteur d'écran. Chaque diapositive défile verticalement quand la police est agrandie. « Passer » mène directement au compte.
- **Prénom ailleurs** : salutation de l'accueil (« Bonjour, … ! ») et carte modifiable dans Profil (un prénom vide n'est jamais enregistré). Il reste sur le téléphone, comme toutes les données, et n'apparaît dans aucune notification.
- **Lingala** : les nouveaux textes sont des brouillons, ajoutés à `docs/relecture-lingala.csv`.

### D75. « Mon cycle » juste après le compte
- **Demande** : une maquette « Mon cycle » à remplir après la connexion, avec prénom facultatif, durée moyenne du cycle, durée des règles, premier jour des dernières règles au format AAAA-MM-JJ et raccourcis « Aujourd'hui », « -7 jours », « -14 jours », puis un bouton « Enregistrer ».
- **Un seul écran** à la place des questions « dernières règles » et « durées ». Le démarrage compte 3 étapes : Mon cycle → année de naissance → contraception. Ces deux questions ne figurent pas dans la maquette mais servent ailleurs (contenus adaptés, méthode et rappels) : elles sont gardées.
- **Prénom facultatif** : il n'est plus demandé à la création du compte (un code suffit) mais dans « Mon cycle », et Profil permet de l'effacer. Sans prénom, l'écran de connexion dit « Bon retour » et l'accueil « Bonjour ! ».
- **Durées** : compteurs à 28 et 5 jours par défaut, sans « Je ne sais pas » comme sur la maquette. Une durée déclarée ne sert que tant que deux cycles complets ne sont pas notés, avec une confiance toujours « faible » : déclarer 28 jours revient à ne rien déclarer.
- **Date** : champ texte, les tirets s'ajoutent en tapant, clavier numérique. Une date vide reste non renseignée ; sinon elle doit exister, ne pas être dans le futur et dater de 120 jours au plus, comme l'ancien sélecteur. Les raccourcis remplissent le champ et sont cochés quand la date leur correspond (boutons radio pour le lecteur d'écran, jamais la couleur seule).
- **Textes** : tutoiement comme dans tout Bomwasi (« tes dernières règles » au lieu de « vos »). Couleurs et polices restent celles de l'application.

### D76. Même carte pour l'année de naissance
- L'écran « année de naissance » reprend la carte de « Mon cycle » : fond `surface`, bord fin, grand titre, aide, champ, puis les actions dans la carte (« Enregistrer » et « Je préfère ne pas répondre ») au lieu du pied d'écran. Composant commun `CarteQuestion` (`src/features/session/CarteQuestion.tsx`), utilisé par les deux écrans.
- Aucun exemple d'année dans le champ : il pourrait passer pour une réponse déjà donnée. Bornes et refus de répondre inchangés.

### D77. Contraception en carte, article « calculer son cycle », dossier « Ma santé »
- **Contraception** : la dernière question du démarrage reprend la carte de D75 et D76 (`CarteQuestion`) : titre, aide, puces de méthode en grille, puis « Enregistrer » dans la carte.
- **Article « Calculer son cycle et ses prochaines règles »** (`article.cycle`, premier de Comprendre) : jour 1 = premier jour des règles ; compter jusqu'à la veille des suivantes, avec un exemple chiffré ; ajouter la durée habituelle pour estimer les prochaines ; 21 à 35 jours est courant ; l'ovulation et donc la période la plus fertile restent des **probabilités**, une grossesse reste possible, même juste après les règles, et compter les jours ne suffit pas pour l'éviter ; Bomwasi donne une fourchette et un niveau de confiance. Faits repris de la page NHS « Fertility in the menstrual cycle » (citée en source). Statut `brouillon`, sans validatrice : comme tout contenu médical, il ne sortira pas en production avant validation (SPEC §2.6). Note pour la validatrice : la date de révision annoncée par la page source est dépassée. 28 contenus au total.
- **Ma santé** (Moi → « Ma santé ») : électrophorèse de l'hémoglobine (AA, AS, SS, AC, SC, CC), groupe sanguin (8 groupes), statut VIH (négatif, positif, « je préfère ne pas dire ») avec la date du dernier dépistage, et constantes (tension, température, saturation) avec historique. Chaque choix a « Je ne sais pas » ou « Je préfère ne pas dire » par défaut.
- **Aucune interprétation** : l'application enregistre et affiche, elle ne dit jamais si une valeur est normale, haute ou basse, et ne tire aucune conclusion de l'électrophorèse ou du statut VIH. Un bandeau le rappelle. Les bornes de saisie (tension 50–260 / 30–160 mmHg, température 30–45 °C à une décimale, saturation 50–100 %) ne servent qu'à repérer une faute de frappe : ce ne sont pas des seuils médicaux. La tension se saisit en paire (systolique supérieure à la diastolique) ; une mesure peut ne contenir que la température ou la saturation.
- **Données** : profil dans les réglages (`reglages.sante`), mesures dans une table `constantes` (migration v4), toutes deux dans la base chiffrée. Comprises dans l'export JSON et dans l'effacement total, jamais dans une notification ni ailleurs que sur l'écran Ma santé. Une mesure se supprime après confirmation ; l'historique s'affiche par 10.
- **Lingala** : nouveaux textes en brouillon, ajoutés à `docs/relecture-lingala.csv`.

### D78. Plus de bandeau « Non validé » à l'écran
- **Demande** de l'utilisatrice du projet : retirer le bandeau « Non validé ». Il est retiré partout où il apparaissait (articles et Comprendre, oubli de pilule, situation d'urgence, annuaire), avec son ton dans `Bandeau` et ses textes. Cela s'écarte de SPEC §8 (« En développement, un contenu brouillon porte un bandeau visible ») ; la SPEC n'est pas modifiée, cette décision la précise.
- **Ce qui ne change pas** : la règle SPEC §2.6. Le build de production échoue toujours tant qu'un contenu est en `brouillon` (`scripts/verifier-contenus.ts --production`), et « À propos » donne toujours le nombre de contenus validés (« 0 validés sur 28 »). Les statuts, sources et validatrices restent dans `content/medical/`.
- **Conséquence** : dans un build de développement montré à des testeuses, rien n'indique plus à l'écran qu'un texte médical n'est pas encore relu. À dire aux personnes qui testent.

### D79. Biométrie au retour dans l'application
- **Demande** : au retour dans l'application après l'avoir quittée, se connecter avec Face ID ou Touch ID. La biométrie existait déjà en option (création du compte, écran Sécurité) ; le verrouillage au retour aussi (« Dès que je quitte l'application » par défaut).
- **Retour** : l'écran de connexion demande la biométrie dès qu'il s'affiche, et de nouveau à chaque retour dans l'application s'il est encore affiché (par exemple après « Annuler », puis un passage par une autre application). Seul un vrai passage en arrière-plan relance la demande : l'état « inactive » que provoque la fenêtre Face ID sur iPhone ne relance rien, sinon « Annuler » ferait réapparaître la fenêtre sans fin. Une seule demande à la fois.
- **Nom selon l'appareil** : « Face ID » ou « Touch ID » sur iPhone ; « l'empreinte digitale » ou « la reconnaissance du visage » sur Android ; « l'empreinte ou le visage » si l'appareil a les deux ou si le type est inconnu. Il apparaît dans la question à la création du compte, l'interrupteur de Sécurité et le nom de la touche du clavier lu par le lecteur d'écran. L'icône suit : visage pour Face ID et la reconnaissance du visage, empreinte sinon.
- **Inchangé** : la biométrie reste facultative et demande l'accord au moment de l'activer ; le code à 6 chiffres reste toujours utilisable ; pas de repli sur le code du téléphone. Si l'appareil n'a plus de biométrie enregistrée, la touche disparaît et seul le code est demandé. L'aperçu web n'a pas de biométrie.
- **Lingala** : nouveaux textes en brouillon, ajoutés à `docs/relecture-lingala.csv`.

### D80. Logo fourni (`assets/logo.png`)
- **Demande** : utiliser `assets/logo.png` comme logo de l'application. Le fichier est un logo texte « bomwasi » dont le « o » est un anneau rose ; il est gardé tel quel.
- **Dans l'application** : composant `Logo` (`src/ui/Logo.tsx`), lu « Bomwasi » par le lecteur d'écran. Il remplace l'emblème décoratif de la première diapositive de la présentation, où il sert aussi de titre (le titre texte « Bomwasi » est retiré pour ne pas répéter le nom), et le cadenas de l'écran de connexion. Version recadrée `assets/logo-clair.png` et, pour le thème sombre, `assets/logo-sombre.png` : lettres prune remplacées par l'encre claire du thème sombre (le prune serait illisible sur fond sombre), anneau inchangé. L'ancien `Embleme` est supprimé.
- **Icônes** : un logo texte est illisible en icône carrée. Les icônes reprennent donc l'anneau seul, découpé dans le logo : `icon.png` (iOS) sur fond blanc ; icône adaptative Android (anneau dans la zone sûre, fond blanc, version monochrome d'une seule teinte) ; `favicon.png` pour le web.
- **Écran de lancement** : le logo entier sur fond `fond` (blanc en clair, #14141E en sombre, avec la version claire du logo), largeur 240.
- Les icônes et l'écran de lancement ne changent qu'après un nouveau `npx expo prebuild` puis une nouvelle installation.

### D81. Logo dans le titre « Ton compte Bomwasi »
- **Demande** : sur l'écran du compte, remplacer le mot « Bomwasi » du titre par le logo. Le titre affiche « Ton compte » suivi du logo, à la hauteur des lettres du titre.
- `Ecran` accepte `titreVisuel`, affiché à la place du texte du titre ; `titre` reste le nom lu par le lecteur d'écran (« Ton compte Bomwasi »), et le logo y est masqué pour ne pas être lu deux fois.
- L'ordre des mots dépend de la langue : une seule clé avec un emplacement pour le logo (`demarrage.compte.titreLogo` : « Ton compte {{logo}} », « Your {{logo}} account », « Compte na yo ya {{logo}} »).
- Le logo grandit avec la taille de police choisie (`hauteurTexte` de `Logo`), comme le texte qu'il remplace.
- Sur demande, le petit texte « Bomwasi » au-dessus de ce titre est retiré : il répétait le nom juste avant le logo. Un titre avec `titreVisuel` garde le grand en-tête aligné à gauche, même sans surtitre.

### D82. Logo sur l'écran « J'ai déjà un compte »
- **Demande** : le logo aussi sur l'écran de connexion. L'écran qui se connecte vraiment (code, biométrie) l'a depuis D80 ; il est ajouté à l'écran « J'ai déjà un compte » (`/connexion`), en haut à gauche, au-dessus de « Se connecter » et du titre. L'illustration téléphone et cadenas reste : elle dit que le compte vit sur ce téléphone.
- `Ecran` accepte `avantTitre`, posé au-dessus du surtitre et du grand titre.
- Sur demande, le logo est aussi en haut à gauche de l'accueil (« Aujourd'hui »), au-dessus de la salutation, largeur 120. La salutation, la date et la cloche des rappels ne bougent pas. Le réglage « Masquer aussi le nom Bomwasi » ne concerne que le texte des notifications : il ne retire pas le logo de l'intérieur de l'application, déjà protégé par le code.

### D83. Message du jour sur la grossesse dans « Aujourd'hui »
- **Demande** : un petit message selon le jour, par exemple « zéro risque de grossesse aujourd'hui » ou « risque élevé de tomber enceinte ». « Zéro risque » est refusé : SPEC §2.4 interdit « jour sans risque » ou équivalent, et c'est faux (une grossesse reste possible, même juste après les règles). Choix validé par l'utilisatrice du projet : un message chaque jour, sans jamais dire qu'un jour est sûr.
- **Messages** (carte sous l'anneau, `probabiliteGrossesseDuJour` dans `src/domain/cycle.ts`) :
  - dans la période fertile estimée : « Risque de grossesse plus élevé », puis « Période fertile estimée : une grossesse est plus probable ces jours-ci. » (raccourci sur demande, version 2 du texte) ;
  - les autres jours : « Risque de grossesse moins élevé, jamais nul », puis « Une grossesse reste possible : compter les jours ne suffit pas pour l'éviter. » (raccourci sur demande, version 2 du texte).
- **Aucun message** sans période fertile calculée : aucune règle notée, ou méthode hormonale déclarée (SPEC §192). Un « risque moins élevé » sans estimation derrière serait trompeur.
- **Contenus médicaux** : les quatre textes sont dans `content/medical/aujourdhui.json`, en `brouillon`, source NHS « Fertility in the menstrual cycle » (même page que l'article du cycle, révision dépassée signalée à la validatrice). Ils bloquent le build de production jusqu'à validation, comme les autres. 32 contenus au total.
- La distinction ne repose pas sur la couleur : titre différent, icône d'alerte (pêche) ou d'information (lilas).

### D84. Anneau du logo pour l'onglet Aujourd'hui
- **Demande** : remplacer l'icône de l'onglet Aujourd'hui par le logo. Le logo entier (texte « bomwasi ») est illisible à la taille d'une icône ; l'onglet reprend donc son anneau, comme l'icône de l'application (D80). Images `assets/logo-anneau.png` (et `@2x`, `@3x`), découpées dans `assets/logo.png`, affichées en 24 dp par `AnneauLogo`.
- C'est une image de marque, pas une icône : elle garde ses couleurs, actif ou non, au lieu de passer de `encre` à `encre-douce` comme les icônes des autres onglets (seule exception à la règle « icônes depuis `icons.ts` »). L'onglet actif reste signalé par la pastille, le libellé en `encre` et le point, jamais la couleur seule. L'image est décorative : l'onglet garde son nom « Aujourd'hui » pour le lecteur d'écran.

### D85. Fourchette des prochaines règles visant 90 %
- **Demande** : une application précise et sûre à 90 %. L'ancienne fourchette de SPEC §188 (± l'écart absolu médian, au moins 2 jours ; ± 4 jours en confiance faible) ne contenait la vraie date qu'environ une fois sur deux pour des cycles qui varient régulièrement. Elle est remplacée ; la SPEC n'est pas modifiée, cette décision la précise.
- **Nouveau calcul** (`margeFourchette` dans `src/domain/cycle.ts`) :
  - centre inchangé : médiane des 6 derniers cycles complets (dès 2 cycles), sinon durée déclarée ou 28 jours ;
  - dès 3 cycles complets : intervalle de prédiction à 90 % de Student, t × s × √(1 + 1/n), arrondi au jour supérieur ; s est l'écart-type des cycles, au moins 1 jour (des durées identiques au jour près ne prouvent pas qu'un cycle ne varie jamais) ; t = 2,92, 2,353, 2,132, 2,015 pour 3, 4, 5, 6 cycles ;
  - moins de 3 cycles : ± 7 jours, soit 21 à 35 jours autour de 28, l'étendue des cycles réguliers jugée normale par la source de l'article du cycle (NHS) ;
  - l'écart-type, et non l'écart médian, parce qu'une simulation (cycles de loi normale, écart-type de 1 à 5 jours, 3 à 6 cycles) montre qu'avec l'écart médian la fourchette tombe sous 90 % dès que les cycles sont irréguliers, alors qu'avec l'écart-type elle reste au-dessus dans tous les cas testés. Un test refait cette simulation (générateur déterministe).
- **Confiance** : elle dit si la fourchette est étroite, plus si elle est juste (elle vise toujours 90 %). Faible sous 3 cycles complets ; bonne dès 4 cycles avec ± 4 jours au plus ; moyenne sinon.
- **Ce que cela change** : plus de données et des cycles réguliers donnent une fourchette d'environ ± 3 à 5 jours ; des cycles irréguliers donnent une fourchette nettement plus large, mais honnête. La période fertile estimée, élargie de la même marge, s'allonge aussi : avec peu de données, le message « Risque de grossesse plus élevé » (D83) s'affiche la plupart des jours, ce qui va dans le sens de la prudence.
- **Retard** : il se compte toujours après la fin de la fourchette, et le test est proposé 7 jours plus tard (SPEC §213). Une fourchette plus large retarde donc ces deux moments de quelques jours.
- **Limite** : les 90 % reposent sur un modèle (cycles de loi normale, sans changement de tendance). Ils ne sont pas mesurés sur de vraies données ; un cycle très différent (maladie, allaitement, arrêt d'une contraception) peut sortir de la fourchette. Les cycles atypiques peuvent être exclus du calcul, comme avant.

### D86. Règles en cours toujours visibles sur l'anneau
- **Constat** : avec la fourchette élargie de D85 (± 7 jours sans assez de cycles), la période fertile estimée peut commencer dès le 3e jour du cycle. Son arc, dessiné après celui des règles, cachait alors les jours de règles en cours.
- **Correction** (`segmentsAnneau`) : l'arc des règles couvre la durée prévue, prolongée jusqu'au dernier jour noté si les règles durent plus longtemps (`finDernieresRegles` dans la prédiction) ; l'arc de la période fertile commence le lendemain de la fin des règles, jamais par-dessus.
- La prédiction elle-même ne change pas : le calendrier, la bande de la semaine et le message du jour donnent déjà la priorité aux règles notées ou estimées sur la période fertile.

### D87. Pastille « Estimation » au centre de l'anneau
- **Demande** : remplacer « Estimation peu sûre » par « Estimation » dans la pastille au centre de l'anneau (« Estimate » en anglais, « Ekeke » en lingala, brouillon). « Estimation moyenne » et « Estimation fiable » ne changent pas.
- Le niveau de confiance reste donné (SPEC §2.5) : le lecteur d'écran lit toujours « Estimation peu sûre : il faut encore quelques cycles notés. » sur l'anneau, et la carte des prochaines règles du calendrier l'écrit en toutes lettres. À l'écran d'accueil, une estimation sans qualificatif est la moins sûre des trois.

### D88. Règles estimées sur l'anneau, même pendant les règles
- **Demande** : afficher les règles estimées sur l'anneau. L'arc rose pâle des règles suivantes (fourchette, en fin de tour) était masqué pendant les règles en cours ; il est désormais toujours affiché, sauf après la fin de la fourchette (retard), où il n'a plus de sens.
- **Sans chevauchement** : les règles notées passent avant les règles estimées, qui passent avant la période fertile estimée (même ordre que le calendrier et la bande de la semaine). L'arc des règles estimées commence après celui des règles ; l'arc de la période fertile s'arrête la veille des règles estimées.
- **Lecteur d'écran** : pendant les règles, l'anneau ajoute « Règles suivantes attendues entre le … et le … » (`fleuve.suivantes`), pour que l'arc ne repose pas sur la couleur seule. Lingala en brouillon.

### D89. Parties de l'anneau à bouts droits
- **Demande** : revoir le design de l'anneau ; les parties ne doivent pas avoir de bords arrondis. Les arcs (règles, période fertile, règles estimées, balayage sans données) passent en bouts droits (`strokeLinecap="butt"`), et les gros points ronds qui marquaient le début des règles et de la période fertile sont retirés.
- Deux parties voisines sont séparées par un espace de 4 dp le long du cercle (`ECART_PARTIES`), pour rester distinctes sans bouts arrondis. La pastille du jour (avec son numéro) et le point de départ de l'anneau vide restent ronds : ce sont des repères, pas des parties.

### D90. Signature Android de publication (clé d'importation Play)
- **Demande** : créer l'application dans la Play Console (fait : « Bomwasi », package `cd.bomwasi.app`, français, gratuite) et préparer l'AAB. Google Play exige un AAB signé avec une clé d'importation ; Google garde la clé de signature de l'application (signature d'application par Google Play).
- `android/` est généré par `npx expo prebuild` et n'est jamais modifié à la main : la signature passe par le plugin `plugins/signature-android.js`, qui ajoute une configuration `release` lue dans les propriétés Gradle `BOMWASI_UPLOAD_STORE_FILE`, `BOMWASI_UPLOAD_STORE_PASSWORD`, `BOMWASI_UPLOAD_KEY_ALIAS`, `BOMWASI_UPLOAD_KEY_PASSWORD` (`~/.gradle/gradle.properties`, hors du dépôt). Sans ces propriétés, la variante release reste signée avec la clé de débogage (APK de test local) ; un tel AAB est refusé par Play.
- Aucun secret dans le dépôt (`*.jks` et `android/` déjà ignorés). Le keystore et ses mots de passe sont créés et gardés par la propriétaire du compte ; sa perte se règle par une demande de réinitialisation de la clé d'importation dans la Play Console.
- Tant que des contenus médicaux sont en brouillon, l'AAB sert uniquement au test interne ; le build de production (`BOMWASI_PRODUCTION=1`) reste bloqué par `verifier-contenus` (SPEC §2.6).
