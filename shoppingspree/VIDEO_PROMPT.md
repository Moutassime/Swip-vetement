# Prompt vidéo (modèle à adapter)

Remplace les `[CROCHETS]`, supprime les scènes inutiles, puis colle le bloc dans le générateur vidéo (Sora, Veo, Runway…).

## Réglages

| Paramètre | Valeur |
|---|---|
| Format | [9:16 vertical / 16:9 horizontal] |
| Durée | [30] secondes |
| Ton | [pub d'app moderne, rythme rapide] |
| Musique | [pop électro] |
| Couleurs | [fond blanc cassé, accent rose #FF3D6E] |

## Prompt

```
Vidéo promo [FORMAT], [DURÉE] secondes, style [TON], musique [MUSIQUE].

1. Problème ([0-6] s) : [une personne fait défiler sans fin un site de vêtements, l'air lassé].
   Texte : « [Trop de choix. Une marque à la fois.] »
2. Solution ([6-16] s) : gros plan sur un smartphone avec l'app « [NOM DE L'APP] », [COULEURS].
   [Swipe à droite : tampon vert « LIKE ». Swipe à gauche : tampon rouge « NOPE ».]
   Texte : « [Swipe ce que tu aimes.] »
3. Bénéfice clé ([16-22] s) : [une pastille « Tes goûts : sneakers · noir · casual » se met à jour,
   les cartes suivantes y correspondent]. Texte : « [L'app apprend ton style.] »
4. Action ([22-27] s) : [galerie de coups de cœur, on touche un article puis le bouton « Acheter »].
   Texte : « [Toutes les marques. Un seul swipe.] »
5. Fin ([27-30] s) : logo « [NOM DE L'APP] » sur [COULEURS].

Lumière naturelle, couleurs vives, mouvements de caméra fluides.
Produits génériques, aucun logo de vraie marque.
```

## Conseils

- Une scène = une idée. Les générateurs suivent mal plus de 5 scènes.
- Les textes à l'écran sortent souvent déformés : prévois de les ajouter au montage.
- Garde la ligne « aucun logo de vraie marque », sinon la génération risque d'être refusée.
