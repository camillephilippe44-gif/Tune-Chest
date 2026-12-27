/** Garde dans l'historique ce qu'une setlist était avant d'être modifiée directement. */
import { getMyPseudo, saveSharedOnly } from "../../../bridges/sharing.js";
import { onCatalogueSaved } from "../../../services/catalogue.js";
import { recordEdit, takeContent } from "./versions.js";

/** Setlist affichée : `{ getSetlist, content }`, où `content` est ce qu'on a vu en dernier. */
let watched = null;

/** À appeler quand l'écran d'une setlist en préparation est dessiné. */
export function watchEdits(getSetlist) {
  watched = { getSetlist, content: takeContent(getSetlist()) };
}
export function stopWatching() {
  watched = null;
}

// Les changements reçus des autres musiciens n'appellent pas cette fonction.
onCatalogueSaved(() => {
  const setlist = watched?.getSetlist();
  if (!setlist || !recordEdit(setlist, watched.content, getMyPseudo())) return;
  watched.content = takeContent(setlist);
  saveSharedOnly();
});
