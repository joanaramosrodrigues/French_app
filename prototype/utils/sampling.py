"""
Deterministic, explainable 'pseudo-adaptive' sampling.
No ML, no LLM - just weighted random choice based on past performance.
This is the "pseudo-agent" logic described in the design notes:
weaker / unseen items are more likely to be picked, without any black box.
"""
import random
import pandas as pd


def _weight_for_row(item_key, progress_df):
    """Higher weight = picked more often. Never-seen items get the highest weight."""
    match = progress_df[progress_df["item_key"] == item_key]
    if match.empty:
        return 3.0  # never seen -> prioritize
    row = match.iloc[0]
    seen = max(int(row["times_seen"]), 1)
    correct = int(row["times_correct"])
    accuracy = correct / seen
    # Weak items (low accuracy) get boosted weight; mastered items fade out.
    return max(0.3, 2.0 - accuracy * 1.7)


def sample_verb_drills(verbs_df: pd.DataFrame, progress_df: pd.DataFrame, n: int = 3):
    """Pick n distinct (verb, tense, person) combos, weighted toward weak/unseen items."""
    candidates = verbs_df.copy()
    candidates["item_key"] = (
        "verb::" + candidates["verb"] + "::" + candidates["tense"] + "::" + candidates["person"]
    )
    weights = candidates["item_key"].apply(lambda k: _weight_for_row(k, progress_df)).tolist()

    chosen_idx = []
    pool = list(candidates.index)
    pool_weights = weights[:]
    for _ in range(min(n, len(pool))):
        pick = random.choices(pool, weights=pool_weights, k=1)[0]
        chosen_idx.append(pick)
        pos = pool.index(pick)
        pool.pop(pos)
        pool_weights.pop(pos)

    return candidates.loc[chosen_idx].to_dict("records")


def sample_vocab_items(vocab_df: pd.DataFrame, progress_df: pd.DataFrame, vocab_class: str = None, n: int = 3):
    candidates = vocab_df.copy()
    if vocab_class and vocab_class != "Toutes":
        candidates = candidates[candidates["class"] == vocab_class]
    if candidates.empty:
        return []
    candidates["item_key"] = "vocab::" + candidates["word"]
    weights = candidates["item_key"].apply(lambda k: _weight_for_row(k, progress_df)).tolist()

    chosen_idx = []
    pool = list(candidates.index)
    pool_weights = weights[:]
    for _ in range(min(n, len(pool))):
        pick = random.choices(pool, weights=pool_weights, k=1)[0]
        chosen_idx.append(pick)
        pos = pool.index(pick)
        pool.pop(pos)
        pool_weights.pop(pos)

    return candidates.loc[chosen_idx].to_dict("records")


def choose_daily_focus(progress_df: pd.DataFrame):
    """
    Simple deterministic 'pseudo-agent': looks at accuracy per class and
    suggests a focus area. No AI, pure logic - as described in the design notes.
    """
    if progress_df.empty:
        return "Pratique mixte (aucune donnée encore) — commence par les verbes de base."

    df = progress_df.copy()
    df["times_seen"] = df["times_seen"].astype(float)
    df["times_correct"] = df["times_correct"].astype(float)
    df = df[df["times_seen"] > 0]
    if df.empty:
        return "Pratique mixte (aucune donnée encore) — commence par les verbes de base."

    df["accuracy"] = df["times_correct"] / df["times_seen"]
    by_class = df.groupby("class")["accuracy"].mean().sort_values()

    weakest_class, weakest_acc = by_class.index[0], by_class.iloc[0]

    labels = {
        "verb": "les conjugaisons de verbes",
        "connector": "les connecteurs logiques",
        "idiom": "les expressions idiomatiques",
        "formal": "le vocabulaire soutenu",
        "academic": "le vocabulaire académique",
    }
    focus_label = labels.get(weakest_class, weakest_class)

    if weakest_acc < 0.5:
        return f"🎯 Concentre-toi aujourd'hui sur {focus_label} (précision actuelle : {weakest_acc:.0%})."
    return "✅ Ton niveau est équilibré — continue avec une pratique mixte."
