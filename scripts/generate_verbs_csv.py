"""
Run once to (re)generate data/verbs.csv from the conjugator.
Usage: python scripts/generate_verbs_csv.py
"""
import csv
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "prototype"))
from utils.conjugator import conjugate, TENSES, PERSONS, IRREGULAR_VERBS

REGULAR_VERBS = [
    ("parler", "er"), ("aimer", "er"), ("penser", "er"), ("montrer", "er"),
    ("expliquer", "er"), ("continuer", "er"), ("proposer", "er"), ("développer", "er"),
    ("chercher", "er"), ("décider", "er"), ("refuser", "er"), ("accepter", "er"),
    ("critiquer", "er"), ("apprécier", "er"), ("dépenser", "er"), ("gagner", "er"),
    ("finir", "ir"), ("choisir", "ir"), ("réussir", "ir"), ("réfléchir", "ir"),
    ("établir", "ir"), ("agir", "ir"), ("réagir", "ir"), ("nourrir", "ir"),
    ("vendre", "re"), ("attendre", "re"), ("répondre", "re"), ("perdre", "re"),
    ("entendre", "re"), ("descendre", "re"), ("rendre", "re"), ("défendre", "re"),
]

IRREGULAR_LIST = list(IRREGULAR_VERBS.keys())
# 'être' and 'avoir' are auxiliaries; still valuable to drill
ALL_VERBS = [(v, "irr") for v in IRREGULAR_LIST] + REGULAR_VERBS

OUT_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "verbs.csv")


def main():
    rows = []
    for verb, group in ALL_VERBS:
        for tense in TENSES:
            forms = conjugate(verb, group, tense)
            for person, form in zip(PERSONS, forms):
                rows.append({
                    "verb": verb,
                    "group": group,
                    "tense": tense,
                    "person": person,
                    "correct_form": form,
                })

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["verb", "group", "tense", "person", "correct_form"])
        writer.writeheader()
        writer.writerows(rows)

    print(f"Wrote {len(rows)} rows to {OUT_PATH}")


if __name__ == "__main__":
    main()
