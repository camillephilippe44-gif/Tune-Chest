/** Carte « Ana a modifié sa version » : voir, écouter, mettre à jour ou garder la sienne. */
import { loadTemplates } from "../../shared/dom.js";
import {
  confirmAction,
  countPartsAndBars,
  playTunes,
  redrawTuneList,
  renderScore,
  saveData,
  stopPlayback,
  toast,
} from "../../bridges/common.js";
import { FAVORITE } from "./find-updates.js";
import { getUpdates, removeUpdate, searchUpdates } from "./store.js";
import html from "./updates.html";

const render = loadTemplates(html);

/** Nouvelle version dont la partition est affichée. */
let shownUpdate = null;

/** Cartes à mettre dans la fiche du morceau. */
export function createUpdateCards(tune) {
  setTimeout(searchUpdates, 0);
  const content = new DocumentFragment();
  content.append(...getUpdates(tune).map((update) => createCard(tune, update)));
  return content;
}

const findVersion = (tune, { slot }) => (slot === FAVORITE ? tune : tune.alts?.[slot]);

function getVersionName(tune, { slot }) {
  if (slot === FAVORITE) return tune.vlbl || "Ma version";
  return tune.alts?.[slot]?.lbl || "Version";
}

function createCard(tune, update) {
  const { content, refs } = render("update");
  refs.friend.textContent = update.friend;
  refs.version.textContent = `(« ${getVersionName(tune, update)} »)`;
  if (update === shownUpdate) showPreview(refs, update);
  else [refs.preview, refs.play].forEach((element) => element.remove());

  refs.show.addEventListener("click", () => togglePreview(update));
  refs.play.addEventListener("click", () => playTunes([update.abc]));
  refs.accept.addEventListener("click", () => acceptUpdate(tune, update));
  refs.refuse.addEventListener("click", () => refuseUpdate(tune, update));
  return content;
}

function showPreview(refs, update) {
  refs.show.textContent = "▴ Masquer";
  const bars = update.bars ? ` · ${update.bars} mes.` : "";
  refs.details.textContent = `${update.key || ""}${bars}`;
  // La partition se dessine une fois la carte dans la page.
  setTimeout(() => renderScore(refs.score, update.abc), 0);
}

function togglePreview(update) {
  shownUpdate = update === shownUpdate ? null : update;
  stopPlayback();
  redrawTuneList();
}

async function acceptUpdate(tune, update) {
  const version = findVersion(tune, update);
  if (!version) return;
  const name = getVersionName(tune, update);
  const question = `Remplacer « ${name} » par la nouvelle version de ${update.friend} ?`;
  if (!(await confirmAction(question))) return;
  stopPlayback();
  const counts = countPartsAndBars(update.abc);
  version.abc = update.abc;
  version.key = update.key || version.key;
  version.bars = counts.bars || update.bars || version.bars;
  version.parts = counts.parts || update.parts || version.parts;
  version.fa = update.notes;
  delete version.fs;
  closeUpdate(tune, update);
  toast("🔄 Version mise à jour", `${update.friend} · ${tune.title}`);
}

function refuseUpdate(tune, update) {
  const version = findVersion(tune, update);
  if (!version) return;
  version.fs = update.notes;
  closeUpdate(tune, update);
}

function closeUpdate(tune, update) {
  removeUpdate(tune, update);
  shownUpdate = null;
  saveData();
  redrawTuneList();
}
