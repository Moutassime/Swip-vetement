"""Tag-based taste model (V1). Pure functions: swap for an embeddings model later."""

import random
from collections import defaultdict
from collections.abc import Iterable, Sequence

WEIGHTS = {"like": 1.0, "superlike": 3.0, "dislike": -0.5}
HESITANT_DISLIKE = -0.25  # looked at it a while before passing: mild, not a hard no
HESITATION_MS = 3000
DECAY = 0.97  # each newer swipe makes older ones count 3% less
EXPLOIT_RATIO = 0.8
MAX_SAME_TYPE = 3  # per batch, so a strong taste doesn't turn the feed into one product type
# How much each kind of tag says about taste; gender/style tags are near-constant: left out.
DIMENSIONS = {
    "type": 0.25, "color": 0.2, "pattern": 0.12, "fabric": 0.1, "section": 0.1,
    "cat": 0.1, "price": 0.08, "brand": 0.05,
}  # fmt: skip

TagScores = dict[str, float]
SwipeRecord = tuple[str, Sequence[str], int | None]  # (action, tags, dwell_ms)


def swipe_weight(action: str, dwell_ms: int | None) -> float:
    if action == "dislike" and dwell_ms is not None and dwell_ms >= HESITATION_MS:
        return HESITANT_DISLIKE
    return WEIGHTS[action]


def taste_profile(swipes_newest_first: Iterable[SwipeRecord]) -> TagScores:
    """Build tag scores from swipes, newest first."""
    scores: defaultdict[str, float] = defaultdict(float)
    for age, (action, tags, dwell_ms) in enumerate(swipes_newest_first):
        weight = swipe_weight(action, dwell_ms) * DECAY**age
        for tag in tags:
            scores[tag] += weight
    return dict(scores)


def score(tags: Sequence[str], profile: TagScores) -> float:
    return sum(profile.get(tag, 0.0) for tag in tags)


def _dim(tag: str) -> str:
    return tag.split(":", 1)[0]


def _extremes(profile: TagScores) -> dict[str, tuple[float, float]]:
    """Per dimension: (best liked score, worst disliked magnitude)."""
    out: dict[str, tuple[float, float]] = {}
    for tag, value in profile.items():
        best, worst = out.get(_dim(tag), (0.0, 0.0))
        out[_dim(tag)] = (max(best, value), max(worst, -value))
    return out


def match(
    tags: Sequence[str],
    profile: TagScores,
    extremes: dict[str, tuple[float, float]] | None = None,
) -> float:
    """Fit in [0, 1]: per dimension, 1 = your favourite value, 0.5 = unknown, 0 = most disliked;
    weighted average over the dimensions the product has."""
    extremes = extremes if extremes is not None else _extremes(profile)
    total = weights = 0.0
    for tag in tags:
        weight = DIMENSIONS.get(_dim(tag))
        if weight is None:
            continue
        value = profile.get(tag, 0.0)
        best, worst = extremes.get(_dim(tag), (0.0, 0.0))
        if value > 0:
            fit = 0.5 + 0.5 * value / best
        elif value < 0:
            fit = 0.5 - 0.5 * -value / worst
        else:
            fit = 0.5
        total += weight * fit
        weights += weight
    return total / weights if weights else 0.5


def top_tags(profile: TagScores, n: int = 3) -> list[str]:
    """Strongest liked tags, for the 'your taste' indicator (informative dimensions only)."""
    shown = DIMENSIONS.keys() - {"price"}
    liked = [(s, t) for t, s in profile.items() if s > 0 and _dim(t) in shown]
    return [t for _, t in sorted(liked, reverse=True)[:n]]


def recommend(
    candidates: Sequence[tuple[int, Sequence[str]]],
    profile: TagScores,
    limit: int,
    rng: random.Random | None = None,
) -> list[int]:
    """Pick `limit` product ids: ~80% best match, ~20% least-known tags (exploration)."""
    rng = rng or random.Random()
    pool = list(candidates)
    rng.shuffle(pool)  # random tie-break, and variety on cold start
    n_exploit = round(limit * EXPLOIT_RATIO) if profile else limit

    extremes = _extremes(profile)
    by_score = sorted(pool, key=lambda c: match(c[1], profile, extremes), reverse=True)
    picked: list[int] = []
    per_type: defaultdict[str, int] = defaultdict(int)
    for pid, tags in by_score:
        if len(picked) == n_exploit:
            break
        kind = next((t for t in tags if t.startswith("type:")), "")
        if per_type[kind] < MAX_SAME_TYPE or not kind:
            per_type[kind] += 1
            picked.append(pid)

    taken = set(picked)
    rest = [c for c in pool if c[0] not in taken]
    by_novelty = sorted(rest, key=lambda c: sum(abs(profile.get(t, 0.0)) for t in c[1]))
    picked += [pid for pid, _ in by_novelty[: limit - len(picked)]]

    rng.shuffle(picked)
    return picked
