# Prompt vidéo ShoppingSpree

Colle le bloc « Prompt » dans le générateur vidéo (Sora, Veo, Runway…).
Les détails d'interface viennent de l'app (`mobile/src/constants/theme.ts` et `strings.ts`) : si l'app change, mets ce fichier à jour.

## Réglages

| Paramètre | Valeur |
|---|---|
| Format | 9:16 vertical (l'app est en portrait) |
| Durée | 30 secondes |
| Ton | pub d'app mobile moderne, rythme rapide |
| Musique | pop électro |
| Couleurs | fond blanc cassé `#FAFAF8`, texte noir `#111111`, accent rose `#FF3D6E`, vert like `#12B76A`, rouge nope `#F04438`, bleu coup de cœur `#2E90FA` |

## Prompt

```
Vidéo promo 9:16 vertical, 30 secondes, style pub d'app mobile moderne, rythme rapide, musique pop électro.

1. Problème (0-6 s) : une jeune personne dans son canapé fait défiler sans fin un site de vêtements
   sur son téléphone, l'air lassé, des dizaines d'onglets ouverts.
   Texte : « Trop de choix. Une marque à la fois. »
2. Solution (6-16 s) : gros plan sur un smartphone tenu à la verticale avec l'app « ShoppingSpree ».
   Interface claire : fond blanc cassé, nom « ShoppingSpree » en lettres noires grasses en haut à gauche,
   une grande carte aux coins très arrondis remplie par la photo plein cadre d'un vêtement porté,
   avec en bas de la photo, en blanc sur un dégradé sombre, la marque, le nom de l'article et le prix en euros.
   Sous la carte, une rangée de boutons ronds : une croix rouge, une étoile bleue, un cœur blanc sur fond rose vif (#FF3D6E).
   Un pouce fait glisser la carte à droite : elle s'incline et un tampon vert « LIKE » apparaît.
   Carte suivante glissée à gauche : tampon rouge « NOPE ». Les cartes s'enchaînent vite :
   baskets, t-shirt, sac, montre, lunettes.
   Texte : « Swipe ce que tu aimes. »
3. Bénéfice clé (16-22 s) : sous le nom de l'app, une ligne « Tes goûts » suivie de trois petites pastilles
   roses « Shoes », « Black », « Casual » qui se mettent à jour à chaque swipe,
   et les cartes suivantes y correspondent : baskets noires, sac noir, veste casual.
   Texte : « L'app apprend ton style. »
4. Action (22-27 s) : onglet « Galerie », titre « Ma galerie » à côté d'un cœur rose, grille de photos sur deux colonnes.
   Le doigt touche un article : sa fiche s'ouvre avec une grande photo, le prix,
   et un large bouton noir arrondi « Acheter » que le doigt touche.
   Texte : « Toutes les marques. Un seul swipe. »
5. Fin (27-30 s) : nom « ShoppingSpree » en lettres noires grasses (#111111), centré sur fond blanc cassé (#FAFAF8),
   souligné d'un trait rose vif (#FF3D6E).

Lumière naturelle, couleurs vives, mouvements de caméra fluides.
Produits génériques, aucun logo de vraie marque.
```

## Conseils

- Une scène = une idée. Les générateurs suivent mal plus de 5 scènes.
- Si le générateur limite la durée d'un clip, génère chaque scène à part (en répétant la première et la dernière ligne du prompt) et assemble au montage.
- Les textes à l'écran sortent souvent déformés : prévois de les ajouter au montage. Pour les scènes 2 à 4, un enregistrement d'écran de la vraie app incrusté au montage sera plus fidèle que l'interface générée.
- Garde la ligne « aucun logo de vraie marque », sinon la génération risque d'être refusée. Le catalogue de démo contient de vraies marques : choisis les cartes filmées en conséquence.
- Les prix du catalogue de démo sont fictifs : évite de les montrer en gros plan lisible.
