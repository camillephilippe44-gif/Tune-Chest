/** L'accord en cours de saisie : sa position, son nom, et les autres positions possibles. */
import {
  CHORD_TYPES,
  getOpenStrings,
  listPositions,
  nameChord,
  nameNote,
  parseChord,
} from "../../shared/legacy-chords.js";
import {
  canMove,
  fitFirstFret,
  getStartFret,
  limitFirstFret,
  listChordNames,
  listDegrees,
  moveFrets,
} from "./chord-shape.js";
import { playPosition } from "./listen.js";
import { getMajorRoot, settings, strip } from "./settings.js";

/** Tonalités majeures qui s'écrivent avec des bémols : Fa, Si♭, Mi♭, La♭, Ré♭. */
const FLAT_KEYS = [5, 10, 3, 8, 1];

/**
 * Le nom et la position se suivent : changer l'un met l'autre à jour.
 * Avec `isLocked`, on choisit seulement une position pour l'accord `name`.
 */
export class ChordEditor {
  constructor({ name = "", frets, isLocked = false }) {
    this.isLocked = isLocked;
    this.openStrings = getOpenStrings(settings.instrument);
    this.frets = frets ? [...frets] : this.openStrings.map(() => 0);
    this.accidental = guessAccidental(name);
    this.firstFret = fitFirstFret(this.frets, 1);
    this.showsAllPositions = false;
    this.name = name || this.actualName;
    this.findPositions();
  }

  /** Nom que donne vraiment la position. */
  get actualName() {
    return nameChord(this.frets, settings.instrument, this.accidental);
  }

  get chord() {
    return parseChord(this.name);
  }

  get startFret() {
    return getStartFret(this.frets, settings.makesBarre);
  }

  get noteNames() {
    return this.frets.map((fret, string) =>
      fret < 0 ? "" : this.nameNote((this.openStrings[string] + fret) % 12),
    );
  }

  get degrees() {
    const { chord } = this;
    if (!chord) return this.frets.map(() => "");
    return listDegrees(this.frets, this.openStrings, chord.root);
  }

  nameNote(note) {
    return nameNote(note, this.accidental);
  }

  listOtherNames() {
    if (this.isLocked) return [];
    return listChordNames(this.frets, {
      openStrings: this.openStrings,
      chordTypes: CHORD_TYPES,
      nameNote: (note) => this.nameNote(note),
    })
      .filter((name) => name !== this.name)
      .slice(0, 4);
  }

  findPositions() {
    this.positions = this.chord ? listPositions(this.name, settings.instrument) : [];
  }

  setName(name) {
    this.name = name;
    if (this.chord) this.findPositions();
  }

  /** Écrit l'accord choisi dans les listes, et prend sa position la plus courante. */
  compose(root, type, bass) {
    this.name = this.writeName(root, type, bass);
    this.findPositions();
    this.showsAllPositions = false;
    if (this.positions[0]) this.usePosition(this.positions[0]);
  }

  writeName(root, type, bass) {
    const suffix = bass !== null && bass !== root ? `/${this.nameNote(bass)}` : "";
    return this.nameNote(root) + type + suffix;
  }

  setAccidental(accidental) {
    this.accidental = accidental;
    const { chord } = this;
    if (chord) this.name = this.writeName(chord.root, chord.type, chord.bass);
  }

  usePosition(frets) {
    this.frets = [...frets];
    this.firstFret = fitFirstFret(this.frets, this.firstFret);
    playPosition(this.frets);
  }

  setFret(string, fret) {
    this.frets[string] = fret;
    this.followFrets();
  }

  clear() {
    this.frets = this.frets.map(() => -1);
    this.firstFret = 1;
    this.followFrets();
  }

  /** Le nom suit la position, sauf quand on choisit une position pour un accord donné. */
  followFrets() {
    if (this.isLocked) return;
    this.name = this.actualName;
    this.findPositions();
  }

  canMove(shift) {
    if (canMove(this.frets, shift, settings.makesBarre)) return true;
    const isEmpty = this.startFret === null;
    return isEmpty && limitFirstFret(this.firstFret + shift) !== this.firstFret;
  }

  /** Déplace la position ; sans aucun doigt posé, fait défiler le manche. */
  move(shift) {
    if (this.startFret === null) {
      this.firstFret = limitFirstFret(this.firstFret + shift);
    } else if (canMove(this.frets, shift, settings.makesBarre)) {
      this.frets = moveFrets(this.frets, shift, settings.makesBarre);
      this.firstFret = fitFirstFret(this.frets, this.firstFret);
      this.followFrets();
    }
  }

  moveTo(fret) {
    const current = this.startFret ?? this.firstFret;
    if (fret !== current) this.move(fret - current);
  }
}

/** Orthographe des noms : celle du nom donné, sinon celle de la tonalité du morceau. */
function guessAccidental(name) {
  if (/^[A-G]b/.test(name)) return "b";
  if (/^[A-G]#/.test(name)) return "#";
  return strip.key && FLAT_KEYS.includes(getMajorRoot(strip.key)) ? "b" : "";
}
