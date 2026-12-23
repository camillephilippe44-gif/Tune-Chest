/** Partition d'un passage d'enregistrement : une première écoute automatique, à corriger ensuite. */
import { keepMelody } from "../../../shared/audio/band-filter.js";
import { createRandomId } from "../../../shared/ids.js";
import { transcribe } from "../../../shared/legacy-recorder.js";
import { ANALYSIS_RATE, readSamples, toAnalysisRate } from "../audio/samples.js";
import { getBaseName } from "./names.js";

const LONGEST_SECONDS = 60;
const DETAILS = ["ctx", "where", "note"];

/** Rend le texte ABC, ou `null` si trop peu de notes sont nettes. */
export async function transcribePassage(recording, { a: from, b: to }) {
  try {
    const passage = await readSamples(recording, from, Math.min(to, from + LONGEST_SECONDS));
    return await transcribe(keepMelody(toAnalysisRate(passage), ANALYSIS_RATE));
  } catch (error) {
    console.warn("Transcription impossible", error);
    return null;
  }
}

export const replaceTitle = (abc, title) => abc.replace(/^T:.*$/m, `T:${title}`);

/** Version gardée sur la fiche du morceau, avec les infos de l'enregistrement. */
export function createRecordedVersion(recording, { title, a, b, who }, abc) {
  const written = DETAILS.filter((name) => recording[name]);
  const details = Object.fromEntries(written.map((name) => [name, recording[name]]));
  const musician = who || recording.who;
  return {
    id: createRandomId("v"),
    at: Date.now(),
    abc: replaceTitle(abc, title),
    d: recording.id,
    a,
    b,
    rn: getBaseName(recording.name),
    rt: recording.t,
    ...details,
    ...(musician ? { who: musician } : {}),
  };
}
