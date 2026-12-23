/** Enregistrement ouvert dans le lecteur de l'onglet, et ce qu'il faut faire dès qu'il est prêt. */
const NOTHING = { id: null, startsNow: false, time: null };
let selection = { ...NOTHING };

export const getSelectedId = () => selection.id;
/** `startsNow` : lance la lecture ; `time` : à ce moment, en secondes. */
export function selectRecording(id, { startsNow = false, time = null } = {}) {
  selection = { id, startsNow, time };
}
export function clearSelection() {
  selection = { ...NOTHING };
}
/** Rend `{ startsNow, time }`, une seule fois. */
export function takeRequest() {
  const { startsNow, time } = selection;
  Object.assign(selection, { startsNow: false, time: null });
  return { startsNow, time };
}
