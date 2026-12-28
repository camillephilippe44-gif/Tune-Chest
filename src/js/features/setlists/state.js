/** Ce qui est ouvert dans l'onglet Setlists. */
export const NONE = -1;

/** Positions : setlist ouverte, élément déplié. */
export const state = { setlistIndex: NONE, editedIndex: NONE };

export function selectSetlist(index) {
  state.setlistIndex = index;
  resetItems();
}
export function resetItems() {
  state.editedIndex = NONE;
}
