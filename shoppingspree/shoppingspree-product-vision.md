# ShoppingSpree --- Vision produit & fonctionnalités

> **Positionnement :** Personal Fashion Discovery Platform\
> **Promesse :** Discover your style. One swipe at a time.\
> **Concept :** découvrir des vêtements de plusieurs marques grâce au
> swipe, organiser sa garde-robe, générer des tenues personnalisées et
> identifier les pièces manquantes.

------------------------------------------------------------------------

## 1. Vision du produit

ShoppingSpree ne doit pas être une simple boutique en ligne ni un
catalogue de vêtements supplémentaire.

L'ambition est de devenir un **assistant personnel de découverte et de
style** qui aide chaque utilisateur à :

1.  Découvrir des vêtements correspondant à ses goûts.
2.  Construire un dressing numérique à partir des vêtements qu'il
    possède.
3.  Générer des tenues adaptées à ses vêtements, à ses envies et aux
    occasions.
4.  Identifier les pièces qui compléteraient utilement sa garde-robe.
5.  Acheter ces pièces auprès de marchands partenaires.

Le produit s'adresse aux hommes et aux femmes et agrège des produits de
plusieurs marques.

## 2. Les trois piliers de l'application

### 2.1 Discover --- Fashion Swipe

Le module de découverte inspiré du swipe :

-   Swipe à droite : l'utilisateur aime le vêtement.
-   Swipe à gauche : il passe au produit suivant.
-   Ajouter un produit aux favoris.
-   Consulter la fiche produit.
-   Accéder au site marchand via un lien affilié, lorsque le programme
    partenaire l'autorise.

L'algorithme apprend progressivement les préférences à partir des
interactions : catégories, couleurs, marques, styles, gammes de prix et
types de vêtements.

### 2.2 My Wardrobe --- Dressing numérique

L'utilisateur crée un inventaire numérique des vêtements qu'il possède
déjà.

Fonctionnalités envisagées :

-   Ajouter une photo d'un vêtement.
-   Importer plusieurs photos.
-   Scanner plusieurs pièces à la fois, si la qualité des images le
    permet.
-   Classer les vêtements par catégorie.
-   Identifier les couleurs et les caractéristiques visuelles.
-   Ajouter ou corriger manuellement les informations.
-   Filtrer le dressing par saison, couleur, catégorie ou style.

L'IA peut proposer une classification, mais l'utilisateur doit pouvoir
la corriger. La marque, la matière et la composition ne doivent pas être
affirmées si elles ne peuvent pas être identifiées de façon fiable sur
l'image.

### 2.3 My Stylist --- Assistant de style

Un assistant qui exploite les préférences de l'utilisateur et son
dressing pour proposer des tenues.

Fonctionnalités envisagées :

-   Générer des tenues à partir des vêtements possédés.
-   Proposer plusieurs styles : casual, streetwear, chic, business,
    minimaliste ou sportswear.
-   Adapter une tenue à une occasion : travail, rendez-vous, soirée,
    voyage ou sport.
-   Expliquer pourquoi les pièces fonctionnent ensemble.
-   Enregistrer et partager une tenue.
-   Proposer des alternatives à partir du dressing existant.

------------------------------------------------------------------------

## 3. Fonctionnalités détaillées

### 3.1 AI Wardrobe Scanner --- Scanner sa garde-robe

**Objectif :** transformer les vêtements physiques de l'utilisateur en
dressing numérique exploitable par l'application.

Parcours envisagé :

1.  L'utilisateur photographie un vêtement ou importe une image.
2.  Le système détecte le vêtement et propose une catégorie.
3.  Il suggère des attributs visuels : couleur dominante, type de pièce
    et style apparent.
4.  L'utilisateur confirme ou corrige les informations.
5.  Le vêtement est ajouté au dressing.

Attributs possibles :

