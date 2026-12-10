"""
All persistence is local CSV files under /data. No database, no API, no cost.
"""
import os
import pandas as pd
from datetime import date

DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "data")

VERBS_PATH = os.path.join(DATA_DIR, "verbs.csv")
VOCAB_PATH = os.path.join(DATA_DIR, "vocab.csv")
PODCASTS_PATH = os.path.join(DATA_DIR, "podcasts.csv")
WRITING_TOPICS_PATH = os.path.join(DATA_DIR, "writing_topics.csv")
PROGRESS_PATH = os.path.join(DATA_DIR, "progress.csv")
WRITING_HISTORY_PATH = os.path.join(DATA_DIR, "writing_history.csv")

PROGRESS_COLUMNS = [
    "item_key",      # unique key, e.g. "verb::atteindre::subjonctif présent::tu"
    "class",         # verb / connector / idiom / formal / academic
    "label",         # human readable label
    "times_seen",
    "times_correct",
    "unlocked",      # bool
    "date_unlocked",
    "last_seen",
]

WRITING_HISTORY_COLUMNS = [
    "date", "topic_fr", "text", "word_count", "sentence_count",
    "avg_sentence_length", "lexical_diversity", "connector_count", "duration_sec",
]


def _ensure_file(path, columns):
    if not os.path.exists(path):
        pd.DataFrame(columns=columns).to_csv(path, index=False)


def load_verbs():
    return pd.read_csv(VERBS_PATH)


def load_vocab():
    return pd.read_csv(VOCAB_PATH)


def load_podcasts():
    return pd.read_csv(PODCASTS_PATH)


def load_writing_topics():
    return pd.read_csv(WRITING_TOPICS_PATH)


def load_progress():
    _ensure_file(PROGRESS_PATH, PROGRESS_COLUMNS)
    df = pd.read_csv(PROGRESS_PATH)
    for col in PROGRESS_COLUMNS:
        if col not in df.columns:
            df[col] = None
    return df


def save_progress(df):
    df.to_csv(PROGRESS_PATH, index=False)


def record_attempt(item_key: str, item_class: str, label: str, correct: bool, unlock_threshold: int = 1):
    """Update (or create) a progress row after a practice attempt."""
    df = load_progress()
    today = date.today().isoformat()

    if item_key in df["item_key"].values:
        idx = df.index[df["item_key"] == item_key][0]
        df.at[idx, "times_seen"] = int(df.at[idx, "times_seen"]) + 1
        if correct:
            df.at[idx, "times_correct"] = int(df.at[idx, "times_correct"]) + 1
        df.at[idx, "last_seen"] = today
        already_unlocked = bool(df.at[idx, "unlocked"]) if pd.notna(df.at[idx, "unlocked"]) else False
        times_correct = int(df.at[idx, "times_correct"])
        if not already_unlocked and times_correct >= unlock_threshold:
            df.at[idx, "unlocked"] = True
            df.at[idx, "date_unlocked"] = today
    else:
        new_row = {
            "item_key": item_key,
            "class": item_class,
            "label": label,
            "times_seen": 1,
            "times_correct": 1 if correct else 0,
            "unlocked": correct,
            "date_unlocked": today if correct else "",
            "last_seen": today,
        }
        df = pd.concat([df, pd.DataFrame([new_row])], ignore_index=True)

    save_progress(df)
    return df


def load_writing_history():
    _ensure_file(WRITING_HISTORY_PATH, WRITING_HISTORY_COLUMNS)
    return pd.read_csv(WRITING_HISTORY_PATH)


def save_writing_entry(entry: dict):
    df = load_writing_history()
    df = pd.concat([df, pd.DataFrame([entry])], ignore_index=True)
    df.to_csv(WRITING_HISTORY_PATH, index=False)
    return df
