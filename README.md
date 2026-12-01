# Ma Route (nom provisoire)

Application web de conduite : carte du monde, recherche, itinéraires, guidage vocal,
signalements des conducteurs, prix de l'essence, trajets, favoris et profil avec points.
Elle s'installe sur l'écran d'accueil de l'iPhone comme une vraie app, sans passer par l'App Store.

## Ce que fait chaque fichier

| Fichier | Rôle |
|---|---|
| `index.html` | La page de l'app : la structure de l'écran (barre de recherche, boutons, menu du bas…). |
| `css/style.css` | Le style : couleurs, tailles, positions. |
| `js/app.js` | Tout le fonctionnement : carte, recherche, itinéraires, guidage, signalements, essence, onglets. |
| `manifest.webmanifest` | La « carte d'identité » de l'app : nom, icône, couleurs. Sert à l'installation. |
| `sw.js` | Le service worker : garde l'app en mémoire pour qu'elle démarre vite, même avec peu de réseau. |
| `icons/` | Les icônes de l'app (écran d'accueil, onglet du navigateur). |

## Mettre l'app en ligne (gratuit, 2 minutes)

Une web app doit être en ligne (adresse en `https://`) pour s'installer et utiliser le GPS.

1. Va sur **app.netlify.com/drop** (crée un compte gratuit si on te le demande).
2. Glisse **le dossier `webapp` entier** dans la zone de dépôt.
3. Netlify te donne une adresse du type `https://quelque-chose.netlify.app`.
   Tu peux la renommer dans les réglages du site (« Site configuration » → « Change site name »).

Pour mettre à jour : glisse de nouveau le dossier sur la page de ton site, onglet **Deploys**.
Pense à changer `VERSION` en haut de `sw.js` (v1 → v2…) pour que les téléphones récupèrent la nouvelle version.

## L'installer sur l'iPhone

1. Ouvre l'adresse Netlify dans **Safari** (pas Chrome).
2. Touche le bouton **Partager** (le carré avec la flèche).
3. Choisis **« Sur l'écran d'accueil »**, puis **Ajouter**.
4. L'icône apparaît sur ton écran d'accueil. Ouvre-la et autorise la **localisation**.

## Tester sur ton PC ou ton Mac

Ouvre l'adresse Netlify dans Chrome. Pour essayer le guidage sans rouler :
cherche une destination → **Itinéraire** → **Simuler le trajet**.

## Changer le nom

Remplace « Ma Route » à trois endroits :
- `index.html` : les balises `<title>` et `apple-mobile-web-app-title` ;
- `manifest.webmanifest` : `name` et `short_name` ;
- `js/app.js` : `APP_NAME` tout en haut.

## Coût du trajet

- **Essence** : renseigne ta voiture dans le profil (carburant et consommation aux 100 km). Le coût utilise le prix moyen des stations autour de toi ; sans station chargée, un prix moyen approximatif (marqué « ≈ »).
- **Péages** : l'app sait si le trajet passe par un péage, mais le prix exact n'existe pas en données gratuites. Elle affiche une estimation (environ 0,11 € par km d'autoroute à péage, réglable dans `js/app.js` : `TOLL_EUR_KM`).

## Activer le trafic en direct (gratuit)

1. Crée un compte sur **developer.tomtom.com** (gratuit, sans carte bancaire).
2. Dans ton espace (« Dashboard »), copie ta clé (« API key »).
3. Colle-la dans `js/config.js`, entre les guillemets de `tomtomKey`.
4. Le bouton feu tricolore à droite de la carte affiche alors les routes en vert (fluide), orange (ralenti) ou rouge (bouché).

Conseil : dans le tableau de bord TomTom, limite la clé à ton adresse (newkoww.github.io) pour que personne d'autre ne l'utilise.

## Ajouter un commerce partenaire

Ouvre `js/partenaires.js` : un modèle explique quoi remplir (nom, position, couleur, logo, offre, date de fin d'abonnement).
Le commerce apparaît sur la carte avec son logo. Son offre s'affiche dans l'accueil (« Sponsorisé »). Jamais pendant le guidage : un écran qui affiche autre chose que la navigation est interdit au volant (article R412-6-2 du Code de la route), même à l'arrêt au feu rouge.

## Les services utilisés (tous gratuits)

- **Carte** : OpenStreetMap, servie par OpenFreeMap.
- **Recherche d'adresses** : Nominatim (OpenStreetMap).
- **Itinéraires** : serveur de démonstration OSRM. Parfait pour tester, mais pas fait pour une app publique avec beaucoup d'utilisateurs : il faudra passer à un service à toi ou payant.
- **Prix de l'essence** : données officielles du gouvernement (France uniquement).
- **Dos d'âne** : OpenStreetMap (via Overpass), là où ils ont été renseignés.

## Limites actuelles

- Les signalements, favoris, trajets et points sont gardés **sur ton téléphone uniquement**.
  Pour que les autres conducteurs voient tes signalements, il faudra une base de données en ligne : c'est la prochaine étape.
- Sur iPhone, une web app ne peut pas continuer le guidage vocal quand l'écran est éteint
  ou que tu passes sur une autre app. Pendant le guidage, l'app garde l'écran allumé.

## Nouveautés (v6)

- **Ma voiture** : à l'arrivée d'un vrai guidage, l'endroit est enregistré tout seul. On peut aussi toucher « Garer ma voiture ici » dans la recherche. Le bouton « Ma voiture » montre la distance et trace le chemin à pied.
- **Conduite douce** : pendant un vrai guidage, l'app compte les freinages et accélérations brusques (grâce à la vitesse GPS) et donne une note sur 100 à l'arrivée. Moyenne et meilleur score dans le profil.
- **Partage en direct** : en guidage, le bouton partager envoie un lien. La personne voit ta position, ton heure d'arrivée et la distance restante, mise à jour toutes les 12 secondes. Le partage s'arrête tout seul à l'arrivée. Les positions passent par ntfy.sh (gratuit) sur un canal au nom aléatoire : seul quelqu'un qui a le lien peut suivre.
- **Bornes électriques** : bouton prise sur le côté (bornes OpenStreetMap avec puissance en kW). Dans le profil, l'énergie « Électrique » calcule le coût en kWh.
- **Brive aujourd'hui** : modifie `js/evenements.js` pour ajouter marchés, événements et rues fermées. Ce qui a lieu aujourd'hui s'affiche sur la carte, et la semaine dans la recherche.
