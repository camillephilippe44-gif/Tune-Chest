/** Onglet Répertoire du groupe : sets, morceaux, chansons, morceaux en commun. */
import { stopPlayback } from "../../../bridges/common.js";
import { createSongs } from "../songs.js";
import { updateView, view } from "../store.js";
import { render } from "../templates.js";
import { createCommonTunes } from "./common-tunes.js";
import { createSetList } from "./set-list.js";
import { createTuneList } from "./tune-list.js";

const PARTS = { u: createSetList, m: createTuneList, c: createSongs, k: createCommonTunes };

export function createRepertoire(band, refresh) {
  view.r ||= "u";
  const { content, refs } = render("repertoire");
  const counts = { u: band.zs.length, m: band.rt.length, c: band.songs.length };
  for (const button of refs.parts.querySelectorAll("[data-part]")) {
    const { part } = button.dataset;
    button.classList.toggle("on", view.r === part);
    if (counts[part]) button.append(` ${counts[part]}`);
    button.addEventListener("click", () => {
      stopPlayback();
      updateView({ r: part });
      refresh();
    });
  }
  content.append((PARTS[view.r] || createTuneList)(band, refresh));
  return content;
}
