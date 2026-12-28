/** Fenêtre « Répertoire du groupe » : sets, morceaux et chansons à ajouter à une setlist. */
import { openDialog, setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { compareRhythms, normalizeTitle, saveData } from "../../../bridges/common.js";
import { categoryLabel, getItemColor, rhythmColor } from "../../../bridges/setlists.js";
import { createRandomId } from "../../../shared/ids.js";
import { getSetName, getSetRhythm, listSetTitles, UNKNOWN } from "../repertoire/sets.js";
import { updateView, view } from "../store.js";
import { createMessage, render } from "../templates.js";

const SETS = "z";
const TUNES = "m";
const SONGS = "c";
const LISTS = { [SETS]: listSets, [TUNES]: listTunes, [SONGS]: listSongs };

/**
 * Rangs des titres : par nom, par rythme ou par type. Chaque groupe a un titre, sauf par nom.
 */
const ORDERS = {
  n: { getGroup: () => "" },
  r: { getGroup: ({ rhythm }) => rhythm, compare: compareRhythmGroups },
  t: { getGroup: ({ item }) => item.k, compare: compareKinds },
};
const LABELS = { [SETS]: "Sets", [SONGS]: "Chansons", [TUNES]: "Morceaux" };
const KIND_ORDER = [SETS, SONGS, TUNES];

/** `edited` : la setlist ou la proposition qui reçoit les titres. */
export function openRepertoirePicker(band, edited, onClose) {
  const { refs } = render("repertoire-picker");
  const close = openDialog(refs.dialog, onClose);
  const shownKinds = new Set(view.pk || [SETS, SONGS]);
  if (![...shownKinds].some((kind) => LISTS[kind](band).length)) shownKinds.add(TUNES);
  refs.order.value = view.po in ORDERS ? view.po : "n";
  refs.order.addEventListener("change", () => {
    updateView({ po: refs.order.value });
    draw();
  });
  for (const button of refs.kinds.querySelectorAll("[data-kind]")) mountKind(button);
  refs.search.addEventListener("input", draw);
  refs.close.addEventListener("click", close);
  refs.done.addEventListener("click", close);
  draw();

  /** Plusieurs natures peuvent se voir ensemble ; il en reste toujours une. */
  function mountKind(button) {
    const { kind } = button.dataset;
    const show = () => {
      button.classList.toggle("on", shownKinds.has(kind));
      button.ariaPressed = String(shownKinds.has(kind));
    };
    button.addEventListener("click", () => {
      if (!shownKinds.has(kind)) shownKinds.add(kind);
      else if (shownKinds.size > 1) shownKinds.delete(kind);
      updateView({ pk: [...shownKinds] });
      show();
      draw();
    });
    show();
  }

  function draw() {
    const text = normalizeTitle(refs.search.value);
    const choices = [...shownKinds]
      .flatMap((kind) => LISTS[kind](band))
      .filter(({ title, details }) => normalizeTitle(`${title} ${details || ""}`).includes(text));
    refs.choices.replaceChildren(...sortChoices(choices, refs.order.value).map(createRow));
    if (!choices.length) refs.choices.append(createMessage("Rien à afficher ici."));
  }

  function createRow(row) {
    if (row.item) return createChoice(row);
    const { content, refs: heading } = render("repertoire-heading");
    heading.title.textContent = LABELS[row.group] || describeRhythm(row.group);
    return content;
  }

  function createChoice({ title, details, color, item }) {
    const { content, refs: row } = render("found-tune");
    const isPresent = edited.items.some((other) => isSameTitle(other, item));
    setCssVariables(row.card, { "--rc": color });
    row.title.textContent = title;
    setTextOrRemove(row.details, details);
    if (isPresent) {
      row.present.textContent = "✓ dans la setlist";
      row.add.remove();
    } else row.present.remove();
    row.add.addEventListener("click", () => {
      edited.items.push({ ...item, uid: createRandomId("x") });
      saveData();
      draw();
    });
    return content;
  }
}

/** Titres triés, avec `{ group }` avant chaque groupe. */
function sortChoices(choices, order) {
  const { getGroup, compare = () => 0 } = ORDERS[order];
  const sorted = choices
    .map((choice) => ({ choice, group: getGroup(choice), name: normalizeTitle(choice.title) }))
    .sort((a, b) => compare(a.group, b.group) || a.name.localeCompare(b.name));
  return sorted.flatMap(({ choice, group }, index) =>
    group && group !== sorted[index - 1]?.group ? [{ group }, choice] : [choice],
  );
}

function compareKinds(a, b) {
  return KIND_ORDER.indexOf(a) - KIND_ORDER.indexOf(b);
}
/** Les rythmes, puis les chansons, puis ce qui n'a pas de rythme connu. */
function compareRhythmGroups(a, b) {
  const rank = (group) => [SONGS, UNKNOWN].indexOf(group);
  return rank(a) - rank(b) || compareRhythms(a, b);
}
const describeRhythm = (rhythm) => {
  const label = categoryLabel(rhythm);
  return label[0].toUpperCase() + label.slice(1);
};

const isSameTitle = (a, b) =>
  a.k === b.k && ["z", "tid", "sid"].every((name) => a[name] === b[name]);

function listSets(band) {
  return band.zs.map((set) => {
    const title = getSetName(band, set);
    const titles = listSetTitles(band, set);
    const rhythm = getSetRhythm(band, set);
    return {
      title,
      rhythm,
      details: titles === title ? "" : titles,
      color: rhythmColor(rhythm),
      item: { k: SETS, z: set.id, n: title },
    };
  });
}

function listTunes(band) {
  return band.rt.map(({ id, title, rhythm, key }) => ({
    title,
    rhythm: rhythm || UNKNOWN,
    details: [rhythm !== UNKNOWN && rhythm, key].filter(Boolean).join(" · "),
    color: rhythmColor(rhythm),
    item: { k: TUNES, tid: id, n: title },
  }));
}

function listSongs(band) {
  return band.songs.map(({ id, title, sub = "", ty, r }) => {
    const item = { k: SONGS, sid: id, title, sub };
    if (ty) Object.assign(item, { ty, r });
    return { title, rhythm: r || SONGS, details: sub, color: getItemColor(item), item };
  });
}
