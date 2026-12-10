import random
import streamlit as st
from utils.storage import load_podcasts

st.set_page_config(page_title="Listening", page_icon="🎧")
st.title("🎧 Listening — recommandation du jour")

podcasts = load_podcasts()

col1, col2 = st.columns(2)
level = col1.selectbox("Ton niveau", ["B1", "B2", "C1"], index=1)
topics = ["Toutes"] + sorted(podcasts["topic"].unique().tolist())
topic = col2.selectbox("Thème préféré", topics)

filtered = podcasts[podcasts["level"] == level]
if topic != "Toutes":
    filtered = filtered[filtered["topic"] == topic]

if filtered.empty:
    st.warning("Aucun podcast ne correspond — essaie un autre thème ou niveau.")
else:
    if st.button("🎲 Me suggérer un podcast") or "chosen_podcast" not in st.session_state:
        st.session_state.chosen_podcast = filtered.sample(1).iloc[0].to_dict()

    p = st.session_state.chosen_podcast
    st.subheader(f"🎧 {p['title']}")
    st.write(p["description"])
    st.write(f"**Niveau :** {p['level']} · **Thème :** {p['topic']} · **Durée :** {p['duration_min']} min")
    st.markdown(f"[▶️ Écouter / en savoir plus]({p['url']})")

st.divider()
st.caption(f"📚 {len(podcasts)} podcasts au total dans la base de données locale.")
with st.expander("Voir tous les podcasts disponibles"):
    st.dataframe(podcasts[["title", "level", "topic", "duration_min"]], use_container_width=True, hide_index=True)
