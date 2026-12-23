# Explorateur de fichiers HEC · Démonstration

[FileBrowser Quantum](https://github.com/gtsteffaniak/filebrowser) est déployé à côté de la copie Hermes WebUI. Le dossier `state/workspace/HEC` est le seul dossier de projet monté dans FileBrowser. Dans Hermes WebUI, il apparaît sous `/lab/workspace/HEC`. Les fichiers visibles dans les deux interfaces sont les mêmes fichiers du VPS.

Le conteneur utilise une version d’image épinglée sur le VPS, un compte de test et un port sur la boucle locale. Ouvrir `Rajol-Fichiers-Test.command` sur le Mac. Les secrets, bases et historiques se trouvent en dehors du dossier partagé.

`fixtures.py` crée les dossiers, un PDF, une image et des notes fictifs. Lancer le script depuis le conteneur WebUI avec le dossier `/lab/workspace/HEC` comme argument. Les fixtures existantes sont préservées.

Le classement automatique par le Bosseur, l’approbation des suppressions et la reprise de documents réels ne font pas partie de cette copie de test.
