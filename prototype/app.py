import streamlit as st
from utils.storage import load_progress, load_writing_history
from utils.sampling import choose_daily_focus

st.set_page_config(page_title="Français Avancé", page_icon="🇫🇷", layout="centered")

st.title("🇫🇷 Français Avancé — B2/C1 Maintenance")
st.caption("App 100% locale et gratuite : conjugaison, vocabulaire, écoute, écriture.")

progress = load_progress()
writing_history = load_writing_history()

focus_msg = choose_daily_focus(progress)
st.info(focus_msg)

col1, col2, col3 = st.columns(3)

total_unlocked = int(progress["unlocked"].fillna(False).astype(bool).sum()) if not progress.empty else 0
total_attempts = int(progress["times_seen"].fillna(0).sum()) if not progress.empty else 0
writing_days = writing_history["date"].nunique() if not writing_history.empty else 0

col1.metric("🔓 Mots/verbes débloqués", total_unlocked)
col2.metric("📝 Tentatives totales", total_attempts)
col3.metric("✍️ Jours d'écriture", writing_days)

st.divider()

st.markdown("""
### Navigue avec le menu de gauche

- **📚 Practice** — drills quotidiens de verbes et de vocabulaire (connecteurs, idiomes, expressions académiques)
- **📖 Library** — consulte tout ce que tu as déjà débloqué, classé par catégorie
- **🎧 Listening** — recommandation de podcast selon ton niveau et tes centres d'intérêt
- **✍️ Writing** — sujet du jour, rédaction chronométrée de 5 minutes + feedback automatique
- **📊 Dashboard** — suivi de ta progression dans le temps

Aucune API payante, aucun compte, aucune donnée envoyée ailleurs que sur ton disque.
""")
