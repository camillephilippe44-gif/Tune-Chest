/** Une nouvelle vidéo : filmée ici, ou choisie dans Photos ou Fichiers. */
import { confirmAction, notify, toast } from "../../bridges/common.js";
import { openActionSheet } from "../../bridges/videos.js";
import { formatDuration } from "../../shared/media-format.js";
import { canFilm } from "./camera.js";
import { openFilmingWindow } from "./filming-window.js";
import { FILMED, IMPORTED } from "./list-filters.js";
import { addVideo } from "./storage.js";

const MEGABYTE = 1048576;
const LARGE_FILE_BYTES = 300 * MEGABYTE;
const METADATA_TIMEOUT_MS = 8000;
const NOT_KEPT = "La vidéo n’a pas pu être gardée (mémoire pleine ?).";

/** `lessonId` : cours auquel la joindre. `onAdded(video)` : elle est gardée. */
export function film(lessonId, onAdded) {
  if (!canFilm()) {
    chooseFile(lessonId, onAdded);
    return;
  }
  openFilmingWindow(({ blob, dur, mime }) =>
    keep({ blob, dur, mime, lessonId, src: FILMED }, onAdded),
  );
}

/** `onWatch(file)` : proposer aussi de la regarder sans la garder. */
export function chooseFile(lessonId, onAdded, onWatch) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "video/*";
  input.addEventListener("change", () => {
    const [file] = input.files;
    if (!file) return;
    const keepFile = () => importFile(file, lessonId, onAdded);
    if (onWatch) askWhatToDo(file, keepFile, () => onWatch(file));
    else keepFile();
  });
  input.click();
}

const askWhatToDo = ({ name }, keepFile, watch) =>
  openActionSheet(name, [
    {
      label: "👁 Travailler sans la garder",
      detail: "Rien n’est copié : elle disparaît en fermant l’appli",
      action: watch,
    },
    {
      label: "📥 Garder dans l’appli",
      detail: "Une copie sur cet appareil, avec ses boucles",
      action: keepFile,
    },
  ]);

const askAboutSize = (size) =>
  `Cette vidéo fait ${size} Mo : elle prendra autant de place sur cet appareil. L’importer quand même ?`;

async function importFile(file, lessonId, onAdded) {
  if (file.size > LARGE_FILE_BYTES) {
    const size = Math.round(file.size / MEGABYTE);
    if (!(await confirmAction(askAboutSize(size)))) return;
  }
  const dur = await readDuration(file);
  const name = file.name.replace(/\.\w{2,5}$/, "").replace(/_+/g, " ");
  const mime = file.type || "video/mp4";
  keep({ blob: file, dur, mime, name, lessonId, src: IMPORTED }, onAdded);
}

/** Une vidéo du dossier commun (js/features/common-folder/), avec le numéro qu'elle avait. */
export async function restoreFile(file, { id, name }) {
  const now = Date.now();
  const video = {
    ...{ id: id || String(now), t: Number(id) || now, dur: await readDuration(file) },
    ...{ name: name || createName(new Date(now)), mime: file.type || "video/mp4" },
    ...{ sz: file.size, ls: "", src: id ? FILMED : IMPORTED },
  };
  await addVideo(video, file);
  return video;
}

async function keep({ blob, dur, mime, name, lessonId, src }, onAdded) {
  const now = Date.now();
  const video = {
    ...{ id: String(now), t: now, dur, name: name || createName(new Date(now)) },
    ...{ mime, sz: blob.size, ls: lessonId || "", src },
  };
  try {
    await addVideo(video, blob);
    toast("🎥 Vidéo gardée", `${video.name} · ${formatDuration(dur)}`);
    onAdded(video);
  } catch (error) {
    console.error("Vidéo non gardée", error);
    notify(NOT_KEPT);
  }
}

function createName(date) {
  const day = date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  const time = date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return `Vidéo du ${day} à ${time}`;
}

/** Durée annoncée par le fichier ; 0 si elle manque. */
async function readDuration(blob) {
  const url = URL.createObjectURL(blob);
  const video = document.createElement("video");
  const duration = await new Promise((resolve) => {
    setTimeout(() => resolve(0), METADATA_TIMEOUT_MS);
    video.addEventListener("loadedmetadata", () => resolve(video.duration));
    video.addEventListener("error", () => resolve(0));
    video.preload = "metadata";
    video.src = url;
  });
  URL.revokeObjectURL(url);
  return Number.isFinite(duration) ? duration : 0;
}
