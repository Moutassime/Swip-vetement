"""Tag-based taste model (V1). Pure functions: swap for an embeddings model later."""

import random
from collections import defaultdict
from collections.abc import Iterable, Sequence

LIKE_WEIGHT = 1.0
DISLIKE_WEIGHT = -0.5
DECAY = 0.97  # each newer swipe makes older ones count 3% less
EXPLOIT_RATIO = 0.7

TagScores = dict[str, float]


def taste_profile(swipes_newest_first: Iterable[tuple[str, Sequence[str]]]) -> TagScores:
    """Build tag scores from (action, tags) pairs, newest swipe first."""
    scores: defaultdict[str, float] = defaultdict(float)
    for age, (action, tags) in enumerate(swipes_newest_first):
        weight = (LIKE_WEIGHT if action == "like" else DISLIKE_WEIGHT) * DECAY**age
        for tag in tags:
            scores[tag] += weight
    return dict(scores)


def score(tags: Sequence[str], profile: TagScores) -> float:
    return sum(profile.get(tag, 0.0) for tag in tags)


def top_tags(profile: TagScores, n: int = 3) -> list[str]:
    """Strongest liked tags, for the 'your taste' indicator."""
    liked = [(s, t) for t, s in profile.items() if s > 0]
    return [t for _, t in sorted(liked, reverse=True)[:n]]


def recommend(
    candidates: Sequence[tuple[int, Sequence[str]]],
    profile: TagScores,
    limit: int,
    rng: random.Random | None = None,
) -> list[int]:
    """Pick `limit` product ids: ~70% best score, ~30% least-known tags (exploration)."""
    rng = rng or random.Random()
    pool = list(candidates)
    rng.shuffle(pool)  # random tie-break, and variety on cold start
    n_exploit = round(limit * EXPLOIT_RATIO) if profile else limit

    by_score = sorted(pool, key=lambda c: score(c[1], profile), reverse=True)
    picked = [pid for pid, _ in by_score[:n_exploit]]

    taken = set(picked)
    rest = [c for c in pool if c[0] not in taken]
    by_novelty = sorted(rest, key=lambda c: sum(abs(profile.get(t, 0.0)) for t in c[1]))
    picked += [pid for pid, _ in by_novelty[: limit - len(picked)]]

    rng.shuffle(picked)
    return picked
