/** Fenêtre « Chercher par la mélodie » : retrouve un morceau à partir de quelques notes. */
import { openTuneInCatalog } from "../../bridges/catalog.js";
import { addOptions, openDialog } from "../../shared/dom.js";
import { displayTitle, findTune, playAbc, stopPlayback } from "../../bridges/common.js";
import { addDatabaseTune, compareMelody, loadMelodyPool } from "../../bridges/search.js";
import { ERASE, KEYBOARD_NOTES, readPitches, SHARP, typeNote } from "./melody.js";
import { playNote } from "./note-sound.js";
import { render } from "./templates.js";

const MIN_NOTES = 6;
const MAX_RESULTS = 10;
const DEFAULT_PITCH = 62;
const RHYTHMS = [
  "reel",
  "jig",
  "slip jig",
  "hornpipe",
  "polka",
  "slide",
  "waltz",
  "march",
  "slow air",
  "barndance",
  "strathspey",
  "mazurka",
  "polska",
];

export function openMelodyDialog() {
  const { refs } = render("melody");
  const close = openDialog(refs.dialog, stopPlayback);
  const search = () => findTunes(refs, close);

  addOptions(
    refs.rhythm,
    RHYTHMS.map((rhythm) => ({ value: rhythm, label: rhythm })),
  );
  refs.keyboard.prepend(...KEYBOARD_NOTES.map(createKey));
  refs.keyboard.addEventListener("click", (event) => {
    const note = event.target.closest("[data-note]")?.dataset.note;
    if (note) pressKey(refs.notes, note);
  });
  refs.notes.addEventListener("keydown", (event) => {
    if (event.key === "Enter") search();
  });
  refs.search.addEventListener("click", search);
  refs.close.addEventListener("click", close);
  refs.notes.focus();
}

function createKey(note) {
  const isHigh = note === note.toLowerCase();
  const { content, refs } = render(isHigh ? "high-key" : "low-key");
  refs.key.dataset.note = note;
  refs.name.textContent = note.toUpperCase();
  return content;
}

function pressKey(input, note) {
  input.value = typeNote(input.value, note);
  if (note !== SHARP && note !== ERASE) playNote(readPitches(note)[0] || DEFAULT_PITCH);
}

async function findTunes(refs, close) {
  const say = (text) => {
    refs.status.textContent = text;
  };
  const pitches = readPitches(refs.notes.value);
  if (pitches.length < MIN_NOTES) {
    say(`Il faut au moins ${MIN_NOTES} notes.`);
    return;
  }
  const pool = await loadMelodyPool();
  if (!pool.length) {
    say("Charge d’abord la base The Session (⚙️ Réglages → Bases de recherche).");
    return;
  }
  say(`Comparaison avec ${pool.length} morceaux…`);
  const results = await compareMelody(pitches, pool, refs.rhythm.value, (progress) =>
    say(`Comparaison… ${Math.round(progress * 100)} %`),
  );
  say(results.length ? "" : "Rien de ressemblant.");
  const rows = results.slice(0, MAX_RESULTS).map((result) => createResult(result, close));
  refs.results.replaceChildren(...rows);
}

function createResult({ t: found, pct }, close) {
  const { content, refs } = render("melody-result");
  refs.title.textContent = displayTitle(found.title);
  refs.details.textContent = describeResult(found, pct);
  refs.play.addEventListener("click", () => {
    stopPlayback();
    playAbc(found.abc);
  });
  const add = (isToLearn) => {
    const tune = found.rec && addDatabaseTune(found.rec, isToLearn);
    if (tune) refs.actions.replaceChildren(render("melody-added").content);
  };
  if (found.mine) {
    const { content: button, refs: buttonRefs } = render("melody-open");
    buttonRefs.open.addEventListener("click", () => {
      close();
      openTuneInCatalog(findTune(found.mine));
    });
    refs.actions.append(button);
  } else {
    const { content: buttons, refs: buttonRefs } = render("melody-add");
    buttonRefs.add.addEventListener("click", () => add(false));
    buttonRefs.learn.addEventListener("click", () => add(true));
    refs.actions.append(buttons);
  }
  return content;
}

function describeResult({ rhythm, key, mine }, percentage) {
  const known = mine ? " · ✓ dans ton catalogue" : "";
  return `${rhythm || ""} · ${key || ""} · ressemblance ${Math.round(percentage)} %${known}`;
}
