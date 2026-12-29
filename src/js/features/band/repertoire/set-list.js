/** Sets du groupe dans son répertoire (title-list.js). */
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { createInstrumentBadges } from "../../../shared/instruments/badges.js";
import {
  followInstruments,
  hasSeveralInstruments,
} from "../../../shared/instruments/instruments.js";
import { saveData } from "../../../bridges/common.js";
import { openFreeSheet } from "../../../bridges/band.js";
import { categoryLabel, rhythmColor } from "../../../bridges/setlists.js";
import { bindListenButton } from "../../../bridges/songs.js";
import { moveToBin, SET } from "../bin.js";
import { render } from "../templates.js";
import { formatDuration } from "../../../shared/duration/duration.js";
import { openPicker, SETS } from "./picker.js";
import { isInReserve } from "./reserve.js";
import { listKeyLabels, NO_DURATION, NO_GRID } from "./title-filters.js";
import { SETS as SET_KIND } from "./title-order.js";
import { listWrittenInstruments } from "./tune-instruments.js";
import {
  addSet,
  describePlayedKeys,
  describeSetItems,
  getSetName,
  getSetRhythm,
  hasSheet,
  listSetTitles,
  UNKNOWN,
} from "./sets.js";

const NO_SET =
  "Aucune suite pour l’instant. Une suite, ce sont des morceaux joués à la file : crée la première " +
  "avec ＋ Ajouter…, ou prends-la dans tes suites.";

export const SET_PART = {
  emptyMessage: NO_SET,
  listActions: (band, page) => [
    { label: "＋ Nouvelle suite", action: () => createSet(band, page) },
    {
      label: "＋ Depuis mes suites",
      action: () => openPicker(band, { kind: SETS, onClose: page.refresh }),
    },
  ],
  listTitles(band, page) {
    /** Pastilles utiles seulement si quelqu'un joue de plusieurs instruments. */
    const hasBadges = hasSeveralInstruments(listWrittenInstruments(band));
    return band.zs.map((set) => ({
      ...describeTitle(band, set),
      createCard: () => createCard(band, set, { page, hasBadges }),
    }));
  },
};

function createSet(band, page) {
  page.open(addSet(band).id);
  saveData();
  document.querySelector(".band-set-name input")?.focus();
}

/** Ce que lisent les filtres (title-filters.js). */
function describeTitle(band, set) {
  const items = describeSetItems(band, set);
  const rhythm = getSetRhythm(band, set);
  const missing = [];
  if (!hasSheet(set) && !items.some(({ item }) => hasSheet(item))) missing.push(NO_GRID);
  if (!set.du) missing.push(NO_DURATION);
  const title = getSetName(band, set);
  return {
    title,
    rhythm,
    missing,
    kind: SET_KIND,
    isInReserve: isInReserve(set),
    text: `${title} ${listSetTitles(band, set)}`,
    rhythms: [rhythm, ...items.map((item) => item.rhythm)].filter((name) => name !== UNKNOWN),
    keys: items.flatMap(({ key }) => listKeyLabels(key)),
    singers: [],
    duration: set.du,
  };
}

function createCard(band, set, { page, hasBadges }) {
  const { refs: parts } = render("band-set");
  const rhythm = getSetRhythm(band, set);
  const titles = listSetTitles(band, set);
  setCssVariables(parts.card, { "--rc": rhythmColor(rhythm) });
  parts.name.textContent = getSetName(band, set);
  setTextOrRemove(parts.titles, titles !== getSetName(band, set) && titles);
  setTextOrRemove(parts.rhythm, rhythm !== UNKNOWN && categoryLabel(rhythm));
  const instruments = followInstruments([set.ins])[0];
  const details = [describePlayedKeys(band, set), formatDuration(set.du), !instruments && set.ins];
  parts.details.append(details.filter(Boolean).join(" · "));
  if (instruments && hasBadges) parts.instruments.append(createInstrumentBadges(instruments));
  else parts.instruments.remove();
  parts.card.addEventListener("click", ({ target }) => {
    if (!target.closest("button")) page.open(set.id);
  });
  const [recording] = set.au || [];
  if (recording) {
    bindListenButton(parts.listen, { url: recording.u, name: getSetName(band, set) });
  } else parts.listen.remove();
  parts.sheet.classList.toggle("sgok", hasSheet(set));
  parts.sheet.addEventListener("click", () => openFreeSheet(set.id, { onClose: page.refresh }));
  parts.remove.addEventListener("click", () => {
    moveToBin(band, SET, set);
    page.refresh();
  });
  return parts.card;
}
