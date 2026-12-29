/** Page d'un set : tout se modifie sur place, et s'enregistre au fur et à mesure. */
import { addOptions, setCssVariables } from "../../../shared/dom.js";
import { createDurationField } from "../../../shared/duration/duration-field.js";
import { createRandomId } from "../../../shared/ids.js";
import { listRhythms, saveData, scrollToTop, translate } from "../../../bridges/common.js";
import { practiseTitles } from "../../../bridges/practice.js";
import { categoryLabel, rhythmColor } from "../../../bridges/setlists.js";
import { openActionSheet } from "../../../bridges/songs.js";
import { copyData } from "../../../shared/lists.js";
import { formatDuration } from "../../../shared/duration/duration.js";
import { findShownSheet } from "../../../bridges/band.js";
import { getMySet } from "../../../services/my-sets.js";
import { countLinks, mountPageParts, summarizeNote } from "../folds/page-parts.js";
import { moveToBin, SET } from "../bin.js";
import { toSetTitle } from "../practice/practice-page.js";
import { openPicker } from "../repertoire/picker.js";
import { bindReserve } from "../repertoire/reserve.js";
import {
  getSetName,
  getSetRhythm,
  isEmptySet,
  listSetTitles,
  MEDLEY,
  toSetItem,
  UNKNOWN,
} from "../repertoire/sets.js";
import { changeSetTunes } from "../repertoire/tune-instruments.js";
import { updateView } from "../store.js";
import { render } from "../templates.js";
import { hasFreeText, mountPlayers } from "./players.js";
import { mountPersonal } from "./personal.js";
import { mountRecordings } from "./recordings.js";
import { createSetTunes } from "./set-tunes.js";
import { mountSheets } from "./sheets.js";
import { drawOpenings } from "./tune-opening.js";

const NO_SET = null;

export function createSetPage(band, set, refresh) {
  const { content, refs } = render("set-page");
  const page = {
    band,
    set,
    /** Le set tel qu'il est enregistré : la synchro a pu le remplacer depuis l'affichage. */
    getSet: () => band.zs.find(({ id }) => id === set.id),
    change,
    redraw,
  };

  setCssVariables(refs.main, { "--rc": rhythmColor(getSetRhythm(band, set)) });
  refs.back.addEventListener("click", goBack);
  refs.options.addEventListener("click", () => openOptions());
  refs.practise.addEventListener("click", practise);
  refs.name.value = set.name || "";
  refs.name.placeholder = listSetTitles(band, set) || translate("Nom de la suite");
  saveOnInput(refs.name, "name", (text) => text.trim());
  refs.tunes.append(...createSetTunes(page));
  mountTuneAdding();
  mountDetails();
  mountSheets(refs, page);
  mountRecordings(refs, page);
  mountPersonal(refs, page);
  refs.notes.value = set.nt || "";
  saveOnInput(refs.notes, "nt", (text) => (text.trim() ? text : ""));
  mountPageParts(content, {
    d: [set.rh && categoryLabel(set.rh), formatDuration(set.du)].filter(Boolean).join(" · "),
    g: findShownSheet(set.id) ? "" : translate("à écrire"),
    r: countLinks(set.au),
    m: summarizeNote(getMySet(set.id).nt),
    n: summarizeNote(set.nt),
  });
  return content;

  /** Change un champ du set ; un champ vide est retiré. */
  function change(name, value) {
    const current = page.getSet();
    if (!current) return;
    if (value) current[name] = value;
    else delete current[name];
    saveData();
  }

  function saveOnInput(input, name, clean) {
    input.addEventListener("input", () => change(name, clean(input.value)));
  }

  function practise() {
    const { item, name } = toSetTitle(band, page.getSet());
    practiseTitles(name, [item], { onClose: redraw });
  }

  function redraw() {
    const position = window.scrollY;
    saveData();
    refresh();
    drawOpenings();
    window.scrollTo(0, position);
  }

  function goBack() {
    const current = page.getSet();
    if (current && isEmptySet(current)) {
      band.zs = band.zs.filter((other) => other !== current);
      saveData();
    }
    openSet(NO_SET);
  }

  function openSet(id) {
    updateView({ s: id });
    refresh();
    scrollToTop();
  }

  function openOptions() {
    openActionSheet(getSetName(band, set), [
      { label: "⧉ Dupliquer la suite", action: duplicate },
      {
        label: "🗑 Supprimer la suite",
        action: () => {
          updateView({ s: NO_SET });
          const current = page.getSet();
          if (current) moveToBin(band, SET, current);
          refresh();
        },
      },
    ]);
  }

  function duplicate() {
    const copy = { ...copyData(page.getSet()), id: createRandomId("gz") };
    copy.name = `${getSetName(band, copy)} (2)`;
    band.zs.push(copy);
    saveData();
    openSet(copy.id);
  }

  function mountTuneAdding() {
    const add = () => {
      const title = refs.newTitle.value.trim();
      if (!title) {
        refs.newTitle.focus();
        return;
      }
      const current = page.getSet();
      changeSetTunes(current, () => current.it.push({ id: createRandomId("zi"), ti: title }));
      redraw();
      document.querySelector(".band-new-title")?.focus();
    };
    refs.addTitle.addEventListener("click", add);
    refs.newTitle.addEventListener("keydown", (event) => {
      if (event.key === "Enter") add();
    });
    refs.choose.addEventListener("click", () => {
      const onTunes = (tunes) => {
        const current = page.getSet();
        changeSetTunes(current, () => current.it.push(...tunes.map(toSetItem)));
      };
      openPicker(band, { onTunes, onClose: refresh });
    });
  }

  function mountInstruments() {
    if (!hasFreeText(set)) {
      refs.freeInstruments.remove();
      mountPlayers(refs, page);
      return;
    }
    refs.playersField.remove();
    refs.instruments.value = set.ins;
    saveOnInput(refs.instruments, "ins", (text) => text.trim());
    refs.instruments.addEventListener("change", redraw);
  }

  function mountDetails() {
    const automatic = getSetRhythm(band, { ...set, rh: "" });
    if (automatic !== UNKNOWN) refs.automatic.textContent = `Auto : ${categoryLabel(automatic)}`;
    const rhythms = [...listRhythms(), MEDLEY];
    addOptions(
      refs.rhythm,
      rhythms.map((value) => ({ value, label: categoryLabel(value) })),
    );
    refs.rhythm.value = set.rh || "";
    refs.rhythm.addEventListener("change", () => {
      change("rh", refs.rhythm.value);
      redraw();
    });
    refs.duration.replaceWith(
      createDurationField(set.du, { onInput: (seconds) => change("du", seconds) }),
    );
    bindReserve(refs.reserve, set, change);
    mountInstruments();
  }
}
