# Accès à Rajol et suivi des missions

Double-clique sur Rajol.command sur le Mac. Garde ouverte la fenêtre Terminal qui porte le tunnel. Si le navigateur est verrouillé, relance Rajol.command. Le bouton Verrouiller coupe l’accès de la session et laisse les travaux du VPS tourner.

Le lien d’ouverture généré par SSH est utilisable une fois pendant 90 secondes. Une session dure au maximum 12 heures et prend fin lors d’un redémarrage du service web ou d’une nouvelle connexion. Le serveur conserve la session en mémoire. L’adresse locale utilise HTTP sur la boucle locale du Mac et le tunnel SSH jusqu’au serveur. Ne publie pas ce service sur Internet. La clé SSH du Mac reste indispensable.

## Dans la discussion

Le Manager découpe la mission. Les étapes sont traitées dans l’ordre au sein d’une mission. Une autre mission peut avancer pendant une attente. Un résultat prêt doit être validé avant la suite. Faire relire produit un avis et conserve le brouillon. Une correction propose une nouvelle version, à valider à son tour. Seul le texte approuvé pour une recherche Codex est envoyé comme demande externe. Une étape ignorée ne compte ni dans les validations ni dans le total et son résultat est exclu du contexte des étapes suivantes.

Le pourcentage indique la part des étapes validées et des tâches manuelles terminées. Les cartes de planification automatique et les avis complémentaires ne comptent pas. Une tâche manuelle partiellement réalisée garde son propre pourcentage. La validation d’un brouillon ne prouve pas qu’une opération a été réalisée sur un site.

## Contrôles techniques

Depuis assistant, lancer `node test.mjs` puis `node access.test.mjs` avec Node 24. Ces tests utilisent des bases en mémoire. Le test d’accès impose une session même sur sa base temporaire.

La version de référence antérieure à ces changements est b6c4e08. Le code est versionné localement. Les identifiants, la base, les sauvegardes et les sessions privées ne sont pas inclus. La sauvegarde SQLite reste sur le VPS et ne remplace pas une copie indépendante. L’ancien Connexion.command ne sert pas au lancement de Rajol.
