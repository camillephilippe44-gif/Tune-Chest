/** Morceaux d'un set : ordre, rythme et tonalités. */
import { addOptions, setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { listRhythms, saveData, translate } from "../../../bridges/common.js";
import { categoryLabel, rhythmColor } from "../../../bridges/setlists.js";
import { mountTunePanel } from "../../../shared/tune-panel/tune-panel.js";
import { getUsedCapo } from "../my-instruments.js";
import { lowerKeys, shortenKeys, splitKeys } from "../repertoire/keys.js";
import { describeSetItems, UNKNOWN } from "../repertoire/sets.js";
import { changeSetTunes } from "../repertoire/tune-instruments.js";
import { render } from "../templates.js";
import { createTunePlayers } from "./players.js";
import { mountTuneSheet } from "./sheets.js";
import { createTuneOpening } from "./tune-opening.js";
import { openTuneOptions, replaceTune } from "./tune-options.js";

export const createSetTunes = (page) =>
  describeSetItems(page.band, page.set).map((entry, index) => createSetTune(page, entry, index));

function createSetTune(page, entry, index) {
  const { content, refs } = render("set-tune");
  setCssVariables(refs.row, { "--rc": rhythmColor(entry.rhythm || UNKNOWN) });
  refs.title.textContent = entry.title;
  const opening = createTuneOpening(page, entry);
  refs.line.after(opening.element);
  mountTunePanel({
    triggers: [refs.open, opening.score].filter(Boolean),
    anchor: refs.line,
    key: `${page.set.id}/${entry.item.id}`,
    tuneId: entry.tune?.id,
    title: entry.title,
    onChange: page.redraw,
    onSearch: () => replaceTune(page, entry),
    onToggle(isOpen) {
      refs.arrow.textContent = isOpen ? "▴" : "▾";
      opening.element.hidden = isOpen;
    },
  });
  refs.edit.addEventListener("click", () => openTuneOptions(page, entry));
  refs.up.disabled = !index;
  refs.up.addEventListener("click", () => {
    const set = page.getSet();
    const { it: items } = set;
    changeSetTunes(set, () => {
      [items[index - 1], items[index]] = [items[index], items[index - 1]];
    });
    page.redraw();
  });
  refs.remove.addEventListener("click", () => {
    const set = page.getSet();
    changeSetTunes(set, () => set.it.splice(index, 1));
    page.redraw();
  });
  mountTuneSheet(refs, page, entry);
  mountRhythm(refs, page, entry);
  mountKeys(refs, page, entry);
  refs.players.append(...createTunePlayers(page, index));
  return content;
}

const findItem = (page, id) => page.getSet()?.it.find((item) => item.id === id);

/** Rythme de la partition, ou à choisir pour un morceau sans partition. */
function mountRhythm({ rhythm, rhythmChoice }, page, { item, ownRhythm }) {
  if (ownRhythm) {
    rhythm.textContent = categoryLabel(ownRhythm);
    rhythmChoice.remove();
    return;
  }
  rhythm.remove();
  addOptions(
    rhythmChoice,
    listRhythms().map((value) => ({ value, label: categoryLabel(value) })),
  );
  rhythmChoice.value = item.rh || "";
  rhythmChoice.classList.toggle("mut", !item.rh);
  rhythmChoice.addEventListener("change", () => {
    const current = findItem(page, item.id);
    if (!current) return;
    if (rhythmChoice.value) current.rh = rhythmChoice.value;
    else delete current.rh;
    forgetChosenRhythm(page);
    page.redraw();
  });
}

/** Quand tous les morceaux ont leur rythme, celui du set redevient automatique. */
function forgetChosenRhythm({ band, getSet }) {
  const set = getSet();
  if (describeSetItems(band, set).every(({ rhythm }) => rhythm)) delete set.rh;
}

/** Une case par tonalité ; gardées ensemble dans `key`, comme « D / Bm ». */
function mountKeys({ keys, addKey, ownKey: playedKey }, page, { item, ownKey, key: heardKey }) {
  const capo = getUsedCapo(page.band, page.set.id, item.id);
  setTextOrRemove(playedKey, capo && heardKey && `Capo ${capo} : ${lowerKeys(heardKey, capo)}`);
  const written = splitKeys(item.key);
  const placeholder = shortenKeys(ownKey) || translate("Ton.");
  keys.append(...(written.length ? written : [""]).map((key) => createKeyInput(key, placeholder)));
  addKey.addEventListener("click", () => {
    const position = keys.querySelectorAll("input").length + 1;
    keys.append(createKeyInput("", `${translate("Ton.")} ${position}`));
    keys.lastElementChild.focus();
  });

  function createKeyInput(key, hint) {
    const { content, refs } = render("set-key");
    refs.key.value = key;
    refs.key.placeholder = hint;
    refs.key.addEventListener("change", saveKeys);
    return content;
  }

  function saveKeys() {
    const current = findItem(page, item.id);
    if (!current) return;
    const typed = [...keys.querySelectorAll("input")].map(({ value }) => value.trim());
    // Une deuxième tonalité seule : la première est celle de la partition.
    if (!typed[0] && typed.some(Boolean) && ownKey) typed[0] = shortenKeys(ownKey);
    const text = typed.filter(Boolean).join(" / ");
    if (text) current.key = text;
    else delete current.key;
    if (capo) page.redraw();
    else saveData();
  }
}
