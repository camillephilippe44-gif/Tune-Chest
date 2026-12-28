/** Fenêtre « Paroles / texte » : écrire les paroles, les mettre en forme, y poser les accords. */
import { setCssVariables } from "../../../shared/dom.js";
import { askText, confirmAction, notify, saveData, translate } from "../../../bridges/common.js";
import { createCapoControls } from "../chord-controls.js";
import { updateInSetlists } from "../library.js";
import { fitLines, listFittedLines } from "../fit-lines.js";
import { createLyrics } from "../lyrics-view.js";
import { storeChordsInText } from "../lyrics-model.js";
import { countChords } from "../song-text.js";
import { render } from "../templates.js";
import { getShift, toReal, transposeLyrics } from "../transposition.js";
import { canUseCapo, getCapo } from "../capo-use.js";
import { getCapoFret } from "../view-settings.js";
import { closeChordPicker, openChordPicker } from "./chord-picker.js";
import { bindFormatBar } from "./format-bar.js";
import { readLyricsFile } from "./import-text.js";
import { followKeyboard } from "./keyboard-space.js";
import { LyricsDocument } from "./lyrics-document.js";
import { TextArea } from "./text-area.js";
import { findWord } from "./word-chords.js";

const PLACEHOLDER =
  "Colle ici les paroles. Accords : sur la ligne au-dessus des mots, ou dans le texte entre crochets," +
  " ex. [Am]Quand je [G]pars. Titre de partie : ## Refrain";
const PREVIEW_SIZES = { smallest: 11, largest: 18 };
let closeCurrent = () => {};

export function openLyricsEditor(song, onClose = () => {}) {
  if (!song) return;
  closeCurrent();
  const { refs } = render("lyrics-editor");
  const doc = new LyricsDocument(song, () => {
    saveData();
    drawPreview();
  });
  const area = new TextArea(refs.area, doc, { onChange: refresh, onTouchWord: touchWord });
  const formatBar = bindFormatBar(refs, doc, area);
  let stopFollowing = () => {};

  refs.area.dataset.placeholder = translate(PLACEHOLDER);
  bindSongInfos(refs, song);
  refs.fileButton.addEventListener("click", () => refs.file.click());
  refs.file.addEventListener("change", importFile);
  refs.paste.addEventListener("click", pasteFromClipboard);
  refs.clear.addEventListener("click", clearText);
  refs.chords.addEventListener("click", () => setChordMode(!area.isChoosingChords));
  refs.addPart.addEventListener("click", addPart);
  refs.showPreview.addEventListener("click", togglePreview);
  refs.done.addEventListener("click", finish);

  document.body.append(refs.dialog);
  stopFollowing = followKeyboard(refs.dialog);
  closeCurrent = close;
  area.draw();
  refresh();
  drawCapo();

  function refresh() {
    formatBar.draw();
  }

  function drawPreview() {
    if (!refs.preview.hidden) {
      refs.preview.replaceChildren(createLyrics(song, { shift: getShift(song) }));
      fitLines(refs.preview, listFittedLines(refs.preview), {
        ...PREVIEW_SIZES,
        setSize: (size) => setCssVariables(refs.preview, { "--preview-size": `${size}px` }),
      });
    }
  }

  function togglePreview() {
    refs.preview.hidden = !refs.preview.hidden;
    drawPreview();
    if (!refs.preview.hidden) refs.preview.scrollIntoView({ block: "center" });
  }

  function setChordMode(isOn) {
    closeChordPicker(refs.dialog);
    if (isOn) {
      const model = storeChordsInText(doc.model);
      if (model !== doc.model) {
        doc.remember();
        doc.setModel(model, doc.selection.start);
        area.draw();
      }
    }
    area.setChoosingChords(isOn);
    refs.chords.classList.toggle("p", isOn);
    refs.chords.textContent = isOn ? "✓ Accords" : "＋ Accords";
    refs.chordHelp.hidden = !isOn;
    refs.formatBar.hidden = isOn;
    drawCapo();
    if (isOn && !doc.text) notify("Écris ou colle d’abord les paroles.");
  }

  function touchWord(position) {
    const word = findWord(doc.text, position);
    if (word) openChordPicker({ dialog: refs.dialog, doc, area, refresh }, word);
  }

  function drawCapo() {
    const hasCapoToShow = getCapoFret(song) > 0 && countChords(doc.text) > 0;
    refs.capo.hidden = !canUseCapo(song) || (!area.isChoosingChords && !hasCapoToShow);
    if (refs.capo.hidden) return;
    refs.capo.replaceChildren(createCapoControls(song, redrawChords));
    if (!getCapo(song)) return;
    const { content, refs: help } = render("capo-help");
    help.arePositions.addEventListener("click", keepAsPositions);
    refs.capo.append(content);
  }

  function redrawChords() {
    closeChordPicker(refs.dialog);
    area.draw();
    drawPreview();
    drawCapo();
  }

  /** Accords écrits en positions avant d'activer le capo : on en déduit les accords réels. */
  async function keepAsPositions() {
    const question =
      "Garder les accords tels qu’ils étaient écrits, mais comme positions avec ce capo ?";
    if (!(await confirmAction(question))) return;
    doc.remember();
    const { spelling } = getShift(song);
    doc.setModel(transposeLyrics(storeChordsInText(doc.model), getCapo(song), spelling));
    redrawChords();
    refresh();
  }

  async function clearText() {
    if (doc.text && !(await confirmAction("Vider le texte ?"))) return;
    area.replace(0, doc.text.length, "");
  }

  async function addPart() {
    const answer = await askText("Nom de la partie (ex. Couplet 1, Refrain, Pont) :", "Refrain");
    const name = (answer || "").trim();
    if (!name) return;
    const { start } = doc.selection;
    const isInLine = start > 0 && doc.text[start - 1] !== "\n";
    area.replace(start, start, `${isInLine ? "\n" : ""}## ${name}\n`);
  }

  /** Le texte reçu est écrit comme il se joue : avec un capo, en positions. */
  function append(text, separator) {
    const end = doc.text.length;
    area.replace(end, end, (doc.text ? separator : "") + toReal(text, getShift(song)));
  }

  async function pasteFromClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) append(text, "\n");
    } catch {
      notify("Colle directement dans la zone de texte (appui long).");
      refs.area.focus();
    }
  }

  async function importFile() {
    const [file] = refs.file.files;
    refs.file.value = "";
    if (!file) return;
    notify("Lecture du fichier…");
    const { text, problem } = await readLyricsFile(file);
    if (text) append(text, "\n\n");
    notify(problem || "Texte importé.");
  }

  function finish() {
    doc.setModel(storeChordsInText(doc.model));
    close();
    onClose();
  }

  function close() {
    stopFollowing();
    area.stop();
    refs.dialog.remove();
    closeCurrent = () => {};
  }
}

function bindSongInfos(refs, song) {
  for (const [input, field] of [
    [refs.title, "title"],
    [refs.artist, "sub"],
  ]) {
    input.value = song[field] || "";
    input.addEventListener("input", () => {
      song[field] = input.value;
      updateInSetlists(song, field);
      saveData();
    });
  }
}
