# Copie de test Hermes WebUI

La copie utilise le dépôt [Hermes WebUI](https://github.com/nesquena/hermes-webui) (MIT), révision `99d5832`. Le dépôt et sa licence sont conservés dans le répertoire `upstream` sur le VPS. La distinction entre le rôle d’une carte et son moteur s’inspire de [Visionary](https://github.com/ZombieDuckling/visionary). Aucun composant Visionary n’est installé.

Le service WebUI monte le code en lecture seule et conserve son état à part sur le VPS. Son modèle par défaut est DeepSeek Flash via le relais interne. Sur Mac, ouvrir `Hermes-WebUI-Test.command` pour accéder à cette interface. `Rajol-Fichiers-Test.command` ouvre les fichiers du projet. `Rajol.command` ouvre l’ancienne interface, conservée pour ses fonctions de validation et de navigateur supervisé. Le pilote Hermes fournit aussi l’image utilisée par la WebUI.

Le connecteur Google Workspace a été activé sur le VPS. La connexion au compte et une première écriture dans Google Docs restent à faire. Les clés, connexions, conversations et fichiers du projet restent hors du dépôt.

Les correctifs Rajol versionnés dans ce dossier incluent une vue Kanban par agent, un chat rattaché à la tâche et le retour des résultats terminés vers le chat WebUI. `install-agent-models.py` ajoute la sélection de modèle pour le Manager, le Chercheur, le Bosseur et le Superviseur. Les profils autres que le Manager doivent exister dans Hermes et disposer d’un fournisseur configuré; les fournisseurs absents du profil ne sont pas proposés. Le script crée une sauvegarde des deux fichiers WebUI modifiés avant l’installation.

Le navigateur du Bosseur utilise son profil Chromium persistant sur le VPS. Takeover reste une session séparée : un écran noir, un service arrêté, un affichage X11 absent ou une demande d’approbation non gérée bloque une action navigateur. Le Chercheur doit privilégier la recherche Web du modèle connecté; le Computer Use est réservé aux demandes explicites de navigation manuelle. Une tâche Kanban doit être attribuée au rôle qui l’exécute pour que l’état d’activité soit juste.

`smoke-test.py` est à exécuter depuis le répertoire de test sur le VPS. Il crée une nouvelle session, joint un document fictif, crée une carte du Chercheur et la clôture après un appel réel au connecteur DeepSeek. Chaque exécution peut consommer du crédit DeepSeek et ajoute une carte de test. L’envoi utilise une question fixe du catalogue. Le script ne transmet ni le document ni le texte de la session.
