/** Ce que l'on annote en ce moment. */

/**
 * Traits gardés avec le morceau : sur la partition de sa carte, dans son bloc-notes, et sur la
 * partition de l'éditeur.
 */
export const CARD_LAYERS = { score: "ink", pad: "inkn" };
export const EDITOR_LAYER = "inke";

/**
 * Marque `l` d'un trait (versions 6.12 et 6.13) : la partition allait à la ligne à chaque partie.
 * Ces lignes sont gardées, et les traits qu'on ajoute avec eux portent la même marque.
 */
export const hasCutLines = ({ [CARD_LAYERS.score]: traces = [] }) => traces.some(({ l }) => l);
export const getLinesMark = (tune) => (hasCutLines(tune) ? { l: 1 } : {});

const CARD = "card";
const EDITOR = "editor";

/** `target` : `null`, ou `{ place, tuneId }`. `lastLayer` : là où est le dernier trait. */
const state = { target: null, lastLayer: CARD_LAYERS.score };

const isTarget = (place, tuneId) =>
  state.target?.place === place && state.target.tuneId === String(tuneId);

export const isCardAnnotated = (tuneId) => isTarget(CARD, tuneId);
export const isEditorAnnotated = (tuneId) => isTarget(EDITOR, tuneId);

/** Rendent `true` si l'annotation commence. */
export const toggleCard = (tuneId) => toggle(CARD, tuneId);
export const toggleEditor = (tuneId) => toggle(EDITOR, tuneId);
function toggle(place, tuneId) {
  const isStarting = !isTarget(place, tuneId);
  state.target = isStarting ? { place, tuneId: String(tuneId) } : null;
  return isStarting;
}

export function stopAnnotating() {
  state.target = null;
}

export function rememberLayer(layer) {
  state.lastLayer = layer;
}
/** Où défaire : le dernier endroit écrit, sinon le premier où il y a des traits. */
export function findLayerToUndo(tune, layers) {
  const written = layers.filter((layer) => tune[layer]?.length);
  return written.includes(state.lastLayer) ? state.lastLayer : written[0];
}
