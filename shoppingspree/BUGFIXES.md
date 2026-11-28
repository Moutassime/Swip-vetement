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

### 1. Le bouton « Partager » ouvre quand même l'écran de partage après une annulation
- **Statut** : À vérifier
- **Signalé le** : 2026-11-28
- **Écran** : Galerie (`mobile/src/features/likes/LikesGrid.tsx`)
- **Retour** : on touche « Partager », on ferme la feuille de partage sans rien envoyer, et l'app ouvre quand même l'écran « Votes de tes amis ». Attendu : rester sur la galerie.
- **Cause** : le résultat de `Share.share()` était ignoré, la navigation vers `/share/{code}` se faisait dans tous les cas.
- **Correctif** : on ne navigue plus si le résultat est `Share.dismissedAction`.
- **Limite connue** : Android ne signale pas l'annulation (il répond toujours `sharedAction`), donc le correctif n'agit que sur iOS. Le lien de partage est aussi créé côté serveur avant l'ouverture de la feuille, donc une annulation laisse un partage inutilisé en base.
