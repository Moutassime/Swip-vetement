# Paiements de test Mollie

Comment brancher la clé de test Mollie sur ton poste et vérifier que le paiement marche.
En mode test, aucun argent ne bouge.

## 1. Mettre la clé en place

Récupère le dernier `develop`, puis depuis le dossier `shoppingspree/` :

```bash
make setup
```

La commande crée `backend/.env` s'il n'existe pas. Ouvre ce fichier et colle la clé après `MOLLIE_API_KEY=` :

```
MOLLIE_API_KEY=test_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

Règles pour la clé :

- Elle commence par `test_`. Une clé `live_…` est refusée par le backend, parce que les prix du catalogue de démo sont fictifs.
- Elle reste dans `backend/.env`, qui est ignoré par git. Ne la mets jamais dans le code, dans `mobile/`, dans un commit ni dans une capture d'écran.
- Elle vit uniquement côté serveur : le téléphone ne la reçoit jamais.

## 2. Vérifier la clé

```bash
make mollie-check
```

| Ce que la commande affiche | Ce que ça veut dire | Quoi faire |
|---|---|---|
| `OK : clé acceptée par Mollie, mode test.` suivi des moyens de paiement actifs | Tout est prêt | Passe à l'étape 3 |
| `KO : MOLLIE_API_KEY manquante dans backend/.env` | La ligne est vide | Colle la clé (étape 1) |
| `KO : la clé Mollie n'est pas une clé de test` | La clé ne commence pas par `test_` | Prends la clé de test, pas la clé réelle |
| `KO : Mollie refuse la clé (401)` | Clé mal recopiée ou révoquée | Recopie-la en entier, sans espace |
| `KO : aucun moyen de paiement actif` | Le compte Mollie n'a aucun moyen de paiement activé | Le titulaire du compte en active un dans le dashboard Mollie |
| `KO : Mollie est injoignable` | Pas de connexion internet | Vérifie le réseau |

## 3. Créer un paiement de test sans l'app

```bash
make mollie-pay
```

La commande refait la vérification, crée un paiement de test de 1,00 € et affiche le lien de sa page.
Ouvre ce lien dans un navigateur : pour la plupart des moyens de paiement, Mollie affiche un écran de test qui laisse choisir l'issue (payé, échoué, annulé, expiré).

## 4. Tester depuis l'app

1. Lance `make` (API et Expo). Si l'API tournait déjà, arrête-la avec `Ctrl+C` et relance : la clé n'est lue qu'au démarrage.
2. Sur le téléphone, ouvre l'app dans Expo Go, sur le même Wi-Fi que le Mac.
3. Deux chemins mènent au paiement :
   - la fiche d'un article, bouton « Acheter » ;
   - le panier, avec le paiement du panier entier.
4. La page Mollie s'ouvre dans le navigateur du téléphone. Choisis l'issue du paiement.
5. Tu reviens dans l'app sur l'écran de confirmation :

| Issue choisie chez Mollie | Écran dans l'app |
|---|---|
| Payé | « Paiement confirmé » |
| Encore ouvert ou en attente | « Paiement en cours de vérification… » (l'app réessaie quelques fois) |
| Échoué, annulé ou expiré | « Paiement annulé ou refusé » |

Pour un paiement du panier confirmé, les articles payés sont retirés du panier.

## Si ça ne marche pas

| Ce que tu vois | Cause probable | Quoi faire |
|---|---|---|
| Alerte au moment de payer, avec « MOLLIE_API_KEY manquante » ou « n'est pas une clé de test » | Clé absente ou mauvaise, ou API pas relancée | Étapes 1 et 2, puis relance `make` |
| Alerte au moment de payer, avec « Mollie a refusé la création du paiement » | Aucun moyen de paiement actif, ou clé révoquée | Lance `make mollie-check` et suis ce qu'il dit |
| La page Mollie s'ouvre, mais le retour dans l'app échoue | Le téléphone ne joint pas le Mac | Même Wi-Fi pour les deux ; sinon partage de connexion du téléphone |
| L'écran reste sur « Paiement en cours de vérification… » | Le paiement est resté ouvert chez Mollie | Rouvre la page de paiement et choisis une issue |

## Comment ça marche, en bref

- L'app demande au backend de créer le paiement (`POST /api/v1/checkout` pour un article, `POST /api/v1/checkout/cart` pour le panier).
- Le backend crée le paiement chez Mollie et renvoie l'adresse de la page de paiement, que l'app ouvre.
- Après le paiement, Mollie renvoie le navigateur vers le backend, qui relit le statut chez Mollie puis rend la main à l'app.
- Il n'y a pas de webhook : Mollie ne peut pas joindre un backend qui tourne sur un réseau local, donc le statut est relu au retour.
