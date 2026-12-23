# Copie de test Hermes WebUI

La copie utilise le dépôt [Hermes WebUI](https://github.com/nesquena/hermes-webui) (MIT), révision `99d5832`. Le dépôt et sa licence sont conservés dans le répertoire `upstream` sur le VPS. La distinction entre le rôle d’une carte et son moteur s’inspire de [Visionary](https://github.com/ZombieDuckling/visionary). Aucun composant Visionary n’est installé.

Le service WebUI monte le code en lecture seule et conserve son état à part sur le VPS. Son modèle par défaut est DeepSeek Flash via le relais interne. Sur Mac, ouvrir `Hermes-WebUI-Test.command` pour accéder à cette interface. `Rajol-Fichiers-Test.command` ouvre les fichiers du projet. `Rajol.command` ouvre l’ancienne interface, conservée pour ses fonctions de validation et de navigateur supervisé. Le pilote Hermes fournit aussi l’image utilisée par la WebUI.

Le connecteur Google Workspace a été activé sur le VPS. La connexion au compte et une première écriture dans Google Docs restent à faire. Les clés, connexions, conversations et fichiers du projet restent hors du dépôt.

`smoke-test.py` est à exécuter depuis le répertoire de test sur le VPS. Il crée une nouvelle session, joint un document fictif, crée une carte du Chercheur et la clôture après un appel réel au connecteur DeepSeek. Chaque exécution peut consommer du crédit DeepSeek et ajoute une carte de test. L’envoi utilise une question fixe du catalogue. Le script ne transmet ni le document ni le texte de la session.

Le scénario de recherche est actuellement piloté par le script. Les boutons de lancement et de validation, le connecteur Codex et la reprise de projets existants restent à intégrer à l’interface de test.
