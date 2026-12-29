/** Fenêtre de vérification des morceaux reconnus dans un enregistrement. */
import { openDialog } from "../../../../shared/dom.js";
import { createAudioVolume } from "../../../../shared/volume/audio-volume.js";
import { loadMelodyPool, parseAbc } from "../../../../bridges/search.js";
import {
  confirmAction,
  displayTitle,
  getTunes,
  notify,
  stopPlayback,
  toast,
} from "../../../../bridges/common.js";
import { createDetailsForm } from "../../details/details-form.js";
import { nameWithTitles } from "../names.js";
import { forgetScan, getScan } from "../scan-store.js";
import { scanRecording } from "../scan.js";
import { createRecordedVersion, replaceTitle, transcribePassage } from "../transcription.js";
import { findOrAddTune } from "../add-tune.js";
import { setLinks } from "../tune-links.js";
import { render } from "./templates.js";
import { createTrackCard } from "./track-card.js";

const plural = (count, ending = "s") => (count > 1 ? ending : "");

/** Lance d'abord la reconnaissance si elle n'a pas été faite. `onDone` après un changement. */
export async function openReview(recording, onDone) {
  const scan = getScan(recording.id);
  if (!scan?.items) {
    scanRecording(recording.id);
    onDone();
    return;
  }
  const details = await createDetailsForm(recording);
  const { refs } = render("review");
  refs.details.replaceWith(details.content);
  if (!scan.small) refs.smallDatabase.remove();
  if (scan.items.length) refs.empty.remove();

  const close = openAudioDialog(refs, recording);
  const cards = [];
  const readChoices = () => cards.map((card) => card.readChoice()).filter(Boolean);
  const updateName = trackName(refs.name, recording, readChoices);
  const review = createReview(refs, recording, updateName);
  for (const track of scan.items) cards.push(createTrackCard(track, review));
  refs.tracks.append(...cards.map(({ element }) => element));
  updateName();

  refs.restart.addEventListener("click", async () => {
    if (!(await confirmAction("Relancer la reconnaissance de tout l’enregistrement ?"))) return;
    close();
    forgetScan(recording.id);
    scanRecording(recording.id, { restarts: true });
    onDone();
  });
  refs.validate.addEventListener("click", async () => {
    refs.validate.disabled = true;
    details.readInto(recording);
    // La tonalité de chaque piste n’est connue qu’une fois les morceaux chargés.
    await review.findEntry("");
    const choices = readChoices();
    if (choices.some(({ isNew }) => isNew)) refs.validate.textContent = "🎼 Transcription…";
    await validate(review, choices, refs.name.value.trim());
    close();
    onDone();
  });
}

function openAudioDialog({ dialog, close: closeButton, audio }, { blob }) {
  const url = URL.createObjectURL(blob);
  const close = openDialog(dialog, () => {
    audio.pause();
    stopPlayback();
    URL.revokeObjectURL(url);
  });
  audio.src = url;
  audio.after(createAudioVolume(audio, { isShared: true }));
  closeButton.addEventListener("click", close);
  return close;
}

/** Nom proposé d'après les morceaux choisis, tant que la personne n'a rien écrit. */
function trackName(field, recording, readChoices) {
  let isWritten = false;
  field.addEventListener("input", () => {
    isWritten = true;
  });
  return () => {
    const titles = readChoices().map(({ title }) => title);
    if (!isWritten) field.value = nameWithTitles(recording.name, titles);
  };
}

function createReview({ tracks, audio }, recording, onChange) {
  const stopComparisons = () => {
    for (const button of tracks.querySelectorAll(".review-compare .on")) button.click();
  };
  const entries = loadMelodyPool().then((pool) => new Map(pool.map((entry) => [entry.k, entry])));
  entries.catch((error) => console.warn("Base de morceaux", error));
  return {
    recording,
    /** Fiche complète d’un morceau proposé : voir recognition/tune-pool.js. */
    findEntry: async (key) => (await entries.catch(() => new Map())).get(key),
    onChange,
    stopComparisons,
    pauseAudio: () => audio.pause(),
    listen: (time) => {
      stopPlayback();
      stopComparisons();
      audio.currentTime = time;
      audio.play().catch((error) => console.warn("Lecture refusée", error));
    },
  };
}

async function validate({ recording, findEntry }, choices, name) {
  const links = [];
  let newCount = 0;
  for (const choice of choices) {
    const link = choice.isNew
      ? await createTune(recording, choice)
      : await linkTune(choice, findEntry);
    if (!link) continue;
    links.push(link);
    if (choice.isNew) newCount++;
  }
  await setLinks(recording, links, name);
  const count = links.length;
  const result = `${count} morceau${plural(count, "x")} lié${plural(count)}`;
  notify(`✔ « ${recording.name} » : ${result}.`);
  if (!newCount) return;
  const ending = plural(newCount, "x");
  toast(
    `📝 ${newCount} nouveau${ending} morceau${ending}`,
    "En brouillon, à corriger : Mes morceaux → Brouillons",
  );
}

const createLink = ({ a, b, who }, tune, key) => ({
  a,
  b,
  k: key,
  tid: tune.id,
  title: tune.title,
  ...(who ? { who } : {}),
});

async function linkTune(choice, findEntry) {
  const entry = await findEntry(choice.k);
  const tune = entry && findOrAddTune(entry, choice);
  return tune && createLink(choice, tune, choice.k);
}

/** Crée le morceau en brouillon, avec la partition tirée de l'enregistrement. */
async function createTune(recording, choice) {
  const abc = choice.abc || (await transcribePassage(recording, choice));
  const [tune] = abc ? parseAbc(replaceTitle(abc, choice.title)) : [];
  if (!tune) return null;
  Object.assign(tune, {
    title: displayTitle(choice.title),
    added: Date.now(),
    draft: 1,
    vrs: [createRecordedVersion(recording, choice, abc)],
  });
  getTunes().push(tune);
  return createLink(choice, tune, `m|${tune.id}`);
}
