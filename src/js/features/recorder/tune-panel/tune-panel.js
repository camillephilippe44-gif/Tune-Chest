/** Ce que les enregistrements ont appris d'un morceau, sur sa carte ouverte. */
import { loadTemplates, setTextOrRemove } from "../../../shared/dom.js";
import { createAudioVolume } from "../../../shared/volume/audio-volume.js";
import { openVersionEditor } from "../../../bridges/recorder.js";
import {
  confirmAction,
  findTune,
  playTunes,
  redrawTuneList,
  renderScore,
  saveData,
} from "../../../bridges/common.js";
import { removeWrittenChords } from "../../../shared/music/written-chords.js";
import { rememberDrawnScore } from "../../../shared/score-view/drawn-scores.js";
import { describeDetails } from "../details/details-form.js";
import { formatDuration } from "../format.js";
import { getBaseName } from "../recognition/names.js";
import { replaceTitle } from "../recognition/transcription.js";
import { listRecordingsSafely } from "../storage/recordings.js";
import html from "./tune-panel.html";

const render = loadTemplates(html);

/** Remplit `container` ; il reste vide si le morceau n'est dans aucun enregistrement. */
export async function fillTunePanel(container, tuneId) {
  const tune = findTune(tuneId);
  const versions = tune?.vrs || [];
  if (!tune || !(tune.recs?.length || versions.length)) return;
  const recordings = await listRecordingsSafely();
  const findById = (id) => recordings.find((recording) => recording.id === id);
  const passages = (tune.recs || [])
    .map((passage) => ({ ...passage, recording: findById(passage.d) }))
    .filter(({ recording }) => recording);
  if (!passages.length && !versions.length) return;

  const { content, refs } = render("panel");
  const listen = createListener(refs.audio);
  refs.audio.after(createAudioVolume(refs.audio, { isShared: true }));
  for (const version of versions) {
    const recording = findById(version.d);
    refs.versions.append(createVersion({ tune, version, recording, listen }));
  }
  for (const passage of passages) refs.passages.append(createPassage(passage, listen));
  if (!versions.length) refs.versions.remove();
  if (!passages.length) refs.passages.remove();
  container.addEventListener("click", (event) => event.stopPropagation());
  container.replaceChildren(content);
}

/** Rend `listen(enregistrement, seconde)`. */
function createListener(audio) {
  let url = "";
  return (recording, time) => {
    URL.revokeObjectURL(url);
    url = URL.createObjectURL(recording.blob);
    audio.src = url;
    audio.hidden = false;
    const start = () => {
      audio.currentTime = time;
      audio.play().catch((error) => console.warn("Lecture refusée", error));
    };
    audio.addEventListener("loadedmetadata", start, { once: true });
  };
}

function createPassage({ a: start, recording }, listen) {
  const { refs } = render("passage");
  const link = (recording.links || []).find(({ a }) => a === start);
  const who = link?.who || recording.who;
  const parts = [getBaseName(recording.name), formatDuration(start), who && `🎻 ${who}`];
  refs.passage.textContent = parts.filter(Boolean).join(" · ");
  refs.passage.addEventListener("click", () => listen(recording, start));
  return refs.passage;
}

function createVersion({ tune, version, recording, listen }) {
  const { content, refs } = render("version");
  const melody = () => removeWrittenChords(version.abc);
  // Toucher une note joue la mélodie seule, comme le bouton ▶.
  rememberDrawnScore(refs.score, { playedAbc: melody() });
  refs.facts.textContent = describeVersion(version);
  setTextOrRemove(refs.recording, describeRecording(version));
  setTextOrRemove(refs.note, version.note);
  if (!recording) refs.listen.remove();
  refs.play.addEventListener("click", () => playTunes([melody()]));
  refs.show.addEventListener("click", () => {
    refs.score.hidden = !refs.score.hidden;
    if (!refs.score.hidden) renderScore(refs.score, version.abc);
  });
  refs.listen.addEventListener("click", () => listen(recording, version.a));
  refs.edit.addEventListener("click", () => editVersion(tune, version));
  refs.use.addEventListener("click", () => useVersion(tune, version));
  refs.remove.addEventListener("click", () => removeVersion(tune, version));
  return content;
}

function describeVersion(version) {
  const options = { day: "numeric", month: "short", year: "numeric" };
  const date = new Date(version.rt || version.at).toLocaleDateString("fr-FR", options);
  return [date, describeDetails(version)].filter(Boolean).join(" · ");
}

function describeRecording({ rn: name, d: recordingId, a: start }) {
  if (!name) return "";
  return `· ${name}${recordingId ? ` · ${formatDuration(start)}` : ""}`;
}

function saveAndRedraw() {
  saveData();
  redrawTuneList();
}

function editVersion(tune, version) {
  openVersionEditor(`${tune.title} (version enregistrée)`, version.abc, (abc) => {
    version.abc = abc;
    saveAndRedraw();
  });
}

async function useVersion(tune, version) {
  const question =
    `Remplacer la partition de « ${tune.title} » par cette version ? ` +
    "L’ancienne partition est gardée dans tes versions.";
  if (!(await confirmAction(question))) return;
  const former = {
    id: String(Date.now()),
    at: Date.now(),
    abc: tune.abc,
    rn: "Ancienne partition",
  };
  tune.abc = replaceTitle(version.abc, tune.title);
  tune.vrs.splice(tune.vrs.indexOf(version), 1, former);
  saveAndRedraw();
}

async function removeVersion(tune, version) {
  if (!(await confirmAction("Supprimer cette version ?"))) return;
  tune.vrs = tune.vrs.filter((other) => other !== version);
  if (!tune.vrs.length) delete tune.vrs;
  saveAndRedraw();
}
