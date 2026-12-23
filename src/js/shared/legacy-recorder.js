/**
 * Pont du dictaphone (js/features/recorder/). Première partie : ce que les autres écrans lui
 * demandent. Deuxième partie : ce que lui-même demande à l'ancien code.
 */
/* global Recorder, RC, tpFind, dbAll, segNotes, yinTrack, estKey, notesToAbc, recProcess, navGo,
   openFix, loadLib, undoBarFn, zPlOff */
import { toHtml } from "./dom.js";

// Fichiers audio joints et leur lecteur
/** Types de fichiers audio acceptés par un champ « fichier ». */
export const listAudioFileTypes = () => Recorder.AUDIO_FILE_TYPES;
/** Premier enregistrement joint à cette clé : tout de suite si la liste est lue, sinon plus tard. */
export const findKnownAttachment = (key) => Recorder.findAttachment(key);
/** Ouvre le lecteur du dictaphone ; `startsNow` lance le son. */
export const openRecording = (recording, startsNow) => Recorder.openRecording(recording, startsNow);
/** Garde un fichier audio sur l'appareil, joint à cette clé. Rend l'enregistrement, ou rien. */
export const importRecording = (file, key) => Recorder.importAudioFile(file, key);
export const pauseRecording = () => Recorder.pause();

// Lecteur du bas, partagé avec celui des liens (js/features/link-player/)
export const closeBottomPlayer = () => zPlOff();
export const isBottomPlayerOpen = () => Boolean(document.querySelector("#zply[data-rec]"));

// Reconnaissance (js/legacy/02-reconnaissance.js)
const FEWEST_NOTES = 12;

/** `samples` à 16 000 Hz. Rend `[{ t: morceau, pct }]`, du plus au moins ressemblant. */
export const findTunesInAudio = (samples, pool) => tpFind(samples, pool);
export const isDatabaseEmpty = async () => !(await dbAll()).length;

/** Écrit la mélodie en ABC. Rend `null` si trop peu de notes sont nettes. */
export async function transcribe(samples) {
  const wasSession = RC.ses;
  RC.ses = true;
  let notes = [];
  try {
    notes = segNotes(await yinTrack(samples, () => {}));
  } finally {
    RC.ses = wasSession;
  }
  if (notes.length < FEWEST_NOTES) return null;
  return notesToAbc(notes, { key: estKey(notes)[0] });
}

/** Ouvre l'écran Reconnaître et analyse un fichier à partir de `time`, en secondes. */
export function recognizeFrom(bytes, time, message) {
  RC.from = time;
  navGo("rec");
  document.getElementById("rcst").textContent = message;
  recProcess(bytes);
}

/** Éditeur de partition, pour une version tirée d'un enregistrement. */
export const openVersionEditor = (title, abc, onSave) =>
  openFix(null, { title, abc, dk: "rec", onSave });

/** Charge une bibliothèque de vendor/ ; `isLoaded` dit si elle est déjà là. */
export const loadLibrary = (path, isLoaded) => loadLib(path, isLoaded);

/** Bandeau « Annuler » : `onExpire` quand il n'est plus possible d'annuler. */
export function showUndoBar({ title, detail, duration, onUndo, onExpire }) {
  const label = document.createElement("b");
  label.textContent = title;
  const content = new DocumentFragment();
  content.append(label, ` · ${detail}`);
  undoBarFn(toHtml(content), onUndo, onExpire, duration);
}
