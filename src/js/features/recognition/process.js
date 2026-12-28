/** De l'enregistrement ou du fichier jusqu'aux résultats, en disant où l'on en est. */
import { raiseVolume } from "../../shared/audio/auto-gain.js";
import { confirmAction } from "../../bridges/common.js";
import { downloadTheSession, loadTuneDatabases } from "../../bridges/search.js";
import { analyze } from "./analysis.js";
import { ANALYSIS_RATE, decodeAudio } from "./audio/decode.js";
import { recognition } from "./state.js";

const SHORTEST_SECONDS = 5;
/** Durée analysée à partir du point choisi dans un enregistrement. */
const PASSAGE_SECONDS = 45;
const DOWNLOAD_QUESTION =
  "La base The Session n’est pas encore téléchargée (environ 20 Mo). " +
  "La télécharger pour comparer avec tous les morceaux ?";

const isTooShort = (samples) => samples.length < SHORTEST_SECONDS * ANALYSIS_RATE;

/** `display` : `{ say(message), showProgress(part ou null), showResults() }`. */
export const processRecording = (samples, display) => run(async () => samples, 0, display);
/** `from` : début du passage à reconnaître, en secondes ; 0 pour tout le fichier. */
export const processFile = (bytes, from, display) => run(() => decodeAudio(bytes), from, display);

async function run(readSamples, from, display) {
  if (recognition.isBusy) return;
  recognition.isBusy = true;
  display.showProgress(0);
  try {
    await recognize(await readSamples(), from, display);
  } catch (error) {
    console.error("Analyse impossible", error);
    display.say(`Analyse impossible : ${error?.message || error}`);
  } finally {
    recognition.isBusy = false;
    display.showProgress(null);
  }
}

async function recognize(recorded, from, display) {
  if (isTooShort(recorded)) {
    display.say("Enregistrement trop court (10 s minimum conseillées).");
    return;
  }
  if (!recognition.isTranscribing) await proposeDownload(display);
  const start = Math.floor(from * ANALYSIS_RATE);
  const end = from ? start + PASSAGE_SECONDS * ANALYSIS_RATE : recorded.length;
  const passage = recorded.subarray(start, end);
  if (isTooShort(passage)) {
    display.say("Passage trop court (au moins 5 s après le point choisi).");
    return;
  }
  // Certains micros sont si faibles que les notes passeraient pour du silence.
  const samples = raiseVolume(passage);
  const { rhythm, key, isTranscribing } = recognition;
  const options = { rhythm, key, isTranscribing };
  const analysis = await analyze(samples, options, (part, message) => {
    display.showProgress(part);
    if (message) display.say(message);
  });
  display.say("");
  // On a pu passer à l'autre écran pendant l'analyse.
  if (recognition.isTranscribing !== isTranscribing) return;
  recognition.analysis = analysis;
  display.showResults();
}

async function proposeDownload({ say }) {
  if ((await loadTuneDatabases()).length || !(await confirmAction(DOWNLOAD_QUESTION))) return;
  say("Téléchargement de la base The Session…");
  try {
    await downloadTheSession();
  } catch (error) {
    console.warn("Base The Session", error);
    say("Téléchargement impossible, comparaison avec tes morceaux seulement.");
  }
}
