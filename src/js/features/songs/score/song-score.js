/**
 * Partition facultative d'une chanson : `song.abc`, la mélodie, écrite avec l'éditeur de
 * partition ; `song.abl`, les paroles sous les notes.
 */
import { confirmAction, notify, saveData, stopPlayback } from "../../../bridges/common.js";
import {
  arrangeBars,
  createTempoControl,
  drawPlayableScore,
  openSongScoreEditor,
  playSongScore,
  printSongScore,
  togglePlayback,
  transposeAbc,
} from "../../../bridges/songs.js";
import { findSong } from "../library.js";
import { render } from "../templates.js";
import { readKeyChord } from "../transposition.js";
import { getTransposition } from "../view-settings.js";
import {
  addLyrics,
  countNotes,
  getFirstVerse,
  listVerses,
  separateLyrics,
} from "./score-lyrics.js";

const PLAYING = "■ Stop";
const DEFAULT_KEY = "C";
const RHYTHM = "R:song";
const HEADINGS = /^(T|R|C|Z|S|N|H|O|B):.*\n/gm;
const NARROW = 560;
const STAFF = { min: 480, max: 800, ratio: 1.3 };
const DRAW_DELAY = 400;

export const hasScore = (song) => Boolean(song?.abc);

const createBlankScore = (song) =>
  ["X:1", `T:${song.title}`, RHYTHM, "M:4/4", "L:1/8", `K:${readKeyChord(song.key) || DEFAULT_KEY}`]
    .join("\n")
    .concat("\n");

/** Ouvre l'éditeur de partition ; `onSave` est appelé quand la mélodie est enregistrée. */
export function editSongScore(song, onSave = () => {}) {
  openSongScoreEditor({
    song,
    abc: song.abc || createBlankScore(song),
    onSave(abc) {
      saveSongScore(song.id, abc);
      onSave();
    },
  });
}

/** Enregistre la mélodie ; aussi appelé quand un brouillon est repris. */
export function saveSongScore(songId, written) {
  const song = findSong(songId);
  if (!song) {
    notify("Cette chanson n’existe plus.");
    return;
  }
  const { abc, lyrics } = separateLyrics(written);
  song.abc = abc.replace(/^R:.*$/m, RHYTHM);
  if (lyrics) song.abl = lyrics;
  saveData();
  notify("Partition de la chanson enregistrée.");
}

/** Mélodie dans la tonalité choisie pour la chanson. */
function getShownScore(song) {
  const semitones = getTransposition(song);
  if (!semitones) return song.abc;
  try {
    return transposeAbc(song.abc, { semi: semitones }).abc;
  } catch (error) {
    console.warn("Partition non transposée", error);
    return song.abc;
  }
}

/** Mise en page de la partition, avec ses paroles, pour l'imprimer ou en faire un PDF. */
export function printScore(song) {
  const melody = getShownScore(song);
  const arrange = (barsPerLine) =>
    addLyrics(arrangeBars(melody, Number(barsPerLine)), song.abl).replace(/^R:.*\n/m, "");
  printSongScore(song, arrange);
}

/** Partition avec ses commandes. `onChange` : elle a été modifiée ou retirée. */
export function createSongScore(song, onChange) {
  const { refs } = render("song-score");
  const melody = getShownScore(song);
  let visual = null;

  const draw = () => {
    const width = refs.paper.clientWidth || NARROW;
    const lines = arrangeBars(melody, width < NARROW ? 2 : 4);
    const abc = addLyrics(lines, song.abl).replace(HEADINGS, "");
    try {
      visual = drawPlayableScore(refs.paper, abc, {
        staffwidth: Math.max(STAFF.min, Math.min(STAFF.max, Math.round(width * STAFF.ratio))),
        selectTypes: false,
      });
    } catch (error) {
      console.warn("Partition illisible", error);
      refs.paper.textContent = "Impossible d’afficher la partition.";
    }
  };
  refs.play.addEventListener("click", () =>
    togglePlayback(refs.play, PLAYING, () => playSongScore(melody, visual)),
  );
  refs.tempo.replaceWith(createTempoControl(song.abc));
  refs.edit.addEventListener("click", () => editSongScore(song, onChange));
  refs.remove.addEventListener("click", async () => {
    if (!(await confirmAction("Retirer la partition de cette chanson ?"))) return;
    stopPlayback();
    delete song.abc;
    delete song.abl;
    saveData();
    onChange();
  });
  bindWords(refs, song, draw);
  // La largeur n'est connue qu'une fois la page affichée.
  requestAnimationFrame(draw);
  return refs.score;
}

function bindWords({ words, wordsPanel, text, reuse, count }, song, draw) {
  const noteCount = song.abc
    .split("\n")
    .filter((line) => !/^\s*[A-Za-z]:/.test(line))
    .reduce((total, line) => total + countNotes(line), 0);
  let timer = null;
  const showCount = () => {
    const syllables = listVerses(text.value)[0]?.length || 0;
    count.textContent = `${noteCount} notes · ${syllables} syllabes`;
  };
  const change = () => {
    if (text.value.trim()) song.abl = text.value;
    else delete song.abl;
    showCount();
    clearTimeout(timer);
    timer = setTimeout(() => {
      stopPlayback();
      saveData();
      draw();
    }, DRAW_DELAY);
  };
  text.value = song.abl || "";
  text.addEventListener("input", change);
  words.addEventListener("click", () => {
    wordsPanel.hidden = !wordsPanel.hidden;
    if (!wordsPanel.hidden) text.focus();
  });
  if (!getFirstVerse(song.ltx)) reuse.remove();
  reuse.addEventListener("click", async () => {
    const isSafe =
      !text.value.trim() || (await confirmAction("Remplacer les paroles déjà écrites ?"));
    if (!isSafe) return;
    text.value = getFirstVerse(song.ltx);
    change();
  });
  showCount();
}
