/** Liste des sets du groupe. */
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { createInstrumentBadges } from "../../../shared/instruments/badges.js";
import {
  followInstruments,
  hasSeveralInstruments,
} from "../../../shared/instruments/instruments.js";
import { saveData, scrollToTop } from "../../../bridges/common.js";
import { openFreeSheet } from "../../../bridges/band.js";
import { categoryLabel, rhythmColor } from "../../../bridges/setlists.js";
import { moveToBin, SET } from "../bin.js";
import { updateView } from "../store.js";
import { createMessage, render } from "../templates.js";
import { describeLongDuration, formatDuration } from "../../../shared/duration/duration.js";
import { openPicker, SETS } from "./picker.js";
import { listWrittenInstruments } from "./tune-instruments.js";
import {
  addSet,
  describePlayedKeys,
  getSetName,
  getSetRhythm,
  hasSheet,
  listSetTitles,
  UNKNOWN,
} from "./sets.js";

const NO_SET =
  "Aucun set. Donne-lui un nom, ajoute les morceaux, la durée, une note, " +
  "et écris sa grille comme sur une feuille.";

export function createSetList(band, refresh) {
  const { content, refs } = render("set-list");
  refs.create.addEventListener("click", () => {
    openSet(addSet(band).id);
    saveData();
    document.querySelector(".band-set-name input")?.focus();
  });
  refs.fromSet.addEventListener("click", () => openPicker(band, { kind: SETS, onClose: refresh }));

  const total = band.zs.reduce((sum, { du: seconds }) => sum + (seconds || 0), 0);
  if (total) refs.duration.textContent = describeLongDuration(total);
  else refs.total.remove();
  const sets = [...band.zs].sort((a, b) => getSetName(band, a).localeCompare(getSetName(band, b)));
  /** Pastilles utiles seulement si quelqu'un joue de plusieurs instruments. */
  const hasBadges = hasSeveralInstruments(listWrittenInstruments(band));
  refs.sets.replaceWith(...(sets.length ? sets.map(createCard) : [createMessage(NO_SET)]));
  return content;

  function openSet(id) {
    updateView({ s: id });
    refresh();
    scrollToTop();
  }

  function createCard(set) {
    const { content: card, refs: parts } = render("band-set");
    const rhythm = getSetRhythm(band, set);
    const titles = listSetTitles(band, set);
    setCssVariables(parts.card, { "--rc": rhythmColor(rhythm) });
    parts.name.textContent = getSetName(band, set);
    setTextOrRemove(parts.titles, titles !== getSetName(band, set) && titles);
    setTextOrRemove(parts.rhythm, rhythm !== UNKNOWN && categoryLabel(rhythm));
    const instruments = followInstruments([set.ins])[0];
    const details = [
      describePlayedKeys(band, set),
      formatDuration(set.du),
      !instruments && set.ins,
    ];
    parts.details.append(details.filter(Boolean).join(" · "));
    if (instruments && hasBadges) parts.instruments.append(createInstrumentBadges(instruments));
    else parts.instruments.remove();
    parts.card.addEventListener("click", ({ target }) => {
      if (!target.closest("button")) openSet(set.id);
    });
    parts.sheet.classList.toggle("sgok", hasSheet(set));
    parts.sheet.addEventListener("click", () => openFreeSheet(set.id, { onClose: refresh }));
    parts.remove.addEventListener("click", () => {
      moveToBin(band, SET, set);
      refresh();
    });
    return card;
  }
}
