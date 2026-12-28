/** Page d'un set : tout se modifie sur place, et s'enregistre au fur et à mesure. */
import { getMyCapo } from "../../../services/my-sets.js";
import { addOptions, setCssVariables } from "../../../shared/dom.js";
import { createRandomId } from "../../../shared/ids.js";
import { listRhythms, saveData, scrollToTop, translate } from "../../../bridges/common.js";
import { createSheetPreview, openFreeSheet } from "../../../bridges/band.js";
import { categoryLabel, rhythmColor } from "../../../bridges/setlists.js";
import { getSetCapoShift } from "../../../bridges/sheet.js";
import { openActionSheet } from "../../../bridges/songs.js";
import { copyData } from "../../../shared/lists.js";
import { moveToBin, SET } from "../bin.js";
import { padSeconds, toMinutes, toSeconds } from "../repertoire/keys.js";
import { openPicker } from "../repertoire/picker.js";
import {
  describeSetItems,
  getSetName,
  getSetRhythm,
  hasSheet,
  isEmptySet,
  listSetTitles,
  MEDLEY,
  toSetItem,
  UNKNOWN,
} from "../repertoire/sets.js";
import { updateView } from "../store.js";
import { render } from "../templates.js";
import { mountPersonal } from "./personal.js";
import { mountRecordings } from "./recordings.js";
import { createSetTunes } from "./set-tunes.js";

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
  refs.name.value = set.name || "";
  refs.name.placeholder = listSetTitles(band, set) || translate("Nom du set");
  saveOnInput(refs.name, "name", (text) => text.trim());
  refs.tunes.append(...createSetTunes(page));
  mountTuneAdding();
  mountDetails();
  mountSheet();
  mountRecordings(refs, page);
  mountPersonal(refs, page);
  refs.notes.value = set.nt || "";
  saveOnInput(refs.notes, "nt", (text) => (text.trim() ? text : ""));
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

  function redraw() {
    const position = window.scrollY;
    saveData();
    refresh();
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
      { label: "⧉ Dupliquer le set", action: duplicate },
      {
        label: "🗑 Supprimer le set",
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
      page.getSet().it.push({ id: createRandomId("zi"), ti: title });
      redraw();
      document.querySelector(".band-new-title")?.focus();
    };
    refs.addTitle.addEventListener("click", add);
    refs.newTitle.addEventListener("keydown", (event) => {
      if (event.key === "Enter") add();
    });
    refs.choose.addEventListener("click", () => {
      const onTunes = (tunes) => page.getSet().it.push(...tunes.map(toSetItem));
      openPicker(band, { onTunes, onClose: refresh });
    });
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
    if (set.du) {
      refs.minutes.value = toMinutes(set.du);
      refs.seconds.value = padSeconds(set.du);
    }
    for (const input of [refs.minutes, refs.seconds]) {
      input.addEventListener("input", () =>
        change("du", toSeconds(refs.minutes.value, refs.seconds.value)),
      );
    }
    refs.instruments.value = set.ins || "";
    saveOnInput(refs.instruments, "ins", (text) => text.trim());
  }

  /** Les accords suivent mon capo. */
  function getSheetShift() {
    return getSetCapoShift(getMyCapo(set.id), describeSetItems(band, set)[0]?.key);
  }

  function mountSheet() {
    const isWritten = hasSheet(set);
    for (const part of isWritten ? [refs.writeSheet] : [refs.editSheet, refs.sheet]) part.remove();
    for (const button of [refs.writeSheet, refs.editSheet]) {
      button.addEventListener("click", () => openFreeSheet(set.id, true));
    }
    if (!isWritten) return;
    refs.sheet.append(createSheetPreview(set.g, getSheetShift()));
    refs.sheet.addEventListener("click", () => openFreeSheet(set.id));
    refs.sheet.addEventListener("keydown", (event) => {
      if (event.key === "Enter") openFreeSheet(set.id);
    });
  }
}
