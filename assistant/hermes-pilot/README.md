# Pilote Hermes HEC

Le pilote a sa propre base, ses propres pièces jointes et son propre Kanban sur le VPS. Depuis le Mac, le lanceur Hermes-pilote.command ouvre le tunnel et affiche les identifiants du pilote dans Terminal. Le lien dans Rajol ouvre ce même chat. Dans le chat natif, le bouton d’ajout ouvre Files, Images et Paste image. Dans la liste Bots ou Agents, le menu du profil HEC pilote contient Open Screen.

Les profils natifs du pilote sont HEC pilote, Chercheur, Bosseur et Superviseur. Les tests utilisent uniquement des pièces fictives. Le modèle visuel tourne dans un service Ollama séparé. La navigation externe utilise les parcours actuels de Rajol. Chromium natif exige encore un bac à sable compatible avec le conteneur. Les actions Google Docs et Codex restent disponibles par les parcours validés de Rajol.

## Reproduire sur le VPS

Construire Dockerfile avec l’image rajol-hermes de Rajol. Récupérer le répertoire dist-webapp compilé sous /opt/hermes/apps/desktop/dist-webapp. Construire Dockerfile.screen sous le nom rajol-hermes-screen-base, puis Dockerfile.runtime avec HERMES_RUNTIME=rajol-hermes-screen-base sous le nom rajol-hermes-pilot-screen.

Préparer state avec le propriétaire 1000 et le mode 0700, puis y copier config.yaml avant le premier démarrage. Le volume rajol_native_models contient qwen3-vl:2b. Définir l’accès avec la commande native webapp password --username pilote --password-stdin et protéger les identifiants. Compose s’exécute avec le projet rajol-native. Le service access publie uniquement 127.0.0.1:8912 sur le VPS.

Le volume d’état du pilote est exclu de Git. Les sauvegardes SQLite habituelles de Rajol ne couvrent que Rajol.
