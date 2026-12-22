/** Ce qui est ouvert dans l'onglet Setlists. */
export const NONE = -1;

/** Positions : setlist ouverte, élément en cours de déplacement, élément déplié. */
export const state = { setlistIndex: NONE, movingIndex: NONE, editedIndex: NONE };

export function selectSetlist(index) {
  state.setlistIndex = index;
  resetItems();
}
export function resetItems() {
  state.movingIndex = NONE;
  state.editedIndex = NONE;
}
