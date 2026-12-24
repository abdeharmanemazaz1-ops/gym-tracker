# Vérification de Rajol

## Contrôle de suivi — 24 décembre 2026

### Vérifications accessibles depuis le Mac

- `node --check` passe pour `assistant/deepseek.mjs`, `assistant/hermes-webui-lab/kanban-agents.js` et `assistant/hermes-webui-lab/kanban-chat-results.js`.
- La compilation en mémoire passe pour les scripts Python de `assistant/hermes-webui-lab`.
- Le build Vite de l’application passe. Il signale un bundle JavaScript supérieur à 500 kB; cela concerne l’application sport et ne vérifie pas le service Hermes WebUI.
- La fixture de l’installateur des modèles confirme la prise en charge des rôles Chercheur, Bosseur et Superviseur, ainsi que l’écriture du modèle Manager par le scope `main`.
- L’interface de sélection de modèle dans le code versionné a été généralisée aux quatre rôles. Les profils spécialisés ne sont modifiables que s’ils sont configurés côté Hermes.
- La branche `codex/rajol-supervision` et le dépôt GitHub configuré ont été confirmés dans le navigateur. GitHub s’y affiche déconnecté.

### Contrôles VPS et blocages potentiels

- Les conteneurs WebUI Hermes, relay, DeepSeek, Manager, Codex, navigateur et workspace étaient actifs pendant ce contrôle. L’interface de test répond avec une redirection de connexion, comme attendu. Le gateway tourne; les quatre profils `default`, `bosseur`, `chercheur` et `superviseur` sont listés.
- Xvnc `:20` et Chromium tournaient. Chromium utilise le profil persistant `/lab/profiles/bosseur/bot-desktop/browser-profile` et restaure la dernière session. Cela confirme la persistance du profil, pas la validité à long terme des cookies Google.
- Le pont de retour Kanban → chat est présent dans `server.py` et son thread `hermes-webui-ka` tournait dans le processus WebUI. Aucun log de réveil récent n’était disponible. Les deux bases Kanban inspectées n’avaient aucune tâche en cours; `hec-demo` contenait encore 2 tâches Chercheur bloquées et 2 tâches Bosseur à faire. Le parcours de fin réel nécessite donc un test sur une nouvelle mission.
- Le Finder répondait HTTP 200 sur 8917 mais Docker le marquait unhealthy parce que le healthcheck de l’image testait le port 80 au lieu du port 8080. Le compose a été corrigé, puis le service recréé sous son projet Docker existant; il est maintenant `healthy` et répond toujours HTTP 200.
- La sélection de modèles et le handler de chat sont présents dans les fichiers servis sur le VPS, avec cache-busting `rajol=chatfix3`. Le manager reste sur son profil `default`; les modèles des profils dédiés sont propres à chaque profil.
- **À vérifier dans une mission réelle :** le retour du résultat Chercheur au chat d’origine, les nouvelles tâches en lumière orange, la soumission du chat sans rechargement, la sauvegarde du choix de modèle par profil et une action navigateur nécessitant une approbation. Aucun test payant DeepSeek ni écriture Google Docs n’a été lancé dans cette vérification.

### Publication

La branche `codex/rajol-supervision` a été poussée sur GitHub; le hash final est indiqué dans le compte rendu de livraison.

La section historique ci-dessous reflète le contrôle du 22 décembre et ne doit pas être interprétée comme une mesure de disponibilité actuelle.

Contrôle du 22 décembre 2026 selon l’horloge du VPS. Aucune modification du code déployé. Les essais de missions ont utilisé des bases temporaires.

## Verdict

Le MVP convient à la préparation de brouillons avec supervision. Les pourcentages du Kanban ne prouvent pas qu’une action a été réalisée. Le navigateur est piloté par l’utilisateur. Le Bosseur ne manipule pas librement les fichiers du système.

## Tests réalisés

| Contrôle | Constat |
|---|---|
| Comparaison Mac et VPS | Les empreintes des huit fichiers contrôlés concordent. La page obtenue via le tunnel correspond au fichier HTML. |
| Services | Six conteneurs en cours d’exécution, aucun redémarrage enregistré pour les instances actuelles. Interface publiée sur la boucle locale du VPS. UFW actif, seule règle entrante affichée pour SSH. |
| Stockage | 174 Go disponibles. Base principale et dernière sauvegarde restaurées en mémoire, contrôle SQLite réussi, quatre projets dans chaque copie. Une seule sauvegarde quotidienne présente. Planification à 03 h 17 UTC. |
| Tests locaux | node test.mjs réussi. Certains tests remplacent les réponses du modèle par des données fictives. |
| Mission réelle sur base temporaire | Organisation d’une sortie vélo. Hermes a produit quatre tâches en 58,2 s. Les quatre ont été confiées au Bosseur, 20,9 s cumulées pour 418 jetons de sortie. Aucun contrôle qualitatif de ces quatre brouillons. |
| Discussion | Qwen a trouvé 17 pour 13 + 4 mais a ajouté une consigne ACTION inutile. |
| Codex | Session ChatGPT reconnue par la CLI et Rajol. Refus sans accord testé localement. Pas de nouvelle recherche facturée au quota pendant ce contrôle. |
| Navigateur | Ouverture HTTPS, reprise, lecture de la page publique example.org puis fermeture réussies. Aucun identifiant réel saisi. |

## Corrections recommandées par ordre de priorité

1. **Distinguer ce qui est préparé, validé, ignoré ou exécuté.** Dans server.mjs lignes 151 et 226, un brouillon prêt laisse avancer la file et une étape ignorée devient terminée. index.html ligne 199 moyenne toutes les cartes, y compris le Manager. Exemple reproduit sur une base temporaire, deux brouillons non validés et une planification terminée donnent 83 %. Séparer les statuts, bloquer les dépendances exigeant un accord et exclure les étapes ignorées du calcul.
2. **Protéger l’accès aux sessions.** server.mjs lignes 194–210 et browser.mjs lignes 18–58. L’accès dépend du tunnel et de la session Mac. Aucune authentification individuelle dans Rajol. Une seule fenêtre distante pour tous les projets. Une ouverture ferme la précédente. Le fichier chiffré et la clé sont sur le même VPS. Prévoir un verrou utilisateur, un avertissement avant remplacement et une vérification du domaine actif au moment de la saisie.
3. **Prévoir la perte du VPS.** La copie SQLite reste sur le même serveur. Ajouter une copie chiffrée hors serveur après choix de la destination et vérifier une restauration complète. Aucun fichier du répertoire assistant n’est suivi par Git dans le dépôt local. Versionner le code en excluant les secrets et les données.
4. **Rendre les mesures comparables.** server.mjs enregistre zéro jeton pour Hermes même lorsqu’il utilise Qwen. La durée est connue. Compter séparément les jetons inconnus, les appels directs et les appels indirects. Les mesures Codex de Rajol ne correspondent pas au quota global du compte.
5. **Améliorer la qualité du dialogue.** server.mjs ligne 357 attend ACTION en début de ligne. Séparer la suggestion du texte dans le format de réponse. Dans les missions, l’étape automatique ne reçoit que les trois derniers résultats tronqués et quatre notes ou méthodes. Prévoir des tests de rappel et de classement des rôles avant le benchmark.

## Limites du contrôle

Pas de test de charge, de redémarrage forcé, de compte sensible, de vérification du portail Contabo ou de l’iPhone. Aucun test d’intrusion. Les observations de temps portent sur un seul exemple.
