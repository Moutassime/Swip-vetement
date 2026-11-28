# ShoppingSpree (hackathon demo)

Shopping mode par swipe : FastAPI + SQLite côté serveur, Expo (SDK 58, Expo Go) côté mobile.
Prérequis : Python 3.12+, Node 22.13+, l'app **Expo Go** sur le téléphone, téléphone et Mac sur le **même Wi-Fi**.

## Lancer

```bash
# 1. Backend : dépendances + import de 600 produits Kaggle (télécharge seulement les 2 CSV, ~10 s)
cd backend && python3 -m venv .venv && .venv/bin/pip install "fastapi[standard]" sqlalchemy pydantic-settings pytest ruff
.venv/bin/python scripts/import_kaggle.py

# 2. Démarrer l'API, accessible depuis le Wi-Fi
.venv/bin/fastapi dev --host 0.0.0.0

# 3. Mobile (autre terminal) : l'IP du Mac va dans .env
cd mobile && npm install && echo "EXPO_PUBLIC_API_URL=http://$(ipconfig getifaddr en0):8000" > .env

# 4. Scanner le QR code avec Expo Go (iOS : appareil photo)
npx expo start
```

L'adresse IP : `ipconfig getifaddr en0` sur Mac. Si le téléphone n'atteint pas l'API, ouvrir
`http://<IP>:8000/docs` dans le navigateur du téléphone : si ça ne charge pas, c'est le pare-feu macOS
ou un Wi-Fi qui isole les appareils (partage de connexion du téléphone = solution de secours).
Après un changement de `.env` : `npx expo start -c`.

## Ce qui marche

- Utilisateur anonyme : UUID généré au premier lancement, stocké dans `expo-secure-store`, envoyé en `X-User-Id`.
- `GET /api/v1/feed`, `POST /api/v1/swipes`, `GET /api/v1/likes`, `GET /api/v1/products/{id}`,
  `GET /api/v1/out/{id}` (enregistre le clic dans `clicks` puis redirige : base du modèle par affiliation).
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
