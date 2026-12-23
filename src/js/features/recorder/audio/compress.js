/** Compression d'un enregistrement WAV en MP3 : 8 à 10 fois moins de place. */
import { getQuality } from "../capture/quality.js";
import { isWav } from "../format.js";
import { findRecording, saveUnchanged } from "../storage/recordings.js";
import { convertWavToMp3 } from "./mp3.js";

/** Rend l'enregistrement compressé, ou `null` si rien n'a changé. */
export async function compressRecording(id) {
  const recording = await findRecording(id);
  if (!recording || !isWav(recording)) return null;
  const blob = await convertSafely(recording.blob);
  if (!blob?.size || blob.size >= recording.blob.size) return null;
  Object.assign(recording, { wsz: recording.blob.size, blob, mime: "audio/mpeg" });
  await saveUnchanged(recording);
  return recording;
}

async function convertSafely(blob) {
  try {
    return await convertWavToMp3(blob, getQuality().bitRate);
  } catch (error) {
    console.warn("Compression impossible", error);
    return null;
  }
}
