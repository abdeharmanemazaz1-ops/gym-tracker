# Hermes dans Rajol — état de l’intégration et priorités

## Ce qui tourne

Le conteneur Manager utilise Hermes v1.0.8 et Qwen 3 4B via Ollama. Sa fonction actuelle découpe une mission en étapes avec une seule itération et aucun outil activé. Le chat interroge directement Qwen. Le serveur Node.js reconnaît certaines formulations, gère les validations, les notes et les cartes. Le bouton de recherche appelle Codex CLI dans un conteneur distinct.

## Ordre de mise en œuvre proposé

1. **Compréhension du texte.** Garder les règles simples pour les demandes certaines. Pour les autres, demander au modèle local un plan structuré avec objectif, référence au message, étapes, informations manquantes, livrable et permissions. Une date ou un programme ambigu doit déclencher une question précise. Tester aussi les négations, corrections de consigne et fautes courantes.
2. **Orchestration.** Garder Rajol comme interface. Évaluer le [Kanban natif](https://hermesagent.com/docs/user-guide/features/kanban) avec un projet fictif, sans exécuter deux files en parallèle. Le Manager décide des dépendances. Les agents reçoivent uniquement les outils nécessaires à leur étape. [Délégation](https://hermesagent.com/docs/user-guide/features/delegation).
3. **Google Docs.** Le module [Google Workspace](https://hermesagent.com/docs/user-guide/skills/google-workspace) est livré dans le dépôt. Prévoir un service distinct avec OAuth, contrôle du document, de l’onglet et de la position d’écriture, aperçu, accord et vérification après écriture. Tester le doublon après interruption. Le navigateur actuel reste un recours supervisé. Ne pas donner les identifiants au modèle.
4. **Mémoire et méthodes.** Transformer une correction approuvée en [procédure réutilisable](https://hermesagent.com/docs/user-guide/features/skills). Conserver la portée du projet, la provenance, la version et la possibilité de retrait. Relire le code des modules avant activation.
5. **Économie.** Utiliser les [tâches planifiées sans modèle](https://hermesagent.com/docs/guides/cron-script-only) pour les rappels et contrôles simples. Mesurer séparément le temps, les jetons connus et la qualité. Comparer les modèles sur les mêmes scénarios publics avant de modifier le modèle par défaut.

## Frontière des données

Les deux chemins de recherche de Rajol passent par le Manager local qui interroge Qwen. Les messages ne sont pas joints automatiquement au contenu remis à Codex. L’utilisateur relit la question proposée. Le serveur lie l’accord à une tâche, au texte exact et à la session pour cinq minutes, puis le consomme une fois. Le service Codex ajoute une consigne fixe de recherche publique. Aucun appel de recherche si le traitement local échoue.

Ce contrôle ne garantit pas l’anonymat et ne couvre ni les données déjà remises à un tiers, ni les applications extérieures à Rajol, ni les saisies dans le navigateur distant. Avant d’ajouter un fournisseur, interdire les sorties directes du Manager, vérifier les [modèles auxiliaires](https://hermesagent.com/docs/user-guide/configuring-models), les solutions de repli, les journaux et les outils [MCP](https://hermesagent.com/docs/user-guide/features/mcp). Pour les dossiers sensibles, utiliser des modèles de questions avec champs publics prédéfinis ou rester en local.

## Essai à effectuer

Sur des données publiques, comparer le modèle habituel de Codex et GPT-6 Luna si disponible. Mesurer la qualité des sources, les erreurs, les jetons d’entrée hors cache, les jetons générés et la variation du quota réel. La disponibilité dans le catalogue ne démontre ni l’accès effectif, ni une économie garantie. [Modèles Codex](https://developers.openai.com/codex/models/) et [tarification](https://developers.openai.com/codex/pricing/).
