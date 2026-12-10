import streamlit as st
from utils.storage import load_progress

st.set_page_config(page_title="Library", page_icon="📖")
st.title("📖 Library — tes mots débloqués")

progress = load_progress()

if progress.empty:
    st.info("Rien de débloqué pour l'instant — va t'entraîner dans l'onglet Practice !")
    st.stop()

progress["unlocked"] = progress["unlocked"].fillna(False).astype(bool)
unlocked = progress[progress["unlocked"]]

classes = sorted(progress["class"].dropna().unique().tolist())
tabs = st.tabs([c.capitalize() for c in classes] if classes else ["Aucune donnée"])

for tab, cls in zip(tabs, classes):
    with tab:
        subset = unlocked[unlocked["class"] == cls].copy()
        if subset.empty:
            st.caption("Rien de débloqué dans cette catégorie pour l'instant.")
            continue
        subset["accuracy"] = (subset["times_correct"] / subset["times_seen"]).round(2)
        display_df = subset[["label", "times_seen", "times_correct", "accuracy", "date_unlocked"]]
        display_df.columns = ["Élément", "Vu", "Correct", "Précision", "Débloqué le"]
        st.dataframe(display_df.sort_values("Débloqué le", ascending=False), use_container_width=True, hide_index=True)
        st.caption(f"{len(subset)} élément(s) débloqué(s) dans cette catégorie.")
