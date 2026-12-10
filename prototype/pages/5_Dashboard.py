import pandas as pd
import streamlit as st
from utils.storage import load_progress, load_writing_history

st.set_page_config(page_title="Dashboard", page_icon="📊")
st.title("📊 Dashboard — ta progression")

progress = load_progress()
writing_history = load_writing_history()

if progress.empty and writing_history.empty:
    st.info("Pas encore de données — commence par pratiquer dans l'onglet Practice ou Writing.")
    st.stop()

st.header("🔤 Verbes & vocabulaire")

if progress.empty:
    st.caption("Aucune tentative enregistrée pour l'instant.")
else:
    progress["unlocked"] = progress["unlocked"].fillna(False).astype(bool)
    progress["times_seen"] = progress["times_seen"].astype(float)
    progress["times_correct"] = progress["times_correct"].astype(float)
    progress["accuracy"] = (progress["times_correct"] / progress["times_seen"]).fillna(0)

    c1, c2, c3 = st.columns(3)
    c1.metric("Total débloqué", int(progress["unlocked"].sum()))
    c2.metric("Tentatives", int(progress["times_seen"].sum()))
    overall_acc = progress["times_correct"].sum() / progress["times_seen"].sum() if progress["times_seen"].sum() else 0
    c3.metric("Précision globale", f"{overall_acc:.0%}")

    st.subheader("Précision par catégorie")
    by_class = progress.groupby("class")["accuracy"].mean().sort_values(ascending=False)
    st.bar_chart(by_class)

    st.subheader("Streak / activité récente")
    if "last_seen" in progress.columns and progress["last_seen"].notna().any():
        daily_counts = progress.groupby("last_seen").size()
        daily_counts.index = pd.to_datetime(daily_counts.index)
        daily_counts = daily_counts.sort_index()
        st.line_chart(daily_counts)

    with st.expander("Voir toutes les données brutes"):
        st.dataframe(progress, use_container_width=True, hide_index=True)

st.divider()
st.header("✍️ Écriture")

if writing_history.empty:
    st.caption("Aucune session d'écriture enregistrée pour l'instant.")
else:
    writing_history["date"] = pd.to_datetime(writing_history["date"])
    wh = writing_history.sort_values("date")

    c1, c2, c3 = st.columns(3)
    c1.metric("Sessions", len(wh))
    c2.metric("Mots (moyenne)", round(wh["word_count"].mean(), 1))
    c3.metric("Diversité lexicale (moyenne)", round(wh["lexical_diversity"].mean(), 2))

    st.subheader("Évolution du nombre de mots par session")
    st.line_chart(wh.set_index("date")["word_count"])

    st.subheader("Évolution de la diversité lexicale")
    st.line_chart(wh.set_index("date")["lexical_diversity"])

    with st.expander("Historique complet"):
        st.dataframe(
            wh[["date", "topic_fr", "word_count", "avg_sentence_length", "lexical_diversity", "connector_count"]],
            use_container_width=True, hide_index=True,
        )
