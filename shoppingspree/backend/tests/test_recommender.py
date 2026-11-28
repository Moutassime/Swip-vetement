import random

from app.recommender import recommend, score, taste_profile, top_tags

NIKE_BLACK = ["brand:Nike", "color:Black", "type:Shoes"]
PUMA_RED = ["brand:Puma", "color:Red", "type:Tshirts"]


def test_like_and_dislike_shape_profile() -> None:
    profile = taste_profile([("like", NIKE_BLACK, None), ("dislike", PUMA_RED, None)])
    assert profile["brand:Nike"] == 1.0
    assert profile["brand:Puma"] < 0
    assert score(NIKE_BLACK, profile) > score(PUMA_RED, profile)


def test_older_swipes_count_less() -> None:
    profile = taste_profile([("like", ["a"], None), ("like", ["b"], None)])
    assert profile["a"] > profile["b"]


def test_top_tags_only_positive() -> None:
    profile = taste_profile([("like", NIKE_BLACK, None), ("dislike", PUMA_RED, None)])
    assert set(top_tags(profile)) == set(NIKE_BLACK)


def test_recommend_prefers_liked_tags_but_explores() -> None:
    candidates = [(i, NIKE_BLACK) for i in range(10)] + [(i, PUMA_RED) for i in range(10, 20)]
    candidates += [(i, ["brand:Zara"]) for i in range(20, 30)]
    profile = taste_profile([("like", NIKE_BLACK, None), ("dislike", PUMA_RED, None)])
    picked = recommend(candidates, profile, limit=10, rng=random.Random(0))
    assert len(picked) == len(set(picked)) == 10
    assert sum(p < 10 for p in picked) == 7  # exploitation
    assert all(not 10 <= p < 20 for p in picked)  # explores unknown tags, not known ones
    assert sum(p >= 20 for p in picked) == 3


def test_cold_start_returns_limit() -> None:
    picked = recommend([(i, ["x"]) for i in range(50)], {}, limit=20)
    assert len(set(picked)) == 20


def test_superlike_counts_triple_and_hesitation_softens_dislike() -> None:
    profile = taste_profile([("superlike", ["a"], None), ("like", ["b"], None)])
    assert abs(profile["a"] - 3 * profile["b"] / 0.97) < 1e-9
    quick = taste_profile([("dislike", ["x"], 500)])
    slow = taste_profile([("dislike", ["x"], 5000)])
    assert quick["x"] < slow["x"] < 0
