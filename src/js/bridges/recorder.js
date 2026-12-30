/**
 * Dictaphone (js/features/recorder/). Première partie : ce que les autres écrans lui
 * demandent. Deuxième partie : ce que lui-même demande aux autres.
 */
import { app } from "./registry.js";
import { toHtml } from "../shared/dom.js";

// Fichiers audio joints et leur lecteur
/** Types de fichiers audio acceptés par un champ « fichier ». */
export const listAudioFileTypes = () => app.recorder.AUDIO_FILE_TYPES;
/** Premier enregistrement joint à cette clé : tout de suite si la liste est lue, sinon plus tard. */
export const findKnownAttachment = (key) => app.recorder.findAttachment(key);
/** Ouvre le lecteur du dictaphone ; `startsNow` lance le son. */
export const openRecording = (recording, startsNow) =>
  app.recorder.openRecording(recording, startsNow);
/** Garde un fichier audio sur l'appareil, joint à cette clé. Rend l'enregistrement, ou rien. */
export const importRecording = (file, key) => app.recorder.importAudioFile(file, key);
/** Un son à écouter sans le garder sur l'appareil. Rend l'enregistrement, ou rien. */
export const createTemporaryRecording = (file, id) =>
  app.recorder.createTemporaryRecording(file, id);
/** À appeler pendant le toucher : l'iPhone laissera partir le son une fois le fichier chargé. */
export const unlockRecordingSound = () => app.recorder.unlockSound();
/** Décode le son d'avance : le lecteur s'ouvre ensuite sans attente. */
export const prepareRecordingSound = (recording) => app.recorder.prepareSound(recording);
/** L'ouvre déplié, à partir de `{ time, isPlaying }` ; il quitte la mémoire à la fermeture. */
export const openTemporaryRecording = (recording, listening) =>
  app.recorder.openTemporary(recording, listening);
export const pauseRecording = () => app.recorder.pause();
/** Pause simple : le son reste prêt dans le lecteur du bas. */
export const pauseBottomRecording = () => app.recorder.pauseSound();
/** Barre espace : le lecteur ouvert joue ou s'arrête ; `false` s'il n'y en a pas. */
export const toggleBottomPlayer = () => app.recorder.toggle() || app.toggleLinkPlayer();

// Lecteur du bas, partagé avec celui des liens (js/features/link-player/)
export const closeBottomPlayer = () => app.closeLinkPlayer();
export const isBottomPlayerOpen = () => Boolean(document.querySelector("#zply[data-rec]"));

// Reconnaissance (js/features/recognition/)
/** `samples` à 16 000 Hz. Rend `[{ t: morceau, pct }]`, du plus au moins ressemblant. */
export const findTunesInAudio = (samples, pool) => app.recognition.findTunesInPool(samples, pool);
/** Demi-tons entre la partition d'un morceau et ce qui est joué ; `null` si rien n'est net. */
export const findPlayedShift = (samples, entry) => app.recognition.findPlayedShift(samples, entry);
/** Un enregistrement est en cours : dictaphone, reconnaissance ou vidéo. */
export const isRecording = () =>
  Boolean(app.recorder?.isRecording() || app.recognition?.isRecording() || app.videos?.isFilming());
export const isDatabaseEmpty = async () => !(await app.databases.loadTunes()).length;
/** Écrit la mélodie en ABC. Rend `null` si trop peu de notes sont nettes. */
export const transcribe = (samples) => app.recognition.transcribePassage(samples);
/** Ouvre l'écran Reconnaître et analyse un fichier à partir de `time`, en secondes. */
export const recognizeFrom = (bytes, time, message) =>
  app.recognition.recognizeFrom(bytes, time, message);

/** Éditeur de partition, pour une version tirée d'un enregistrement. */
export const openVersionEditor = (title, abc, onSave) =>
  app.openScoreEditor(null, { title, abc, dk: "rec", onSave });

/** Bandeau « Annuler » : `onExpire` quand il n'est plus possible d'annuler. */
export const showUndoBar = (options) => app.dialogs.showUndoBar(options);

// Rangement par groupe (js/features/band/)
export { addBandChoice, getChosenBand } from "./band-choice.js";
export const listBands = () => app.listBands();
export const findBand = (id) => app.listBands().find((band) => band.id === id);
