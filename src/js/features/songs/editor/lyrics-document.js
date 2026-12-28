/**
 * Paroles en cours d'écriture : texte, mise en forme, sélection, annuler et rétablir.
 * Aucun accès à l'écran. Chaque changement est enregistré dans la chanson.
 */
import { DEFAULTS, getSongFormat, LEFT, LETTER_FORMATS } from "../formats.js";
import { readLyrics, storeChordsInText, writeLyrics } from "../lyrics-model.js";
import { getShownLyrics } from "../lyrics-versions.js";
import { normalizeText } from "../song-text.js";

const MAX_UNDO = 60;
/** Des lettres tapées à moins de ce temps d'écart s'annulent d'un coup (ms). */
const TYPING_PAUSE = 900;
const ALIGNMENT = "al";
const LINE_HEIGHT = "lh";

export class LyricsDocument {
  #undo = [];
  #redo = [];
  #lastTyping = 0;

  constructor(song, onSave) {
    this.song = song;
    /** Paroles choisies : la chanson, ou l'une de ses autres paroles (lyrics-versions.js). */
    this.lyrics = getShownLyrics(song);
    this.onSave = onSave;
    this.model = storeChordsInText(readLyrics(this.lyrics));
    this.moveToEnd();
  }

  get text() {
    return this.model.text;
  }
  get hasSelection() {
    return this.selection.start !== this.selection.end;
  }
  get canUndo() {
    return this.#undo.length > 0;
  }
  get canRedo() {
    return this.#redo.length > 0;
  }

  select(start, end = start) {
    this.selection = { start: Math.min(start, end), end: Math.max(start, end) };
  }
  moveToEnd() {
    this.select(this.text.length);
  }

  save() {
    writeLyrics(this.lyrics, this.model);
    this.onSave();
  }

