/** Enregistrements dépliés dans l'onglet, et celui à écouter dès que son lecteur est prêt. */
const openIds = new Set();
let request = null;

export const isOpen = (id) => openIds.has(id);
/** Rend `true` si la carte est maintenant dépliée. */
export function toggleOpen(id) {
  if (!openIds.delete(id)) openIds.add(id);
  return openIds.has(id);
}
export const closeCard = (id) => openIds.delete(id);

/** Déplie cette carte au prochain dessin de la liste ; `startsNow` : lance aussi la lecture. */
export function requestRecording(id, { startsNow = false } = {}) {
  openIds.add(id);
  request = { id, startsNow };
}
export const hasRequest = () => Boolean(request);
/** Rend la demande qui concerne cet enregistrement, une seule fois. */
export function takeRequest(id) {
  if (request?.id !== id) return null;
  const { startsNow } = request;
  request = null;
  return { startsNow };
}
