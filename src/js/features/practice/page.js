/** Page d'un titre : ce qu'on a choisi d'y voir, son écoute, et si on le sait. */
import { addOptions, setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { saveData } from "../../bridges/common.js";
import { getLinkIcon } from "../../shared/links.js";
import { describeItems, fitGrids, getItemColor, openLink } from "../../bridges/practice.js";
import { openFreeSheet } from "../../bridges/band.js";
import {
  getMark,
  GRID,
  isPartShown,
  KNOWN,
  LYRICS,
  NOTES,
  SCORES,
  showPart,
  TO_REVIEW,
  toggleMark,
} from "../../services/my-practice.js";
import { createGrids } from "./grids.js";
import { changeSource, listOutsideLinks, listSources, pickSource } from "./listening.js";
import { createLyrics, createSongControls, fitLyrics } from "./lyrics.js";
import { listParts, readMaterial } from "./material.js";
import { createNotes } from "./notes.js";
import { createScores, drawScores } from "./scores.js";
import { getTextSize } from "./settings.js";
import { render } from "./templates.js";

const PART_NAMES = {
  [LYRICS]: "📝 Paroles",
  [GRID]: "🎸 Grille",
  [SCORES]: "🎼 Partitions",
  [NOTES]: "✏️ Notes",
};

/**
 * Remplit la page, déjà à l'écran. `actions` : `{ redraw, listen(source), next, goNext }` ;
 * `next` : nom du titre suivant.
 */
export function fillPage(page, title, actions) {
  const material = readMaterial(title);
  const parts = listParts(material);
  const { content, refs } = render("practice-title");
  setCssVariables(refs.heading, { "--item-color": getItemColor(title.item) });
  refs.title.textContent = title.name;
  setTextOrRemove(refs.detail, describeDetail(title));
  mountMarks(refs, title.key, actions.redraw);
  mountListening(refs, title, material, actions);
  refs.choices.append(...(parts.length > 1 ? parts : []).map(createChoice));
  refs.parts.append(...createParts());
  setTextOrRemove(refs.next, actions.next && `${actions.next} ›`);
  refs.next.addEventListener("click", actions.goNext);
  setCssVariables(page, { "--practice-size": `${getTextSize()}px` });
  page.replaceChildren(content);
  drawPage(page);

  function createChoice(part) {
    const { choice, box, label } = render("practice-choice").refs;
    label.textContent = PART_NAMES[part];
    box.checked = isPartShown(title.key, part);
    box.addEventListener("change", () => {
      showPart(title.key, part, box.checked);
      saveData();
      actions.redraw();
    });
    return choice;
  }

  function createParts() {
    if (!parts.length) return [render("practice-empty").content];
    const shown = parts.filter((part) => isPartShown(title.key, part));
    if (!shown.length) return [render("practice-hidden").content];
    const context = { key: title.key, redraw: actions.redraw, openSheet };
    const isTransposed = material.song && (shown.includes(LYRICS) || shown.includes(GRID));
    const controls = isTransposed ? [createSongControls(material, context)] : [];
    return [...controls, ...shown.flatMap((part) => CREATORS[part](material, context))];
  }

  function openSheet(id) {
    openFreeSheet(id, { isEditing: true, onClose: actions.redraw });
  }
}

const CREATORS = {
  [LYRICS]: createLyrics,
  [GRID]: createGrids,
  [SCORES]: createScores,
  [NOTES]: createNotes,
};

function describeDetail({ item, setlist }) {
  const [{ sub, tag }] = describeItems({ ...setlist, items: [item] });
  return [sub, tag].filter(Boolean).join(" · ");
}

/** Après un changement de largeur aussi. */
export function drawPage(page) {
  drawScores(page);
  fitGrids(page);
  fitLyrics(page);
}

function mountMarks({ known, toReview }, key, redraw) {
  for (const [button, mark] of [
    [known, KNOWN],
    [toReview, TO_REVIEW],
  ]) {
    const isOn = getMark(key) === mark;
    button.classList.toggle("on", isOn);
    button.ariaPressed = String(isOn);
    button.addEventListener("click", () => {
      toggleMark(key, mark);
      saveData();
      redraw();
    });
  }
}

/** « ▶ Écouter » ne se voit que si le lecteur du bas est fermé (page.css). */
async function mountListening({ listen, recording, outside }, title, material, actions) {
  outside.append(...listOutsideLinks(material).map((link) => createOutsideLink(link, title.name)));
  const sources = await listSources(material, title.name);
  const chosen = pickSource(title.key, sources);
  listen.hidden = !chosen;
  listen.addEventListener("click", () => pickSource(title.key, sources).open(false));
  recording.hidden = sources.length < 2;
  if (!chosen) return;
  addOptions(
    recording,
    sources.map(({ id, name }) => ({ value: id, label: name })),
  );
  recording.value = chosen.id;
  recording.addEventListener("change", () => {
    changeSource(title.key, recording.value);
    saveData();
    actions.listen(pickSource(title.key, sources));
  });
}

function createOutsideLink({ u: url, n: name }, title) {
  const { button } = render("practice-link").refs;
  button.textContent = `${getLinkIcon(url)} ${name || title}`;
  button.addEventListener("click", () => openLink(url, name));
  return button;
}
