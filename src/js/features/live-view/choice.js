/** Cocher ce que je vois d'un titre pendant le Live, et n'en garder qu'une partie si je veux. */
import {
  getSongParts,
  openMyScore,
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
import { FREE_SCORE, GRID, SCORES } from "../../services/my-practice.js";
import { getMyScore } from "../../services/my-scores.js";
import { openDialog } from "../../shared/dom.js";
import { getPartName, ORDER, readTitle } from "./parts.js";
import { openPieces } from "./pieces-window.js";
import { listGridSources, listScoreSources } from "./sources.js";
import { render } from "./templates.js";

const PIECE_SOURCES = { [GRID]: listGridSources, [SCORES]: listScoreSources };

/** `title` : `{ item, setlist, name }`. */
export function createChoice(title, onChange = () => {}) {
  const { refs } = render("live-choice");
  refs.reset.addEventListener("click", () => {
    forgetOwnParts(readTitle(title).key);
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
    const parts = ORDER.filter((part) => part === FREE_SCORE || available.includes(part));
    refs.parts.replaceChildren(...parts.map((part) => createPart(part, described)));
    refs.reset.hidden = !hasOwnParts(key);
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
    if (part === FREE_SCORE) mountWriting(row.action, described);
    else mountPieces(row.action, part, described);
    return content;
  }

  /** Premier choix : on part de ce qui est vraiment à l'écran. */
  function keepShown({ key, kind, available, shown }) {
    if (hasOwnParts(key)) return;
    for (const part of available) showInLive(key, kind, part, shown.includes(part));
  }

  function mountWriting(button, { key, kind }) {
    button.textContent = getMyScore(key) ? "✏️ Modifier" : "＋ Écrire";
    button.addEventListener("click", () => {
      openMyScore(key, {
        title: title.name,
        isEditing: true,
        onClose() {
          if (getMyScore(key) && !isPartInLive(key, kind, FREE_SCORE)) {
            showInLive(key, kind, FREE_SCORE, true);
          }
          save();
        },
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
