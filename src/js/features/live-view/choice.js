/** Cocher ce que je vois d'un titre pendant le Live, et n'en garder qu'une partie si je veux. */
import {
  getSongParts,
  openFreeSheet,
  openMySheet,
  readMaterial,
  saveData,
  translate,
} from "../../bridges/live-view.js";
import {
  forgetOwnParts,
  getPieces,
  hasOwnParts,
  isPartInLive,
  showInLive,
} from "../../services/my-live.js";
import { forgetOwnHead, hasOwnHead } from "../../services/my-heads.js";
import { FREE_GRID, FREE_SCORE, GRID, SCORES } from "../../services/my-practice.js";
import { findMySheet, moveOldSheet } from "../../services/my-scores.js";
import { openDialog } from "../../shared/dom.js";
import { createHeadKinds } from "./heads.js";
import { getPartName, ORDER, readTitle } from "./parts.js";
import { openPieces } from "./pieces-window.js";
import { listGridSources, listScoreSources } from "./sources.js";
import { render } from "./templates.js";

const MY_SHEETS = [FREE_SCORE, FREE_GRID];
const PIECE_SOURCES = { [GRID]: listGridSources, [SCORES]: listScoreSources };

/** `title` : `{ item, setlist, name }`. */
export function createChoice(title, onChange = () => {}) {
  const { refs } = render("live-choice");
  refs.reset.addEventListener("click", () => {
    const { key } = readTitle(title);
    forgetOwnParts(key);
    forgetOwnHead(key);
    save();
  });
  draw();
  return refs.choice;

  function save() {
    saveData();
    draw();
    onChange();
  }

  function draw() {
    const described = readTitle(title);
    const { available, key } = described;
    const { ownTuneId } = described.material;
    // La grille d'un de mes morceaux s'écrit sur le morceau : pas de deuxième grille à côté.
    const writable = [FREE_SCORE, ownTuneId ? GRID : FREE_GRID];
    const parts = ORDER.filter((part) => writable.includes(part) || available.includes(part));
    refs.parts.replaceChildren(...parts.map((part) => createPart(part, described)));
    refs.heads.replaceChildren(...createHeadKinds(showReset, described));
    showReset();

    function showReset() {
      refs.reset.hidden = !hasOwnParts(key) && !hasOwnHead(key);
    }
  }

  function createPart(part, described) {
    const { key, kind, shown, available } = described;
    const { content, refs: row } = render("live-choice-part");
    const isAvailable = available.includes(part);
    row.name.textContent = getPartName(kind, part);
    row.box.checked = shown.includes(part);
    row.box.disabled = !isAvailable;
    row.box.addEventListener("change", () => {
      keepShown(described);
      showInLive(key, kind, part, row.box.checked);
      save();
    });
    const { ownTuneId, tunes } = described.material;
    if (MY_SHEETS.includes(part)) mountWriting(row.action, part, described);
    else if (part === GRID && !isAvailable) mountTuneGrid(row.action, described, "＋ Écrire");
    else {
      if (part === GRID && ownTuneId && tunes[0].sheet) {
        const { edit } = render("live-choice-edit").refs;
        row.action.after(edit);
        mountTuneGrid(edit, described, "✏️");
      }
      mountPieces(row.action, part, described);
    }
    return content;
  }

  /** Premier choix : on part de ce qui est vraiment à l'écran. */
  function keepShown({ key, kind, available, shown }) {
    if (hasOwnParts(key)) return;
    for (const part of available) showInLive(key, kind, part, shown.includes(part));
  }

  function mountTuneGrid(button, { material: { ownTuneId } }, label) {
    button.textContent = label;
    button.addEventListener("click", () => {
      openFreeSheet(String(ownTuneId), { isEditing: true, onClose: () => showWritten(GRID) });
    });
  }

  /** Ce que je viens d'écrire se voit dans le Live. */
  function showWritten(part) {
    const { key, kind, available } = readTitle(title);
    if (available.includes(part) && !isPartInLive(key, kind, part)) {
      showInLive(key, kind, part, true);
    }
    save();
  }

  function mountWriting(button, part, { key, material: { sheetsKey } }) {
    const place = { key, sheetsKey };
    button.textContent = findMySheet(place, part) ? "✏️ Modifier" : "＋ Écrire";
    button.addEventListener("click", () => {
      moveOldSheet(place, part);
      openMySheet(sheetsKey, part, {
        title: title.name,
        isEditing: true,
        onClose: () => showWritten(part),
      });
    });
  }

  /** Bouton pour ne garder qu'une partie, dès qu'il y a plusieurs lignes. */
  function mountPieces(button, part, { key, material, shown }) {
    const listSources = PIECE_SOURCES[part];
    const sources = listSources?.(material) || [];
    const names = sources.flatMap((source) => source.names);
    if (!shown.includes(part) || names.length < 2) {
      button.remove();
      return;
    }
    const count = getPieces(key, part).filter((name) => names.includes(name)).length;
    button.textContent = count
      ? `${translate("Une partie")} (${count} / ${names.length})`
      : translate("Tout");
    button.ariaLabel = translate("Choisir une partie");
    button.addEventListener("click", () => openPieces({ key, part, sources, onClose: save }));
  }
}

export function openChoice(title, onChange) {
  const { refs } = render("live-choice-window");
  const close = openDialog(refs.dialog, onChange);
  refs.choice.replaceWith(createChoice(title));
  mountSongControls(refs.controls, title);
  refs.close.addEventListener("click", close);
}

/** Accords, tonalité et capo d'une chanson : sur scène, on les lit sans pouvoir les changer. */
function mountSongControls(holder, title) {
  const { song } = readMaterial(title);
  const draw = () => holder.replaceChildren(getSongParts().createControls(song, draw) || "");
  if (song) draw();
}
