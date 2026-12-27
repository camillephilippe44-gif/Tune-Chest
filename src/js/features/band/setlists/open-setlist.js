/** Setlist et proposition affichées, gardées dans la vue du groupe (`l` et `lp`). */
import { resetSetlistItems } from "../../../bridges/band.js";
import { scrollToTop } from "../../../bridges/common.js";
import { updateView, view } from "../store.js";

export const findSetlist = (band, id) => band.sls.find((setlist) => setlist.id === id);
/** Relue à chaque fois : la synchro remplace les objets. */
export const getOpenSetlist = (band) => findSetlist(band, view.l);
export const getOpenProposal = (band) =>
  getOpenSetlist(band)?.props?.find(({ id }) => id === view.lp);

function open(changes, refresh) {
  updateView(changes);
  resetSetlistItems();
  refresh();
  scrollToTop();
}
export const showList = (refresh) => open({ l: null, lp: null }, refresh);
export const showSetlist = (id, refresh) => open({ l: id, lp: null }, refresh);
export const showProposal = (id, refresh) => open({ lp: id }, refresh);
