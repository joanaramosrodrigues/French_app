# v1 — Streamlit prototype

The first version of Français Avancé, built to validate the idea before the phone app (`../mobile`).
It runs as a desktop web app and reads the same content from `../data`.

**Pages:** Practice (conjugation + vocabulary drills), Library (unlocked items), Listening (podcast suggestions), Writing (timed writing with text metrics), Dashboard (progress charts).

```bash
cd prototype
pip install -r requirements.txt
streamlit run app.py
# opens http://localhost:8501
```

Progress is saved to `../data/progress.csv` and `../data/writing_history.csv` (both git-ignored).

- `utils/conjugator.py` — conjugation engine (regular -er/-ir/-re verbs + ~28 irregular verbs, 6 tenses)
- `utils/sampling.py` — weighted sampling toward weak/unseen items
- `utils/metrics.py` — dependency-free text analytics (word count, sentence length, lexical diversity, connectors)
- `utils/storage.py` — CSV persistence

`../scripts/generate_verbs_csv.py` regenerates `../data/verbs.csv` from the conjugator.
