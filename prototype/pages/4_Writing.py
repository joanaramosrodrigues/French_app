import time
from datetime import date
import streamlit as st
from utils.storage import load_writing_topics, save_writing_entry
from utils.metrics import analyze_text, feedback_from_metrics

st.set_page_config(page_title="Writing", page_icon="✍️")
st.title("✍️ Writing — sujet du jour (5 min)")

topics = load_writing_topics()

if "writing_topic" not in st.session_state:
    st.session_state.writing_topic = topics.sample(1).iloc[0].to_dict()
    st.session_state.writing_start = None

topic = st.session_state.writing_topic

st.subheader(topic["topic_fr"])
st.caption(f"({topic['topic_en']}) · Niveau conseillé : {topic['level']}")

if st.button("🔁 Changer de sujet"):
    st.session_state.writing_topic = topics.sample(1).iloc[0].to_dict()
    st.session_state.writing_start = None
    st.rerun()

st.markdown("Écris **2 paragraphes structurés** (introduction + argument, ou pour/contre). Vise 5 minutes.")

if st.session_state.writing_start is None:
    if st.button("⏱️ Démarrer le chrono (5 min)"):
        st.session_state.writing_start = time.time()
        st.rerun()
else:
    elapsed = time.time() - st.session_state.writing_start
    remaining = max(0, 300 - elapsed)
    mins, secs = divmod(int(remaining), 60)
    st.info(f"⏳ Temps restant : {mins:02d}:{secs:02d}  (le chrono est indicatif — rédige à ton rythme)")

text = st.text_area("Ton texte", height=250, key="writing_text")

if st.button("✅ Terminer et analyser"):
    if len(text.strip()) < 10:
        st.warning("Écris un peu plus avant d'analyser ton texte !")
    else:
        metrics = analyze_text(text)
        duration = int(time.time() - st.session_state.writing_start) if st.session_state.writing_start else None

        entry = {
            "date": date.today().isoformat(),
            "topic_fr": topic["topic_fr"],
            "text": text,
            "word_count": metrics["word_count"],
            "sentence_count": metrics["sentence_count"],
            "avg_sentence_length": metrics["avg_sentence_length"],
            "lexical_diversity": metrics["lexical_diversity"],
            "connector_count": metrics["connector_count"],
            "duration_sec": duration,
        }
        save_writing_entry(entry)

        st.success("Texte enregistré ✔️")

        c1, c2, c3, c4 = st.columns(4)
        c1.metric("Mots", metrics["word_count"])
        c2.metric("Phrases", metrics["sentence_count"])
        c3.metric("Long. moy. phrase", metrics["avg_sentence_length"])
        c4.metric("Diversité lexicale", metrics["lexical_diversity"])

        st.markdown("### 🧠 Feedback automatique")
        for tip in feedback_from_metrics(metrics):
            st.write("- " + tip)

        st.session_state.writing_start = None
