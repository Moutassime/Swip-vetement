# Bugfixes

Tous les retours (bugs, comportements bizarres) sont centralisés ici.
Un retour = une entrée, la plus récente en haut. Copie le modèle, remplis-le, et mets le statut à jour quand le correctif est fait.

Statuts : `À faire` · `En cours` · `Corrigé` · `À vérifier` (corrigé mais pas encore testé sur téléphone).

## Modèle

```
### N. Titre court
- **Statut** :
- **Signalé le** :
- **Écran** :
- **Retour** : ce qu'on observe, et ce qu'on attendait.
- **Cause** :
- **Correctif** :
```

## Retours

### 2. Pouvoir choisir un genre pour les vêtements (homme, femme, les deux)
- **Statut** : À faire
- **Signalé le** : 2026-11-28
- **Écran** : Préférences (`mobile/src/features/onboarding/Onboarding.tsx`), ouvertes au premier lancement puis par l'icône de réglages en haut de « Découvrir »
- **Retour** : on veut pouvoir choisir de voir les vêtements homme, femme, ou les deux.
- **Existant** : l'écran de préférences propose déjà « Pour qui ? » avec Femme / Homme / Tout, et le serveur filtre le fil et le styliste sur ce choix (les articles unisexes passent toujours). Le retour montre que ce réglage n'est pas trouvé ou pas compris.
- **À faire** :
  - renommer « Tout » en « Les deux » ;
  - rendre le réglage plus visible (l'icône de réglages seule ne suffit pas) et afficher le genre choisi sur « Découvrir » ;
  - vérifier sur téléphone que le fil change bien après un changement de genre.
- **À trancher** : la galerie et le partage doivent-ils aussi suivre le genre choisi, ou seulement le fil ?

### 1. La galerie reste ouverte après le partage ou son annulation
- **Statut** : À vérifier
- **Signalé le** : 2026-11-28
- **Écran** : Galerie (`mobile/src/features/likes/LikesGrid.tsx`)
- **Retour** : on touche « Partager », on ferme la feuille de partage sans rien envoyer, et l'app ouvre quand même l'écran « Votes de tes amis ». Attendu : rester sur la galerie.
- **Cause** : l'app naviguait automatiquement après la feuille native. Sur Android, `Share.share()` ne permet pas de distinguer de façon fiable un partage d'une fermeture sans envoi.
- **Correctif** : la galerie reste ouverte. Un bouton « Votes » permet d'ouvrir la page des votes à la demande. Sur iOS, une annulation ne fait rien ; sur Android, la plateforme peut renvoyer `sharedAction` même après fermeture, donc le bouton peut apparaître, mais l'app ne change plus d'écran.
- **Limite connue** : le lien est créé côté serveur avant l'ouverture de la feuille. Une annulation peut donc laisser un partage inutilisé en base. Correctif à vérifier sur téléphone.
