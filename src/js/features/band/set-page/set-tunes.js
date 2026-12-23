/** Morceaux d'un set : ordre, rythme et tonalités. */
import { addOptions, setCssVariables } from "../../../shared/dom.js";
import { listRhythms, saveData, translate } from "../../../shared/legacy.js";
import { categoryLabel, rhythmColor } from "../../../shared/legacy-setlists.js";
import { openFullScore } from "../../../shared/legacy-sharing.js";
import { shortenKeys, splitKeys } from "../repertoire/keys.js";
import { describeSetItems, UNKNOWN } from "../repertoire/sets.js";
import { render } from "../templates.js";

export const createSetTunes = (page) =>
  describeSetItems(page.band, page.set).map((entry, index) => createSetTune(page, entry, index));

function createSetTune(page, entry, index) {
  const { content, refs } = render("set-tune");
  setCssVariables(refs.row, { "--rc": rhythmColor(entry.rhythm || UNKNOWN) });
  refs.title.textContent = entry.title;
  if (entry.tune?.abc) {
    refs.title.title = "Voir la partition";
    refs.title.addEventListener("click", () => openFullScore(entry.tune.id));
  } else refs.title.disabled = true;

  refs.up.disabled = !index;
  refs.up.addEventListener("click", () => {
    const { it: items } = page.getSet();
    [items[index - 1], items[index]] = [items[index], items[index - 1]];
    page.redraw();
  });
  refs.remove.addEventListener("click", () => {
    page.getSet().it.splice(index, 1);
    page.redraw();
  });
  mountRhythm(refs, page, entry);
  mountKeys(refs, page, entry);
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
function mountKeys({ keys, addKey }, page, { item, ownKey }) {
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
    saveData();
  }
}
