# ShoppingSpree (hackathon demo)

Vidéo de démo (35 s, en anglais) : [DEMO_VIDEO.mp4](DEMO_VIDEO.mp4).

Shopping mode par swipe : FastAPI + SQLite côté serveur, Expo (SDK 58, Expo Go) côté mobile.
Prérequis : Python 3.12+, Node 22.13+, l'app **Expo Go** sur le téléphone, téléphone et Mac sur le **même Wi-Fi**.

## Lancer

```bash
make        # installe, importe 600 produits, écrit l'IP du Mac dans mobile/.env, lance API + Expo
```

Scanner le QR code avec Expo Go. `Ctrl+C` arrête tout. Autres cibles : `make test`, `make backend`, `make mobile`, `make clean`.

**Clé optionnelle** dans `backend/.env`, puis relancer `make` :
- `MOLLIE_API_KEY=test_…` (dashboard Mollie > Developers > API keys) : paiement du panier. Sans clé, le catalogue et le panier fonctionnent, mais le paiement est indisponible.

**Paiements de test Mollie** (pas à pas dans [MOLLIE.md](MOLLIE.md)) : `make mollie-check` dit si la clé est acceptée, en mode test, et quels moyens de paiement sont actifs
(il en faut au moins un dans le dashboard, sinon la création du paiement échoue). `make mollie-pay` crée en plus un paiement de test de 1,00 €
et affiche sa page. En mode test, aucun argent ne bouge : pour la plupart des moyens de paiement, la page Mollie laisse choisir l'issue (payé, échoué, annulé, expiré).
Une clé `live_…` est refusée, parce que les prix du catalogue de démo sont fictifs.

Le panier ajoute ses tables automatiquement au démarrage. `make reset-db` efface la base locale avant de réimporter le catalogue : ne l'utilise pas pour une simple mise à jour.

L'adresse IP : `ipconfig getifaddr en0` sur Mac. Si le téléphone n'atteint pas l'API, ouvrir
`http://<IP>:8000/docs` dans le navigateur du téléphone : si ça ne charge pas, c'est le pare-feu macOS
ou un Wi-Fi qui isole les appareils (partage de connexion du téléphone = solution de secours).
Après un changement de `.env` : `npx expo start -c`.

## Ce qui marche

- Utilisateur anonyme : UUID généré au premier lancement, stocké dans `expo-secure-store`, envoyé en `X-User-Id`.
- **Boutique** : catalogue complet avec recherche, catégories, pagination et ajout au panier. L'écran Boutique s'ouvre au lancement.
- **Panier persistant** (`GET /api/v1/cart`) : quantités, retrait d'articles et sous-total, associé à l'utilisateur anonyme.
- **Paiement du panier** (`POST /api/v1/checkout/cart`) : crée un seul paiement Mollie pour le total ; le panier est vidé des articles payés quand le paiement est confirmé.
- `GET /api/v1/feed`, `POST /api/v1/swipes`, `GET /api/v1/likes`, `GET /api/v1/products/{id}`,
  `GET /api/v1/out/{id}` (lien « Voir chez le marchand » : enregistre le clic dans `clicks` puis redirige, modèle par affiliation).
- Achat direct via Mollie : `POST /api/v1/checkout` crée une commande (`orders`), et l'achat depuis le panier utilise `POST /api/v1/checkout/cart`,
  l'app ouvre la page Mollie,
  le retour passe par `/api/v1/checkout/return/{id}` puis revient dans l'app (écran de confirmation).
  Pas de webhook (Mollie ne joint pas un backend local) : le statut est relu chez Mollie au retour.
- Swipe : droite = like, gauche = je passe, **haut = coup de cœur** (poids ×3), tap = fiche produit,
  boutons d'action et **annuler le dernier swipe**. Le temps passé sur une carte est envoyé : un rejet après 3 s compte moins. Les cinq prochaines images sont préchargées.
- **Préférences** au premier lancement (pour qui, catégories, budget), modifiables via l'icône réglages : filtres durs du flux.
- **Styliste** (onglet Styliste) : « une tenue pour un mariage, moins de 150 € » donne des articles du catalogue
  classés selon tes goûts (`POST /api/v1/stylist`, règles par mots-clés : occasion, catégorie, couleur, genre, budget).
- **Compléter le look** sur la fiche produit : pièces assorties (catégorie complémentaire, couleur compatible, même style).
- **Baisse de prix** sur les likes : badge, bandeau et notification locale. Bouton « Simuler une baisse » pour la démo
  (les prix réels viendront du flux marchand).
- **Partage** de la galerie : lien `/s/{code}` ouvert par les amis dans leur navigateur, ils votent j'aime / bof,
  les votes s'affichent en direct dans l'app.
- Recommandation par tags (`backend/app/recommender.py`) : like +1, dislike −0,5, décroissance 0,97 par swipe,
  70 % meilleurs scores / 30 % exploration. Le bandeau « Tes goûts : … » se met à jour à chaque swipe.
- Compatibilité par carte (0–100 %) et explication avec les deux tags positifs les plus contributifs.
- **Profil de style** (`GET /api/v1/profile/style`) : répartition des styles, marques, couleurs et catégories après 10 swipes ; état de progression avant.
- **Galerie filtrable** par catégorie, marque et prix, avec pagination API et retrait d'un favori.
- **Business** (`GET /api/v1/stats/business`) : clics, articles consultés, marques aimées et revenu d'affiliation estimé. L'estimation est explicitement une simulation ; taux de conversion et de commission sont réglables.
- `ProductProvider` (`backend/app/providers.py`) : `HMProvider` (catalogue H&M de Kaggle) aujourd'hui, un flux d'affiliation demain.
- Tests : `make test` (backend sur une copie de la base, puis TypeScript et lint).

## Données : à savoir

Catalogue **H&M** issu de Kaggle (données de la compétition [H&M Personalized Fashion Recommendations](https://www.kaggle.com/competitions/h-and-m-personalized-fashion-recommendations)),
via deux copies publiques : les fiches (`chauvvan/h-and-m-personalized-fashion`) et les photos 533×800
(`kerrit/hm-rescale-images-104orig`). `make reset-db` ne télécharge que les fiches et les photos des 1200 articles
retenus (~25 s). Pas de prix dans les données : les **prix sont fictifs** (par catégorie, en EUR) ; les gammes
H&M, Divided, H&M Man et H&M Move servent de marques ; le lien pointe vers `hm.com`. Usage non commercial uniquement.

## Prochaines étapes (hors hackathon)

Comptes (email, Google, Sign in with Apple) et suppression de compte, i18n et multi-devises,
recherche par photo et essayage virtuel (embeddings / génération d'images), notifications push distantes (development build), vrais flux d'affiliation (Awin, Rakuten…) avec `affiliate_url_template` par marchand,
PostgreSQL + Alembic, development build / EAS Build, soumission aux stores.
