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

### 1. La galerie reste ouverte après le partage ou son annulation
- **Statut** : À vérifier
- **Signalé le** : 2026-11-28
- **Écran** : Galerie (`mobile/src/features/likes/LikesGrid.tsx`)
- **Retour** : on touche « Partager », on ferme la feuille de partage sans rien envoyer, et l'app ouvre quand même l'écran « Votes de tes amis ». Attendu : rester sur la galerie.
- **Cause** : l'app naviguait automatiquement après la feuille native. Sur Android, `Share.share()` ne permet pas de distinguer de façon fiable un partage d'une fermeture sans envoi.
- **Correctif** : la galerie reste ouverte. Un bouton « Votes » permet d'ouvrir la page des votes à la demande. Sur iOS, une annulation ne fait rien ; sur Android, la plateforme peut renvoyer `sharedAction` même après fermeture, donc le bouton peut apparaître, mais l'app ne change plus d'écran.
- **Limite connue** : le lien est créé côté serveur avant l'ouverture de la feuille. Une annulation peut donc laisser un partage inutilisé en base. Correctif à vérifier sur téléphone.
