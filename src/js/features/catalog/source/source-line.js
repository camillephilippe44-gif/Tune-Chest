/** Sous la partition : la source de la version affichée, et de quoi l'écouter ou voir le disque. */
import { getActiveTab, toast } from "../../../bridges/common.js";
import { getDiscFinder, openDisc } from "../../../bridges/discography.js";
import { createSourceLabel } from "../../../shared/version-source/source-label.js";
import { DISC } from "../../../shared/version-source/version-source.js";
import { openLink } from "../open-link.js";
import { render } from "../templates.js";
import { getSource } from "./source-of-tune.js";
import { openSourceWindow } from "./source-window.js";

/** Rien si la source n'est pas indiquée : le bouton est alors dans « Modifier ». */
export function createSourceLine(tune) {
  const source = getSource(tune);
  if (!source) return "";
  const { line, edit, open } = render("source-line").refs;
  const channel = tune.links?.find(({ u }) => u === source.u)?.c;
  edit.append(createSourceLabel(source, channel));
  edit.addEventListener("click", () => openSourceWindow(tune));
  if (source.u) {
    setTitle(open, "Ouvrir le lien");
    open.addEventListener("click", () => openLink(source.u));
  } else if (source.k === DISC) {
    setTitle(open, "Ouvrir ce disque");
    open.addEventListener("click", () => showDisc(source));
  } else {
    open.remove();
  }
  return line;
}

function setTitle(button, title) {
  button.title = title;
  button.ariaLabel = title;
}

async function showDisc({ a: artist = "", t: title = "" }) {
  const key = await getDiscFinder()
    .findDiscKey({ artist, title })
    .catch(() => null);
  if (key) openDisc(artist, key, getActiveTab());
  else toast("💿 Disque absent de la discographie", title || artist);
}
