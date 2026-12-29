/** Une fois, dans ReelMate : les espaces Groupe et Enseignement sont devenus des applis à part. */
import { openDialog } from "../../shared/dom.js";
import { hasSeveralApps, listApps } from "../../bridges/access.js";
import { getAppName, getAppPath, getAppUrl, getCurrentApp, SESSION } from "../../shared/apps.js";
import { copyText } from "../../shared/share-text.js";
import { render } from "./templates.js";

/** Espace où l'on était avant la 6.39 : la clé ne sert plus qu'à reconnaître ces personnes. */
const FORMER_SPACE_KEY = "tc_space";

export function announceMove() {
  const isFormerUser = Boolean(localStorage.getItem(FORMER_SPACE_KEY));
  if (getCurrentApp() !== SESSION || !isFormerUser || !hasSeveralApps()) return;
  localStorage.removeItem(FORMER_SPACE_KEY);
  const { refs } = render("moved");
  const others = listApps().filter(({ id }) => id !== SESSION);
  refs.apps.append(...others.map(createRow));
  refs.close.addEventListener("click", openDialog(refs.dialog));
}

function createRow({ id, icon }) {
  const { row, name, open, copy } = render("moved-app").refs;
  name.textContent = `${icon} ${getAppName(id)}`;
  open.href = getAppPath(id);
  copy.addEventListener("click", () => copyText(getAppUrl(id), "Lien copié"));
  return row;
}
