# 🎬🎮 Bot Sorties : version GitHub Actions

GitHub lance le bot automatiquement, par défaut **2 fois par jour** (vers 7 h et 19 h).
Le bot publie les nouveautés dans les deux salons, enregistre ce qu'il a posté dans `data/state.json`, puis s'arrête.
**Ton PC n'a plus besoin d'être allumé.**

## Mise en place

### 1. Arrêter le bot sur le PC
Ferme la fenêtre PowerShell où il tourne. S'il tournait aux deux endroits, il y aurait des doublons.

### 2. Reprendre l'historique
Copie le fichier `data\state.json` de ton ancien dossier (`Downloads\bot-sorties-twitch\bot-sorties\data\`)
dans le dossier `data` de cette version. Le bot ne republiera ainsi rien de ce qui a déjà été posté.

### 3. Créer le dépôt GitHub
1. Crée un compte perso sur <https://github.com/signup>.
2. En haut à droite, clique sur **+**, puis **New repository**.
3. Nom : `bot-sorties`. Coche **Private**. Ne coche rien d'autre, puis clique sur **Create repository**.

### 4. Envoyer les fichiers
1. Sur la page du dépôt vide, clique sur le lien **uploading an existing file**.
2. Ouvre le dossier extrait dans l'Explorateur, sélectionne **tout son contenu** (`Ctrl+A`) et fais-le glisser dans la page GitHub :
   `.github`, `data`, `src`, `.env.example`, `.gitignore`, `package.json`, `package-lock.json`, `README.md`.
   - ⚠️ N'envoie **jamais** de fichier `.env` ni de dossier `node_modules`.
3. En bas, clique sur **Commit changes**.
4. Vérifie que le dossier `.github/workflows/bot.yml` apparaît bien dans le dépôt.

### 5. Ajouter les clés secrètes
Va dans **Settings**, puis **Secrets and variables**, puis **Actions**, et clique sur **New repository secret**. Crée ces 6 secrets un par un : le nom exact, puis la valeur de ton `.env`.

| Nom | Valeur |
|---|---|
| `DISCORD_TOKEN` | jeton du bot Discord |
| `SALON_FILMS_SERIES` | ID du salon films/séries |
| `SALON_JEUX` | ID du salon jeux |
| `TMDB_API_KEY` | clé TMDB |
| `TWITCH_CLIENT_ID` | Client ID Twitch |
| `TWITCH_CLIENT_SECRET` | secret Twitch |

Une fois enregistrés, les secrets ne sont plus lisibles, même par toi. Ils sont uniquement transmis au bot.

### 6. Premier lancement
1. Ouvre l'onglet **Actions**, puis **Bot sorties** dans la colonne de gauche.
2. Clique sur **Run workflow**, puis sur le bouton vert **Run workflow**.
3. Après environ 30 secondes, une coche verte ✅ doit apparaître. Clique dessus, puis sur **publier**, pour voir le détail : nouveautés trouvées, publiées, erreurs éventuelles.

C'est terminé. Le bot passera ensuite automatiquement aux heures prévues.

---

## ⚙️ Changer la fréquence
Ouvre `.github/workflows/bot.yml` dans GitHub, clique sur le crayon ✏️ et modifie la ligne `cron` (heures en **UTC**) :

| Ligne | Résultat (heure de Paris, en hiver) |
|---|---|
| `"17 6,18 * * *"` | vers 7h17 et 19h17 *(défaut)* |
| `"17 7 * * *"` | une fois par jour vers 8h17 |
| `"17 */6 * * *"` | toutes les 6 h |
| `"17 7 * * 3"` | le mercredi vers 8h17 (jour des sorties ciné) |

Clique ensuite sur **Commit changes**. GitHub peut décaler un passage de quelques minutes.

## ⚙️ Autres réglages (facultatif)
Va dans **Settings**, puis **Secrets and variables**, **Actions**, onglet **Variables**, et clique sur **New repository variable** :
`TOP_FILMS`, `TOP_SERIES`, `TOP_JEUX`, `JOURS_A_VENIR`, `INCLURE_NOUVELLES_SAISONS`, `PLATEFORMES_JEUX` (ex. `pc,playstation,nintendo`).
Sans variable, ce sont les valeurs par défaut qui s'appliquent (10 films, 8 séries, 10 jeux, sur 7 jours).

## 🛠️ En cas de problème
- **Croix rouge ❌ dans Actions** : clique dessus pour lire l'erreur.
  - « Variables manquantes » : un secret est absent ou mal nommé.
  - `Missing Access` : le bot n'a pas accès au salon.
  - `HTTP 401` : une clé TMDB ou Twitch est fausse.
- **Remettre à zéro l'historique** : supprime `data/state.json` dans le dépôt. Attention, le passage suivant republiera tout.
- **Tester en local sur le PC** : `npm run test-api` (avec un `.env`) fonctionne toujours.