-   Catégorie : haut, bas, veste, manteau, chaussures, accessoire.
-   Sous-catégorie : jean, pantalon, chemise, T-shirt, pull, sneakers,
    etc.
-   Couleurs.
-   Motifs.
-   Style estimé.
-   Saison ou contexte d'utilisation estimé.
-   Photo du vêtement.

**Principe important :** les attributs estimés par l'IA doivent être
présentés comme des suggestions, pas comme des faits certains.

### 3.2 AI Outfit Generator --- Générateur de tenues

**Objectif :** composer des tenues cohérentes avec les vêtements déjà
possédés.

L'utilisateur peut préciser :

-   Le style souhaité.
-   L'occasion.
-   La saison.
-   Le niveau de formalité.
-   Les pièces qu'il souhaite porter ou éviter.

Exemple :

L'utilisateur demande : « Propose-moi une tenue casual pour ce soir. »

ShoppingSpree analyse son dressing et propose une combinaison composée,
par exemple, d'un pantalon noir, d'un T-shirt blanc, d'une veste noire
et de sneakers blanches.

L'utilisateur peut :

-   Enregistrer la tenue.
-   Demander une autre proposition.
-   Remplacer une pièce.
-   Indiquer qu'il aime ou n'aime pas la combinaison.

### 3.3 Missing Pieces Detector --- Détection des pièces manquantes

**Objectif :** identifier les articles qui pourraient compléter
utilement le dressing.

Exemple :

L'utilisateur possède plusieurs jeans, des T-shirts, des sneakers et des
vestes. L'application peut suggérer qu'une chemise blanche ou un
pantalon beige apporterait de nouvelles possibilités de combinaisons.

La recommandation doit être contextualisée :

-   Quelle pièce est proposée ?
-   Pourquoi est-elle utile ?
-   Avec quels vêtements existants peut-elle être portée ?
-   Combien de nouvelles tenues pourrait-elle potentiellement permettre
    de composer ?

Ne pas pousser à l'achat si l'utilisateur possède déjà une pièce
équivalente. La pertinence et l'utilité doivent primer sur la commission
affiliée.

### 3.4 Outfit Compatibility Score --- Score de compatibilité

Afficher un score indicatif pour une tenue selon plusieurs critères :

-   Harmonie des couleurs.
-   Cohérence stylistique.
-   Adaptation à l'occasion.
-   Compatibilité saisonnière.

Exemple d'affichage : **94/100**.

Ce score est une estimation éditoriale de l'application, pas une mesure
objective du style. Les critères devront être définis et testés.

### 3.5 Shop My Outfit --- Acheter les pièces complémentaires

Lorsqu'une tenue contient des vêtements déjà possédés et une pièce
manquante :

1.  L'application identifie la pièce manquante.
2.  Elle recherche des produits correspondants dans les catalogues
    partenaires autorisés.
3.  Elle propose plusieurs options, selon le budget, le style et la
    disponibilité.
4.  L'utilisateur consulte le produit.
5.  Il est redirigé vers le marchand avec un lien affilié lorsque cela
    est autorisé.

Types de recommandations :

-   Option économique.
-   Option premium.
-   Option tendance.
-   Option correspondant aux marques préférées.

### 3.6 Virtual Try-On --- Essayage virtuel

Fonctionnalité envisagée pour une version ultérieure.

L'utilisateur pourrait visualiser certaines tenues sur une photo
personnelle ou un modèle adapté.

Objectifs :

-   Aider à se projeter.
-   Comparer plusieurs styles.
-   Faciliter la décision avant de consulter le marchand.

Cette fonctionnalité implique des défis techniques, de qualité d'image,
de confidentialité et de coûts. Elle n'est pas prioritaire pour le MVP.

### 3.7 Smart Packing Assistant --- Assistant de valise

L'utilisateur indique une destination et une durée de voyage.

L'application propose :

