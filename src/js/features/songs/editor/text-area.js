/** Comportement de la zone d'écriture : frappe, sélection, collage, copie, raccourcis. */
import { updateCssVariables } from "../../../shared/dom.js";
import { fitLines } from "../fit-lines.js";
import { getShift, toReal, toShown } from "../transposition.js";
import {
  drawLines,
  drawSongFormat,
  findTouchedPosition,
  isOutOfDate,
  readArea,
  toPagePosition,
  toTextPosition,
} from "./editor-dom.js";

const WRITING_SIZES = { smallest: 11, largest: 17 };
const SHORTCUTS = ["b", "i", "u"];
const NATIVE_FORMATS = { formatBold: "b", formatItalic: "i", formatUnderline: "u" };

export class TextArea {
  isChoosingChords = false;

  constructor(element, doc, { onChange, onTouchWord }) {
    this.element = element;
    this.doc = doc;
    this.onChange = onChange;
    this.onTouchWord = onTouchWord;
    element.addEventListener("input", (event) => this.#readTyping(event));
    element.addEventListener("beforeinput", (event) => this.#replaceNativeAction(event));
    element.addEventListener("keydown", (event) => this.#handleShortcut(event));
    element.addEventListener("paste", (event) => this.#paste(event));
    element.addEventListener("copy", (event) => this.#copy(event));
    element.addEventListener("cut", (event) => this.#copy(event));
    element.addEventListener("drop", (event) => event.preventDefault());
    element.addEventListener("click", (event) => this.#touch(event));
    this.followSelection = () => {
      if (!this.isFocused) return;
      this.readSelection();
      this.onChange();
    };
    document.addEventListener("selectionchange", this.followSelection);
    this.fit = () => this.#fitLines();
    addEventListener("resize", this.fit);
  }

  stop() {
    document.removeEventListener("selectionchange", this.followSelection);
    removeEventListener("resize", this.fit);
  }

  get isFocused() {
    return document.activeElement === this.element;
  }

  draw() {
    drawLines(this.element, this.doc, getShift(this.doc.song));
    this.#fitLines();
  }

  /** Les lignes restent comme elles sont écrites : le texte rétrécit s'il le faut. */
  #fitLines() {
    fitLines(this.element, [...this.element.children], {
      ...WRITING_SIZES,
      setSize: (size) => updateCssVariables(this.element, { "--writing-size": `${size}px` }),
    });
  }

  /** Redessine après un changement, en gardant la sélection si la zone est utilisée. */
  redraw(isKeepingFocus = this.isFocused) {
    this.draw();
    if (isKeepingFocus) this.showSelection();
    this.onChange();
  }

  replace(start, end, text) {
    this.doc.replace(start, end, text);
    this.redraw(!this.isChoosingChords);
  }

  setFormat(name, value) {
    const isKeepingFocus = this.isFocused || this.doc.hasSelection;
    this.doc.setFormat(name, value);
    this.redraw(isKeepingFocus);
  }
  toggleFormat(name) {
    this.setFormat(name, this.doc.getFormat(name) ? 0 : 1);
  }

  undo() {
    this.doc.undo();
    this.redraw();
  }
  redo() {
    this.doc.redo();
    this.redraw();
  }

  setChoosingChords(isOn) {
    this.isChoosingChords = isOn;
    if (isOn) this.element.blur();
    this.element.contentEditable = String(!isOn);
    this.element.classList.toggle("is-choosing-chords", isOn);
  }

  readSelection() {
    const selection = getSelection();
    if (!selection.rangeCount) return;
    const { startContainer, startOffset, endContainer, endOffset, collapsed } =
      selection.getRangeAt(0);
    if (!this.element.contains(startContainer) || !this.element.contains(endContainer)) return;
    const find = (node, offset) => toTextPosition(this.element, this.doc.text, node, offset);
    const start = find(startContainer, startOffset);
    this.doc.select(start, collapsed ? start : find(endContainer, endOffset));
  }

  showSelection() {
    const { start, end } = this.doc.selection;
    try {
      const range = document.createRange();
      range.setStart(...this.findPlace(start));
      range.setEnd(...this.findPlace(end));
      this.element.focus({ preventScroll: true });
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    } catch (error) {
      console.warn("Sélection impossible", error);
    }
  }

  findPlace(position) {
    return toPagePosition(this.element, this.doc.text, position);
  }

  #readTyping({ isComposing }) {
    this.doc.type(readArea(this.element));
    this.readSelection();
    if (!isComposing && isOutOfDate(this.element, this.doc.text)) {
      this.#convertTypedChords();
      this.doc.save();
      this.redraw(true);
      return;
    }
    this.doc.save();
    drawSongFormat(this.element, this.doc.lyrics, this.doc.text);
    this.#fitLines();
    this.onChange();
  }

  /** Avec un capo, un accord tapé entre crochets est une position. */
  #convertTypedChords() {
    const shift = getShift(this.doc.song);
    if (!shift.semitones) return;
    const walker = document.createTreeWalker(this.element, NodeFilter.SHOW_TEXT);
    let added = 0;
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.nodeValue.includes("[")) continue;
      const text = toReal(node.nodeValue, shift);
      added += text.length - node.nodeValue.length;
      node.nodeValue = text;
    }
    this.doc.model = readArea(this.element);
    const { start, end } = this.doc.selection;
    this.doc.select(start + added, end + added);
  }

  /** Gras, annuler… demandés par le clavier ou le menu de l'iPhone. */
  #replaceNativeAction(event) {
    const { inputType } = event;
    if (NATIVE_FORMATS[inputType]) this.toggleFormat(NATIVE_FORMATS[inputType]);
    else if (inputType === "historyUndo") this.undo();
    else if (inputType === "historyRedo") this.redo();
    else if (!inputType.startsWith("format")) return;
    event.preventDefault();
  }

  #handleShortcut(event) {
    if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === "y" || (key === "z" && event.shiftKey)) this.redo();
    else if (key === "z") this.undo();
    else if (SHORTCUTS.includes(key)) this.toggleFormat(key);
    else return;
    event.preventDefault();
  }

  #paste(event) {
    event.preventDefault();
    this.readSelection();
    const text = event.clipboardData.getData("text/plain");
    if (!text) return;
    const { start, end } = this.doc.selection;
    this.replace(start, end, toReal(text.replace(/\r\n?/g, "\n"), getShift(this.doc.song)));
  }

  /** Copier ou couper garde les accords. */
  #copy(event) {
    this.readSelection();
    if (!this.doc.hasSelection) return;
    event.preventDefault();
    const { start, end } = this.doc.selection;
    const text = toShown(this.doc.text.slice(start, end), getShift(this.doc.song));
    event.clipboardData.setData("text/plain", text);
    if (event.type === "cut" && !this.isChoosingChords) this.replace(start, end, "");
  }

  #touch(event) {
    if (!this.isChoosingChords) return;
    const position = findTouchedPosition(this.element, this.doc.text, event);
    if (position !== null) this.onTouchWord(position);
  }
}
