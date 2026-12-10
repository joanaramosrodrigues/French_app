"""
Lightweight, dependency-free text analytics for the writing module.
No spaCy / no external API required - pure Python string processing.
(spaCy could be swapped in later for richer POS-based analysis; see README.)
"""
import re

ADVANCED_CONNECTORS = [
    "néanmoins", "cependant", "en revanche", "par ailleurs", "de surcroît",
    "dans la mesure où", "étant donné que", "de ce fait", "quoique", "bien que",
    "afin que", "de sorte que", "en dépit de", "au fur et à mesure",
    "dans l'ensemble", "toutefois", "en outre", "par conséquent", "ainsi",
    "de plus", "or", "en effet", "notamment", "par ailleurs", "certes",
]


def _split_sentences(text: str):
    sentences = re.split(r"[.!?]+", text)
    return [s.strip() for s in sentences if s.strip()]


def _split_words(text: str):
    return re.findall(r"[A-Za-zÀ-ÿ']+", text.lower())


def analyze_text(text: str) -> dict:
    words = _split_words(text)
    sentences = _split_sentences(text)

    word_count = len(words)
    sentence_count = max(len(sentences), 1)
    avg_sentence_length = round(word_count / sentence_count, 1)

    unique_words = set(words)
    lexical_diversity = round(len(unique_words) / word_count, 2) if word_count else 0.0

    # Match whole words only, so "or" is not counted inside "transport" or "alors".
    padded = " " + " ".join(re.findall(r"[a-zà-ÿœæ]+", text.lower())) + " "
    connector_count = 0
    for c in set(ADVANCED_CONNECTORS):
        needle = " " + " ".join(re.findall(r"[a-zà-ÿœæ]+", c)) + " "
        connector_count += padded.count(needle)

    return {
        "word_count": word_count,
        "sentence_count": sentence_count,
        "avg_sentence_length": avg_sentence_length,
        "lexical_diversity": lexical_diversity,
        "connector_count": connector_count,
    }


def feedback_from_metrics(m: dict) -> list:
    """Rule-based feedback - no AI, just thresholds. Cheap but genuinely useful."""
    tips = []
    if m["word_count"] < 60:
        tips.append("✏️ Essaie de développer davantage tes idées (viser 80-120 mots).")
    if m["avg_sentence_length"] < 10:
        tips.append("🔗 Tes phrases sont courtes — essaie d'utiliser des subordonnées (bien que, dans la mesure où...).")
    if m["avg_sentence_length"] > 30:
        tips.append("✂️ Certaines phrases sont très longues — pense à les découper pour plus de clarté.")
    if m["lexical_diversity"] < 0.5 and m["word_count"] > 30:
        tips.append("📚 Varie davantage ton vocabulaire (évite de répéter les mêmes mots).")
    if m["connector_count"] == 0:
        tips.append("🧩 Ajoute au moins un connecteur logique soutenu (néanmoins, par ailleurs, étant donné que...).")
    if not tips:
        tips.append("🎉 Très bon texte : structure, longueur et vocabulaire sont solides !")
    return tips
