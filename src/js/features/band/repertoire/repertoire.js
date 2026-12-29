/** Onglet Répertoire du groupe : sets, morceaux et chansons, ensemble ou non, morceaux en commun. */
import { scrollToTop, stopPlayback } from "../../../bridges/common.js";
import { openCopyDialog } from "../copy-home/copy-dialog.js";
import { SONG_PART } from "../songs.js";
import { updateView, view } from "../store.js";
import { render } from "../templates.js";
import { createCommonTunes } from "./common-tunes.js";
import { isInReserve, isTuneInReserve } from "./reserve.js";
import { SET_PART } from "./set-list.js";
import { createTitleList } from "./title-list.js";
import { TUNE_PART } from "./tune-list.js";

const COMMON = "k";
const PARTS = { u: SET_PART, m: TUNE_PART, c: SONG_PART };
const DEFAULT_PARTS = "uc";

/** Parties affichées, d'après `view.r` : « uc » pour les sets et les chansons. */
const listShown = () => [...(view.r || "")].filter((part) => part in PARTS);

export function createRepertoire(band, refresh) {
  if (view.r !== COMMON && !listShown().length) view.r = DEFAULT_PARTS;
  const { content, refs } = render("repertoire");
  /** Ce que le groupe joue en ce moment. */
  const counts = {
    u: band.zs.filter((set) => !isInReserve(set)).length,
    m: band.rt.filter((tune) => !isTuneInReserve(band, tune)).length,
    c: band.songs.filter((song) => !isInReserve(song)).length,
  };
  for (const button of refs.parts.querySelectorAll("[data-part]")) {
    const { part } = button.dataset;
    const isShown = view.r.includes(part);
    button.classList.toggle("on", isShown);
    button.ariaPressed = String(isShown);
    if (counts[part]) button.append(` ${counts[part]}`);
    button.addEventListener("click", () => {
      stopPlayback();
      updateView({ r: togglePart(part) });
      refresh();
    });
  }
  if (view.r === COMMON) content.append(createCommonTunes(band, refresh));
  else {
    const parts = listShown().map((part) => PARTS[part]);
    content.append(createTitleList(band, parts, { refresh, open }));
    if (band.zs.length + band.rt.length + band.songs.length) addCopyButton(content, band);
  }
  return content;

  /** Page d'un set ou d'une chanson : `view.s` dit lequel, ou laquelle, est ouvert. */
  function open(id) {
    updateView({ s: id });
    refresh();
    scrollToTop();
  }
}

/** À côté de « ＋ Ajouter… ». */
function addCopyButton(content, band) {
  const { copy } = render("copy-button").refs;
  copy.addEventListener("click", () => openCopyDialog(band));
  content.querySelector(".title-actions").append(copy);
}

/** « En commun » se voit seul ; les autres s'ajoutent, et il en reste toujours une. */
function togglePart(part) {
  if (part === COMMON) return COMMON;
  const shown = listShown();
  if (!shown.includes(part)) return [...shown, part].join("");
  return shown.length > 1 ? shown.filter((other) => other !== part).join("") : part;
}
