/**
 * Import d'un fichier audio (Fichiers, Google Drive, pièce jointe…) : il est rangé avec les
 * enregistrements et s'ouvre dans le même lecteur.
 */
import { confirmAction, notify, toast } from "../../bridges/common.js";
import { decodeAudio } from "./audio/decode.js";
import { findCardOfFile, restoreFromCard } from "./devices/shared-cards.js";
import { formatDuration } from "./format.js";
import { getCurrentPlace } from "./place-of.js";
import { saveRecording, saveUnchanged } from "./storage/recordings.js";

const MEGABYTE = 1048576;
const LARGE_FILE_BYTES = 300 * MEGABYTE;
const METADATA_TIMEOUT_MS = 8000;
const EXTENSION = /\.(\w{2,5})$/;
const HEADER_BYTES = 64;
/** Format que le navigateur lit, mais que l'on ne sait pas découper. */
const OTHER_MIME = "audio/x-fichier";

/** Types de fichiers proposés par un champ « fichier ». */
export const AUDIO_FILE_TYPES = "audio/*,.mp3,.m4a,.wav,.aac,.ogg,.opus,.flac,.caf";

/** `key` : fiche où joindre le fichier, facultative. Rend l'enregistrement, ou `null`. */
export async function importAudioFile(file, key) {
  if (file.size > LARGE_FILE_BYTES) {
    const size = Math.round(file.size / MEGABYTE);
    const question =
      `Ce fichier fait ${size} Mo : il prendra autant de place sur cet appareil. ` +
      "L’importer quand même ?";
    if (!(await confirmAction(question))) return null;
  }
  try {
    const card = findCardOfFile(file);
    if (card) return await restore(card, file, key);
    const recording = await createRecording(file);
    if (!recording) {
      notify("Ce fichier n’a pas pu être lu : format audio non reconnu.");
      return null;
    }
    if (key) recording.att = [key];
    await saveRecording(recording);
    toast("📂 Fichier importé", `${recording.name} · ${formatDuration(recording.dur)}`);
    return recording;
  } catch (error) {
    console.error("Import impossible", error);
    notify("Impossible d’importer ce fichier (mémoire pleine ?).");
    return null;
  }
}

/** Il revient d'une autre icône, par Fichiers : avec son nom, sa date et ses morceaux. */
async function restore(card, file, key) {
  const blob = new Blob([await file.arrayBuffer()], { type: card.mime || file.type });
  const recording = restoreFromCard(card, blob);
  if (key) recording.att = [key];
  await saveUnchanged(recording);
  toast("⬇️ Enregistrement récupéré", recording.name || "");
  return recording;
}

/** Un fichier lisible devient un enregistrement, pas encore gardé ; sinon, rien. */
export async function createRecording(file) {
  const mime = await detectMime(file);
  // Copie en mémoire : le fichier choisi peut disparaître (Google Drive, pièce jointe).
  const blob = new Blob([await file.arrayBuffer()], { type: file.type || mime });
  const dur = (await readDuration(blob)) || (await decodeDuration(blob));
  if (!dur) return null;
  const name = file.name.replace(EXTENSION, "").replace(/_+/g, " ").trim() || "Fichier audio";
  const now = Date.now();
  return { id: String(now), t: now, dur, name, blob, mime, imp: 1, sp: getCurrentPlace() };
}

/**
 * Un son à écouter sans le garder : il reste en mémoire vive, jamais dans la base. Rend
 * l'enregistrement, ou `null`. `id` : le même à chaque fois, pour retrouver la boucle et la vitesse.
 */
export async function createTemporaryRecording(file, id) {
  try {
    const recording = await createRecording(file);
    if (recording) return { ...recording, id, isTemporary: true };
  } catch (error) {
    console.error("Lecture impossible", error);
  }
  notify("Ce fichier n’a pas pu être lu : format audio non reconnu.");
  return null;
}

/** Un fichier MP3, AAC ou WAV simple peut être lu et coupé par morceaux. */
async function detectMime(file) {
  const [, extension = ""] = EXTENSION.exec(file.name.toLowerCase()) || [];
  if (/mpeg|mp3/.test(file.type) || extension === "mp3") return "audio/mpeg";
  const header = await file.slice(0, HEADER_BYTES).arrayBuffer();
  const [first, second] = new Uint8Array(header);
  if (extension === "aac" && first === 0xff && (second & 0xf0) === 0xf0) return "audio/aac";
  return isSimpleWav(header) ? "audio/wav" : OTHER_MIME;
}

/** WAV non compressé, mono, 16 bits. */
function isSimpleWav(header) {
  if (header.byteLength < HEADER_BYTES) return false;
  const view = new DataView(header);
  const readName = (offset) => String.fromCharCode(...new Uint8Array(header, offset, 4));
  if (readName(0) !== "RIFF" || readName(12) !== "fmt ") return false;
  const [format, channels, bits] = [20, 22, 34].map((offset) => view.getUint16(offset, true));
  return format === 1 && channels === 1 && bits === 16;
}

/** Durée annoncée par le fichier ; 0 si elle manque. */
async function readDuration(blob) {
  const url = URL.createObjectURL(blob);
  const audio = new Audio();
  const duration = await new Promise((resolve) => {
    setTimeout(() => resolve(0), METADATA_TIMEOUT_MS);
    audio.addEventListener("loadedmetadata", () => resolve(audio.duration));
    audio.addEventListener("error", () => resolve(0));
    audio.preload = "metadata";
    audio.src = url;
  });
  URL.revokeObjectURL(url);
  return Number.isFinite(duration) ? duration : 0;
}

async function decodeDuration(blob) {
  try {
    return (await decodeAudio(await blob.arrayBuffer())).duration;
  } catch {
    return 0;
  }
}
