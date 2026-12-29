/** Boutons « Accords », transposition et capo : les mêmes dans l'aperçu, l'éditeur et le Live. */
import { canUseCapo, getCapo } from "./capo-use.js";
import { saveData, translate } from "../../bridges/common.js";
import { createChordName } from "../../bridges/songs.js";
import { transposeChord } from "../../shared/music/chord-names.js";
import { isOwnSong } from "./library.js";
import { getShownLyrics } from "./lyrics-versions.js";
import { hasGrid } from "./song-grid.js";
import { hasChords } from "./song-text.js";
import { render } from "./templates.js";
import { chooseSpelling, readKeyChord } from "./transposition.js";
import {
  areChordsHidden,
  enableCapo,
  getCapoFret,
  getTransposition,
  setOwnCapoFret,
  setTransposition,
  toggleChords,
} from "./view-settings.js";

const HIGHEST_CAPO = 11;

/**
 * Rangée complète ; le capo seul sans accord, si on connaît la tonalité ; sinon `null`.
 * `isCapoHidden` : sans le choix du capo, montré à part.
 */
export function createChordControls(song, onChange, { isCapoHidden = false } = {}) {
  const hasCapo = !isCapoHidden && canUseCapo(song);
  const isWithChords = hasChords(getShownLyrics(song));
  const isWithGrid = hasGrid(song);
  const { content, refs } = render("chord-controls");
  if (!isWithChords && !isWithGrid) {
    if (!readKeyChord(song.key) || !hasCapo) return null;
    refs.chords.remove();
    refs.controls.append(createCapoControls(song, onChange));
    return content;
  }
  if (isWithChords) {
    refs.chords.classList.toggle("on", !areChordsHidden(song));
    refs.chords.ariaPressed = String(!areChordsHidden(song));
    refs.chords.addEventListener("click", () => {
      toggleChords(song);
      onChange();
    });
  } else refs.chords.remove();
  if (!areChordsHidden(song) || isWithGrid) {
    refs.controls.append(createTransposition(song, onChange));
    if (hasCapo) refs.controls.append(createCapoControls(song, onChange));
  }
  return content;
}

function createTransposition(song, onChange) {
  const { content, refs } = render("transposition");
  const semitones = getTransposition(song);
  const move = (value) => {
    setTransposition(song, value);
    onChange();
  };
  refs.lower.addEventListener("click", () => move(semitones - 1));
  refs.higher.addEventListener("click", () => move(semitones + 1));
  refs.reset.addEventListener("click", () => move(0));
  refs.reset.classList.toggle("on", semitones !== 0);
  refs.reset.disabled = !semitones;
  refs.reset.title = semitones ? "Revenir à la tonalité d’origine" : "Transposer";
  const key = readKeyChord(song.key);
  if (!key) {
    refs.key.textContent = semitones > 0 ? `+${semitones}` : semitones;
  } else {
    const spelling = chooseSpelling(key, semitones);
    refs.key.append(createChordName(transposeChord(key, semitones, spelling)));
  }
  if (key && semitones) {
    refs.original.append(`(${translate("au lieu de")} `, createChordName(key), ")");
  } else refs.original.remove();
  return content;
}

/** Choix du capo ; une fois choisi, bouton pour l'activer et réglage de la case. */
export function createCapoControls(song, onChange) {
  const fret = getCapoFret(song);
  if (!fret) return createCapoChoice(song, onChange);
  const { content, refs } = render("capo");
  const capo = getCapo(song);
  const move = (step) => {
    setCapoFret(song, Math.max(1, Math.min(HIGHEST_CAPO, fret + step)));
    onChange();
  };
  refs.toggle.textContent = `Capo ${fret}`;
  refs.toggle.classList.toggle("on", capo > 0);
  refs.toggle.ariaPressed = String(capo > 0);
  refs.toggle.addEventListener("click", () => {
    enableCapo(song, !capo);
    onChange();
  });
  if (!capo) {
    refs.lower.remove();
    refs.higher.remove();
    return content;
  }
  refs.lower.disabled = capo === 1;
  refs.higher.disabled = capo === HIGHEST_CAPO;
  refs.lower.addEventListener("click", () => move(-1));
  refs.higher.addEventListener("click", () => move(1));
  return content;
}

/** Dans une chanson partagée (groupe, setlist), chacun garde sa case ; les infos ne changent pas. */
function setCapoFret(song, fret) {
  if (!isOwnSong(song)) {
    setOwnCapoFret(song, fret);
    return;
  }
  song.capo = fret;
  saveData();
}

function createCapoChoice(song, onChange) {
  const { content, refs } = render("capo-choice");
  for (let fret = 1; fret <= HIGHEST_CAPO; fret++)
    refs.choice.add(new Option(`Capo ${fret}`, fret));
  refs.choice.addEventListener("change", () => {
    if (!Number(refs.choice.value)) return;
    setCapoFret(song, Number(refs.choice.value));
    enableCapo(song, true);
    onChange();
  });
  return content;
}
