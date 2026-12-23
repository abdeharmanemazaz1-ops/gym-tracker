# Pilote Hermes HEC

Le pilote a sa propre base, ses propres pièces jointes et son propre Kanban sur le VPS. Depuis le Mac, le lanceur Hermes-pilote.command ouvre le tunnel et affiche les identifiants du pilote dans Terminal. Le lien dans Rajol ouvre ce même chat. Dans le chat natif, le bouton d’ajout ouvre Files, Images et Paste image. Dans la liste Bots ou Agents, le menu du profil HEC pilote contient Open Screen.

Les profils natifs du pilote sont HEC pilote, Chercheur, Bosseur et Superviseur. Les tests utilisent uniquement des pièces fictives. Le modèle visuel tourne dans un service Ollama séparé. La navigation externe utilise les parcours actuels de Rajol. Chromium natif exige encore un bac à sable compatible avec le conteneur. Les actions Google Docs et Codex restent disponibles par les parcours validés de Rajol. Le pilote dispose de quatre CPU au maximum. Hermes charge les outils secondaires à la demande et applique un budget de 120 secondes par tour. Ollama conserve un seul modèle en mémoire, pendant deux minutes après le dernier appel. Les titres sont dérivés du message, sans appel de modèle supplémentaire.

## Reproduire sur le VPS

Construire Dockerfile avec l’image rajol-hermes de Rajol. Pour le pilote, copier le build web dans `dist-rajol`, puis exécuter `python3 enable-kanban.py dist-rajol` avant Compose. Ce script cible le build Hermes installé et rend le Kanban visible par défaut. Récupérer le répertoire dist-webapp compilé sous /opt/hermes/apps/desktop/dist-webapp. Construire Dockerfile.screen sous le nom rajol-hermes-screen-base, puis Dockerfile.runtime avec HERMES_RUNTIME=rajol-hermes-screen-base sous le nom rajol-hermes-pilot-screen.

Préparer state avec le propriétaire 1000 et le mode 0700, puis y copier config.yaml avant le premier démarrage. Le volume rajol_native_fast_models contient qwen3-vl:2b-instruct avec num_predict réglé à 512. Le tag qwen3-vl:2b pointe sur la même variante pour les conversations existantes. Le nom historique qwen3:4b pointe également vers cette variante dans le catalogue isolé du pilote, pour les sélections mémorisées par le navigateur. Le modèle Thinking reste disponible pour un retour arrière dans rajol_native_models. Définir l’accès avec la commande native webapp password --username pilote --password-stdin et protéger les identifiants. Compose s’exécute avec le projet rajol-native. Le service access publie uniquement 127.0.0.1:8912 sur le VPS.

Le volume d’état du pilote est exclu de Git. Les sauvegardes SQLite habituelles de Rajol ne couvrent que Rajol.

## Missions HEC dans Hermes

Dans le pilote, ouvrir le Kanban natif et sélectionner « HEC pilote ». Le tableau stocke les tâches et leurs événements directement dans Hermes. `hec-manager.md` complète le fichier `SOUL.md` du profil principal. Les profils dédiés `chercheur`, `bosseur` et `superviseur` traitent les cartes qui leur sont attribuées. Le répartiteur prend au plus une carte en charge à la fois.

Pour créer une carte de diagnostic côté VPS, utiliser `hermes kanban --board hec-pilote create "Titre" --assignee bosseur --body "Consigne"` dans le service workspace. Le tableau natif permet aussi de gérer les cartes. L’essai par commande dans le chat web et la création par le modèle restent à valider.
