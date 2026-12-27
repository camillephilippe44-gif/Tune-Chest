/** Fenêtre « Répertoire du groupe » : sets, morceaux et chansons à ajouter à une setlist. */
import { openDialog, setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { normalizeTitle, saveData } from "../../../bridges/common.js";
import { getItemColor, rhythmColor } from "../../../bridges/setlists.js";
import { createRandomId } from "../../../shared/ids.js";
import { mountChoice } from "../choice.js";
import { getSetName, getSetRhythm, listSetTitles, UNKNOWN } from "../repertoire/sets.js";
import { createMessage, render } from "../templates.js";

const SETS = "z";
const TUNES = "m";
const SONGS = "c";
const LISTS = { [SETS]: listSets, [TUNES]: listTunes, [SONGS]: listSongs };

/** `edited` : la setlist ou la proposition qui reçoit les titres. */
export function openRepertoirePicker(band, edited, onClose) {
  const { refs } = render("repertoire-picker");
  const close = openDialog(refs.dialog, onClose);
  let kind = [SETS, SONGS, TUNES].find((name) => LISTS[name](band).length) || SETS;
  mountChoice(refs.kinds, kind, (newKind) => {
    kind = newKind;
    draw();
  });
  refs.search.addEventListener("input", draw);
  refs.close.addEventListener("click", close);
  refs.done.addEventListener("click", close);
  draw();

  function draw() {
    const text = normalizeTitle(refs.search.value);
    const choices = LISTS[kind](band)
      .filter(({ title, details }) => normalizeTitle(`${title} ${details || ""}`).includes(text))
      .sort((a, b) => a.title.localeCompare(b.title));
    refs.choices.replaceChildren(...choices.map(createChoice));
    if (!choices.length) refs.choices.append(createMessage("Rien à afficher ici."));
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

const isSameTitle = (a, b) =>
  a.k === b.k && ["z", "tid", "sid"].every((name) => a[name] === b[name]);

function listSets(band) {
  return band.zs.map((set) => {
    const title = getSetName(band, set);
    const titles = listSetTitles(band, set);
    return {
      title,
      details: titles === title ? "" : titles,
      color: rhythmColor(getSetRhythm(band, set)),
      item: { k: SETS, z: set.id, n: title },
    };
  });
}

function listTunes(band) {
  return band.rt.map(({ id, title, rhythm, key }) => ({
    title,
    details: [rhythm !== UNKNOWN && rhythm, key].filter(Boolean).join(" · "),
    color: rhythmColor(rhythm),
    item: { k: TUNES, tid: id, n: title },
  }));
}

function listSongs(band) {
  return band.songs.map(({ id, title, sub = "", ty, r }) => {
    const item = { k: SONGS, sid: id, title, sub };
    if (ty) Object.assign(item, { ty, r });
    return { title, details: sub, color: getItemColor(item), item };
  });
}
