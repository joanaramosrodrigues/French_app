import streamlit as st
from utils.storage import load_verbs, load_vocab, load_progress, record_attempt
from utils.sampling import sample_verb_drills, sample_vocab_items

st.set_page_config(page_title="Practice", page_icon="📚")
st.title("📚 Practice")

tab_verbs, tab_vocab = st.tabs(["🔤 Verbes", "🧩 Vocabulaire (connecteurs / idiomes / etc.)"])

# ---------------------------------------------------------------------------
# VERBS
# ---------------------------------------------------------------------------
with tab_verbs:
    st.subheader("Conjugaison — 3 formes aléatoires")

    if "verb_drills" not in st.session_state:
        verbs_df = load_verbs()
        progress_df = load_progress()
        st.session_state.verb_drills = sample_verb_drills(verbs_df, progress_df, n=3)
        st.session_state.verb_answers = {}
        st.session_state.verb_checked = False

    drills = st.session_state.verb_drills

    with st.form("verb_form"):
        for i, d in enumerate(drills):
            st.markdown(f"**{i+1}. {d['verb']}** — *{d['tense']}* — `{d['person']}`")
            st.session_state.verb_answers[i] = st.text_input(
                "Ta réponse", key=f"verb_input_{i}", label_visibility="collapsed"
            )
        submitted = st.form_submit_button("Vérifier ✅")

    if submitted:
        st.session_state.verb_checked = True
        correct_count = 0
        for i, d in enumerate(drills):
            user_answer = st.session_state.verb_answers.get(i, "").strip().lower()
            correct_answer = str(d["correct_form"]).strip().lower()
            is_correct = user_answer == correct_answer
            correct_count += int(is_correct)

            item_key = f"verb::{d['verb']}::{d['tense']}::{d['person']}"
            label = f"{d['verb']} ({d['tense']}, {d['person']})"
            record_attempt(item_key, "verb", label, is_correct)

            if is_correct:
                st.success(f"{i+1}. ✅ Correct — {correct_answer}")
            else:
                st.error(f"{i+1}. ❌ Ta réponse : '{user_answer}' — Bonne réponse : '{correct_answer}'")

        st.metric("Score", f"{correct_count}/{len(drills)}")

    if st.button("🔁 Nouveau tirage"):
        verbs_df = load_verbs()
        progress_df = load_progress()
        st.session_state.verb_drills = sample_verb_drills(verbs_df, progress_df, n=3)
        st.session_state.verb_answers = {}
        st.session_state.verb_checked = False
        st.rerun()

# ---------------------------------------------------------------------------
# VOCAB
# ---------------------------------------------------------------------------
with tab_vocab:
    st.subheader("Vocabulaire — traduction rapide")

    vocab_df = load_vocab()
    classes = ["Toutes"] + sorted(vocab_df["class"].unique().tolist())
    chosen_class = st.selectbox("Filtrer par catégorie", classes)

    if "vocab_drills" not in st.session_state or st.session_state.get("vocab_class") != chosen_class:
        progress_df = load_progress()
        st.session_state.vocab_drills = sample_vocab_items(vocab_df, progress_df, chosen_class, n=3)
        st.session_state.vocab_class = chosen_class
        st.session_state.vocab_answers = {}

    vdrills = st.session_state.vocab_drills

    if not vdrills:
        st.warning("Aucun mot dans cette catégorie.")
    else:
        with st.form("vocab_form"):
            for i, item in enumerate(vdrills):
                st.markdown(f"**{i+1}. {item['word']}**  ·  _({item['class']})_")
                st.caption(f"Exemple : {item['example_sentence']}")
                st.session_state.vocab_answers[i] = st.text_input(
                    "Traduction (anglais)", key=f"vocab_input_{i}"
                )
            v_submitted = st.form_submit_button("Vérifier ✅")

        if v_submitted:
            for i, item in enumerate(vdrills):
                user_answer = st.session_state.vocab_answers.get(i, "").strip().lower()
                correct_answer = str(item["translation"]).strip().lower()
                # loose match: correct if user's answer shares a key word with reference
                is_correct = user_answer != "" and (
                    user_answer in correct_answer or correct_answer in user_answer
                    or any(w in correct_answer for w in user_answer.split() if len(w) > 3)
                )
                item_key = f"vocab::{item['word']}"
                record_attempt(item_key, item["class"], item["word"], is_correct)

                if is_correct:
                    st.success(f"{i+1}. ✅ Accepté — traduction de référence : '{item['translation']}'")
                else:
                    st.error(f"{i+1}. ❌ Traduction de référence : '{item['translation']}'")

        if st.button("🔁 Nouveau tirage ", key="vocab_redraw"):
            progress_df = load_progress()
            st.session_state.vocab_drills = sample_vocab_items(vocab_df, progress_df, chosen_class, n=3)
            st.session_state.vocab_answers = {}
            st.rerun()
