# ShoppingSpree (hackathon demo)

Shopping mode par swipe : FastAPI + SQLite côté serveur, Expo (SDK 58, Expo Go) côté mobile.
Prérequis : Python 3.12+, Node 22.13+, l'app **Expo Go** sur le téléphone, téléphone et Mac sur le **même Wi-Fi**.

## Lancer

```bash
make        # installe, importe 600 produits, écrit l'IP du Mac dans mobile/.env, lance API + Expo
```

Scanner le QR code avec Expo Go. `Ctrl+C` arrête tout. Autres cibles : `make test`, `make backend`, `make mobile`, `make clean`.

**Paiement Mollie** : mettre une clé de test (`test_…`, dashboard Mollie > Developers > API keys) dans
`backend/.env` (`MOLLIE_API_KEY=`), puis relancer `make`. Sans clé, « Acheter » affiche « Paiement indisponible ».

L'adresse IP : `ipconfig getifaddr en0` sur Mac. Si le téléphone n'atteint pas l'API, ouvrir
`http://<IP>:8000/docs` dans le navigateur du téléphone : si ça ne charge pas, c'est le pare-feu macOS
ou un Wi-Fi qui isole les appareils (partage de connexion du téléphone = solution de secours).
Après un changement de `.env` : `npx expo start -c`.

## Ce qui marche

- Utilisateur anonyme : UUID généré au premier lancement, stocké dans `expo-secure-store`, envoyé en `X-User-Id`.
- `GET /api/v1/feed`, `POST /api/v1/swipes`, `GET /api/v1/likes`, `GET /api/v1/products/{id}`,
  `GET /api/v1/out/{id}` (lien « Voir chez le marchand » : enregistre le clic dans `clicks` puis redirige, modèle par affiliation).
- Achat direct via Mollie : `POST /api/v1/checkout` crée la commande (`orders`) et le paiement, l'app ouvre la page Mollie,
  le retour passe par `/api/v1/checkout/return/{id}` puis revient dans l'app (écran de confirmation).
  Pas de webhook (Mollie ne joint pas un backend local) : le statut est relu chez Mollie au retour.
- Recommandation par tags (`backend/app/recommender.py`) : like +1, dislike −0,5, décroissance 0,97 par swipe,
  70 % meilleurs scores / 30 % exploration. Le bandeau « Tes goûts : … » se met à jour à chaque swipe.
- `ProductProvider` (`backend/app/providers.py`) : `KaggleProvider` aujourd'hui, un flux d'affiliation demain.
- Tests : `cd backend && .venv/bin/pytest` (recommandeur + parcours API).

## Données : à savoir

Dataset [Fashion Product Images](https://www.kaggle.com/datasets/paramaggarwal/fashion-product-images-dataset) (Myntra).
Il n'a **ni prix, ni marque, ni lien produit** : la marque est extraite du titre, les **prix sont fictifs**
(générés par catégorie, en EUR) et le lien pointe vers `myntra.com/{id}`. Vérifier la licence avant tout usage commercial.

## Prochaines étapes (hors hackathon)

Comptes (email, Google, Sign in with Apple) et suppression de compte, i18n et multi-devises, annulation du dernier swipe,
filtres de la galerie, vrais flux d'affiliation (Awin, Rakuten…) avec `affiliate_url_template` par marchand,
PostgreSQL + Alembic, development build / EAS Build, soumission aux stores.