-   Une sélection de vêtements à emporter.
-   Des tenues adaptées aux journées et aux occasions.
-   Des combinaisons réutilisables.
-   Une liste des pièces éventuellement manquantes.

### 3.8 Weather-Based Outfit --- Tenues selon la météo

L'application peut adapter les recommandations aux conditions
météorologiques locales :

-   Température.
-   Pluie.
-   Vent.
-   Saison.

Exemple de notification : « Your outfit for today is ready. »

Cette fonctionnalité nécessite une source météo fiable et l'autorisation
d'utiliser la localisation si elle est nécessaire. Une saisie manuelle
de la ville doit rester possible.

### 3.9 Fashion Budget Optimizer --- Optimisation du budget

L'utilisateur définit un budget de shopping.

L'application cherche les pièces qui apporteraient le plus de
polyvalence à sa garde-robe dans cette limite.

Exemple : « Avec ton budget, voici trois pièces qui peuvent compléter
plusieurs tenues existantes. »

Le système doit éviter de recommander des achats redondants ou inutiles.

### 3.10 Style Evolution --- Évolution du style

L'application analyse les interactions au fil du temps :

-   Catégories préférées.
-   Couleurs appréciées.
-   Styles sélectionnés.
-   Marques aimées.
-   Gammes de prix consultées.
-   Évolution des préférences.

L'utilisateur peut consulter et partager un profil stylistique, appelé
**Fashion DNA**.

Exemple illustratif :

-   40 % Streetwear.
-   30 % Casual.
-   20 % Minimalist.
-   10 % Chic.

Ces pourcentages doivent être calculés à partir des interactions réelles
et expliqués comme une représentation indicative.

------------------------------------------------------------------------

## 4. Architecture fonctionnelle

Le fonctionnement général peut être résumé ainsi :

``` mermaid
flowchart TD
    A[User Profile] --> B[Wardrobe Scanner]
    A --> C[Swipe Engine]
    B --> D[Digital Wardrobe]
    C --> E[Style Preferences]
    D --> F[ShoppingSpree Recommendation Engine]
    E --> F
    F --> G[AI Outfit Generator]
    F --> H[Missing Pieces Detector]
    G --> I[Outfit Suggestions]
    H --> J[Product Recommendations]
    J --> K[Authorized Affiliate Catalogs]
    K --> L[Merchant Website]
```

### Données utiles au moteur de recommandation

**Profil utilisateur** - Préférences de style. - Budget. - Catégories
recherchées. - Marques préférées. - Occasions habituelles.

**Interactions** - Swipes positifs et négatifs. - Favoris. - Produits
consultés. - Tenues enregistrées. - Retours sur les recommandations.

**Dressing** - Vêtements possédés. - Catégories. - Couleurs. -
Caractéristiques visuelles. - Disponibilité ou état, si renseigné.

**Contexte** - Occasion. - Saison. - Météo, si activée. - Budget
disponible.

------------------------------------------------------------------------

## 5. Parcours utilisateur cible

1.  L'utilisateur crée son compte.
2.  Il sélectionne ses préférences de style et son budget.
3.  Il commence à swiper les vêtements.
4.  Il ajoute progressivement ses vêtements à My Wardrobe.
5.  ShoppingSpree affine son profil stylistique.
6.  Il demande une tenue pour une occasion.
7.  L'application compose une tenue à partir de son dressing.
8.  Elle identifie éventuellement une pièce complémentaire.
9.  Elle propose des produits de marchands partenaires.
10. L'utilisateur peut consulter et acheter le produit chez le marchand.

Le scan du dressing doit rester facultatif : l'utilisateur doit pouvoir
profiter du swipe sans devoir photographier tous ses vêtements dès
l'inscription.

------------------------------------------------------------------------

## 6. Modèle économique

Le modèle principal envisagé est l'affiliation.

### Parcours de monétisation

1.  Un marchand ou un réseau partenaire autorise l'accès à son
    catalogue.