  /** À appeler avant un changement, pour pouvoir l'annuler. */
  remember() {
    this.#keep(this.#takeSnapshot());
    this.#lastTyping = 0;
  }
  #keep(snapshot) {
    this.#undo.push(snapshot);
    if (this.#undo.length > MAX_UNDO) this.#undo.shift();
    this.#redo = [];
  }
  #takeSnapshot() {
    const { model, selection, lyrics } = this;
    return JSON.stringify({ model, selection, format: lyrics.lst || null });
  }

  undo() {
    this.#goBack(this.#undo, this.#redo);
  }
  redo() {
    this.#goBack(this.#redo, this.#undo);
  }
  #goBack(from, to) {
    if (!from.length) return;
    to.push(this.#takeSnapshot());
    const { model, selection, format } = JSON.parse(from.pop());
    this.model = model;
    this.selection = selection;
    this.#setSongFormat(format);
    this.#lastTyping = 0;
    this.save();
  }

  /** Remplace tout par ce qui vient d'être tapé. */
  type(model) {
    const before = this.#takeSnapshot();
    const { text, formats } = this.model;
    this.model = model;
    if (text === model.text && formats.join() === model.formats.join()) return;
    const now = Date.now();
    if (now - this.#lastTyping > TYPING_PAUSE) this.#keep(before);
    this.#redo = [];
    this.#lastTyping = now;
  }

  /** Collage, accord, partie… Le texte ajouté prend le format de la lettre d'avant. */
  replace(start, end, newText) {
    this.remember();
    const added = normalizeText(newText);
    const { text, formats, alignments } = this.model;
    const isAfterLetter = start > 0 && text[start - 1] !== "\n";
    const format = (isAfterLetter ? formats[start - 1] : formats[start]) || "";
    const { first, last } = this.#findLines(start, end);
    const newLines = Array(added.split("\n").length).fill(alignments[first] || "");
    this.model = storeChordsInText({
      text: text.slice(0, start) + added + text.slice(end),
      formats: [
        ...formats.slice(0, start),
        ...splitUnits(added).map((letter) => (letter === "\n" ? "" : format)),
        ...formats.slice(end),
      ],
      alignments: [...alignments.slice(0, first), ...newLines, ...alignments.slice(last + 1)],
    });
    const remaining = text.length - end;
    this.select(this.text.length - remaining);
    this.save();
  }

  /** Remplace le modèle entier et place le curseur. */
  setModel(model, position = model.text.length) {
    this.model = model;
    this.select(position);
    this.save();
  }

  #findLines(start, end) {
    const countLines = (position) => this.text.slice(0, position).split("\n").length - 1;
    return { first: countLines(start), last: countLines(end) };
  }

  /** Réglage en place à l'endroit de la sélection, ou de toute la chanson. */
  getFormat(name) {
    const songFormat = getSongFormat(this.lyrics);
    if (!this.hasSelection || name === LINE_HEIGHT) return songFormat[name];
    const { start, end } = this.selection;
    if (name === ALIGNMENT) {
      return this.model.alignments[this.#findLines(start, start).first] || songFormat.al;
    }
    let position = start;
    while (position < end - 1 && this.text[position] === "\n") position++;
    return parseFormat(this.model.formats[position])[name] ?? songFormat[name];
  }

  /** Met en forme la sélection ; sans sélection, toute la chanson. */
  setFormat(name, value) {
    this.remember();
    if (!this.hasSelection || name === LINE_HEIGHT) this.#formatSong(name, value);
    else if (name === ALIGNMENT) this.#alignSelection(value);
    else this.#formatSelection(name, value);
    this.save();
  }

  #formatSong(name, value) {
    const format = { ...this.lyrics.lst };
    if (value === DEFAULTS[name]) delete format[name];
    else format[name] = value;
    this.#setSongFormat(format);
    const { model } = this;
    if (name === ALIGNMENT) model.alignments = model.alignments.map(() => "");
    else if (name !== LINE_HEIGHT) {
      model.formats = model.formats.map((json) => changeFormat(json, name, undefined));
    }
  }

  #alignSelection(value) {
    const { start, end } = this.selection;
    const { first, last } = this.#findLines(start, end);
    const stopsAtLineStart = this.text[end - 1] === "\n";
    const lastLine = Math.max(first, stopsAtLineStart ? last - 1 : last);
    const alignment = value === (this.lyrics.lst?.al || LEFT) ? "" : value;
    this.model.alignments.fill(alignment, first, lastLine + 1);
  }

  #formatSelection(name, value) {
    const isDefault = value === getSongFormat(this.lyrics)[name];
    for (let i = this.selection.start; i < this.selection.end; i++) {
      if (this.text[i] === "\n") continue;
      const { formats } = this.model;
      formats[i] = changeFormat(formats[i], name, isDefault ? undefined : value);
    }
  }

  clearFormat() {
    this.remember();
    const { model } = this;
    if (this.hasSelection) {
      const { start, end } = this.selection;
      const { first, last } = this.#findLines(start, end);
      model.formats.fill("", start, end);
      model.alignments.fill("", first, last + 1);
    } else {
      this.#setSongFormat(null);
      model.formats.fill("");
      model.alignments.fill("");
    }
    this.save();
  }

  #setSongFormat(format) {
    if (format && Object.keys(format).length) this.lyrics.lst = format;
    else delete this.lyrics.lst;
  }
}

/** Une case par unité de texte JavaScript : un emoji en prend deux. */
const splitUnits = (text) => text.split("");
const parseFormat = (json) => (json ? JSON.parse(json) : {});

/** Change un réglage d'une lettre. Les réglages restent dans le même ordre, pour être comparés. */
function changeFormat(json, name, value) {
  const format = { ...parseFormat(json), [name]: value };
  const kept = LETTER_FORMATS.filter((key) => format[key] != null);
  if (!kept.length) return "";
  return JSON.stringify(Object.fromEntries(kept.map((key) => [key, format[key]])));
}