2.  ShoppingSpree affiche les produits selon les conditions du
    partenariat.
3.  L'utilisateur découvre un article pertinent.
4.  Il clique sur le lien affilié.
5.  Il est redirigé vers le marchand.
6.  Une commission peut être attribuée si un achat est réalisé et validé
    selon les règles du programme.

### Principes de recommandation commerciale

-   Ne pas recommander un produit uniquement parce qu'il rapporte
    davantage.
-   Privilégier la pertinence avec le dressing et les goûts de
    l'utilisateur.
-   Indiquer clairement les liens commerciaux ou affiliés.
-   Respecter les conditions d'utilisation des flux, images et liens des
    partenaires.
-   Mettre à jour les prix et disponibilités lorsque les données le
    permettent.

------------------------------------------------------------------------

## 7. Priorisation du développement

Avec un budget limité, le produit doit être construit progressivement.

  Fonctionnalité                     Priorité   Version
  ---------------------------------- ---------- ---------
  Swipe vêtements                    P0         MVP
  Profil stylistique                 P0         MVP
  Favoris                            P0         MVP
  Catalogue multi-marques autorisé   P0         MVP
  Liens affiliés                     P0         MVP
  Dressing numérique                 P1         V1
  Wardrobe Scanner                   P1         V1
  AI Outfit Generator                P1         V1
  Missing Pieces Detector            P1         V1
  Outfit Compatibility Score         P2         V2
  Weather-Based Outfit               P2         V2
  Smart Packing Assistant            P2         V2
  Fashion Budget Optimizer           P2         V2
  Style Evolution                    P2         V2
  Virtual Try-On                     P3         V3

### MVP recommandé

La première version doit valider quatre expériences :

1.  Découvrir des vêtements par swipe.
2.  Construire un profil de préférences.
3.  Ajouter des vêtements à un dressing numérique.
4.  Générer des tenues simples et identifier des pièces complémentaires.

Le reste doit être développé uniquement après validation de l'usage et
de la rétention.

------------------------------------------------------------------------

## 8. Principes UX et produit

-   L'expérience doit être simple et visuelle.
-   Le swipe doit être rapide et fluide.
-   Le dressing numérique doit être facile à corriger.
-   L'utilisateur doit garder le contrôle sur les informations
    personnelles et ses photos.
-   L'IA doit expliquer ses recommandations.
-   Les recommandations d'achat doivent être utiles et non intrusives.
-   L'utilisateur doit pouvoir utiliser Discover sans activer toutes les
    fonctionnalités IA.

## 9. Confidentialité et conformité

Les photos de garde-robe et les préférences stylistiques peuvent
constituer des données personnelles.

Prévoir notamment :

-   Une information claire sur les traitements de données.
-   Une base légale adaptée à chaque finalité.
-   Une durée de conservation définie.
-   Des mécanismes de suppression des photos et du dressing.
-   Des mesures de sécurité adaptées.
-   Une gestion des autorisations et accès.
-   Une vérification des conditions applicables aux fournisseurs d'IA et
    aux services tiers.

Ne pas demander l'accès à la galerie ou à la caméra avant que
l'utilisateur utilise la fonctionnalité correspondante.

------------------------------------------------------------------------

## 10. Vision long terme

ShoppingSpree ambitionne de devenir un **Personal Fashion OS** organisé
autour de trois modules :

  Module        Mission
  ------------- -----------------------------------------------
  Discover      Découvrir de nouveaux vêtements
  My Wardrobe   Gérer les vêtements que l'on possède
  My Stylist    Composer des tenues et compléter son dressing

**Vision finale :** une application qui ne se contente pas de montrer
des vêtements, mais qui comprend progressivement le style de
l'utilisateur et l'aide à mieux utiliser, compléter et faire évoluer sa
garde-robe.

### Signature

**ShoppingSpree --- Discover. Swipe. Style.**
