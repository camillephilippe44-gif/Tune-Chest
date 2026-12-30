/** Carte d'une vidéo : son nom ; dépliée, le film, sa vitesse, et le cours auquel elle est jointe. */
import { allowPlayback } from "../../shared/playback/audio-session.js";
import { askText, confirmAction, notify } from "../../bridges/common.js";
import { isSoundRecording, listLessons } from "../../bridges/videos.js";
import { formatDuration, formatMegabytes } from "../../shared/media-format.js";
import { addOptions } from "../../shared/dom.js";
import { shareFile } from "../../shared/share-file.js";
import { deleteVideo, readFilm, saveVideo } from "./storage.js";
import { render } from "./templates.js";

const FORBIDDEN = /[^\wÀ-ÿ -]/g;
/** Une durée infinie devient connue quand on demande la fin du film. */
const VERY_FAR = 1e7;

const openIds = new Set();
export const unfold = (id) => openIds.add(id);

/** `redraw` : la liste a changé. */
export function createVideoCard(video, redraw) {
  const { card, toggle, name, facts } = render("video-card").refs;
  let closeFilm = null;
  name.textContent = video.name;
  facts.textContent = describe(video);
  const show = () => {
    const isOpen = openIds.has(video.id);
    card.classList.toggle("is-open", isOpen);
    toggle.setAttribute("aria-expanded", isOpen);
    closeFilm?.();
    closeFilm = isOpen ? openContent(card, video, redraw) : null;
  };
  toggle.addEventListener("click", () => {
    if (!openIds.delete(video.id)) openIds.add(video.id);
    show();
  });
  show();
  return card;
}

const describe = ({ dur, t: date, sz: size }) =>
  [dur && formatDuration(dur), new Date(date).toLocaleDateString("fr-FR"), formatMegabytes(size)]
    .filter(Boolean)
    .join(" · ");

/** Rend la fonction qui la referme. */
function openContent(card, video, redraw) {
  const { content, ...refs } = render("video-content").refs;
  const film = createPlayer(refs, video);
  mountLesson(refs.lesson, video, redraw);
  refs.rename.addEventListener("click", async () => {
    const newName = (await askText("Nom de la vidéo", video.name))?.trim();
    if (!newName) return;
    video.name = newName;
    await saveVideo(video);
    redraw();
  });
  refs.share.addEventListener("click", () => share(video));
  refs.remove.addEventListener("click", async () => {
    const question = `Supprimer « ${video.name} » ? Elle sera effacée de cet appareil.`;
    if (!(await confirmAction(question))) return;
    film.close();
    await deleteVideo(video.id);
    openIds.delete(video.id);
    redraw();
  });
  card.append(content);
  return () => {
    film.close();
    content.remove();
  };
}

function createPlayer({ film, speeds }, { id }) {
  let url = null;
  let isClosed = false;
  readFilm(id).then((blob) => {
    if (!blob) notify("Cette vidéo est introuvable sur cet appareil.");
    if (!blob || isClosed) return;
    url = URL.createObjectURL(blob);
    film.src = url;
  });
  film.addEventListener("loadedmetadata", () => {
    if (Number.isFinite(film.duration)) return;
    film.addEventListener("durationchange", () => (film.currentTime = 0), { once: true });
    film.currentTime = VERY_FAR;
  });
  film.addEventListener("play", () => {
    if (!isSoundRecording()) allowPlayback();
  });
  // La hauteur des notes ne change pas quand on ralentit.
  film.preservesPitch = film.webkitPreservesPitch = true;
  speeds.addEventListener("click", ({ target }) => {
    const { speed } = target.dataset;
    if (!speed) return;
    film.defaultPlaybackRate = Number(speed);
    film.playbackRate = Number(speed);
    for (const button of speeds.querySelectorAll("button"))
      button.classList.toggle("on", button === target);
  });
  return {
    close() {
      isClosed = true;
      film.pause();
      film.removeAttribute("src");
      film.load();
      if (url) URL.revokeObjectURL(url);
    },
  };
}

function mountLesson(select, video, redraw) {
  const lessons = listLessons();
  if (video.ls && !lessons.some(({ value }) => value === video.ls)) {
    lessons.push({ value: video.ls, label: "Cours supprimé" });
  }
  // Sans aucun cours, rien à joindre.
  if (!lessons.length) {
    select.remove();
    return;
  }
  addOptions(select, lessons);
  select.value = video.ls || "";
  select.addEventListener("change", async () => {
    video.ls = select.value;
    await saveVideo(video);
    redraw();
  });
}

function getExtension(mime) {
  if (/webm/.test(mime)) return "webm";
  return /quicktime/.test(mime) ? "mov" : "mp4";
}

async function share({ id, name, mime }) {
  const blob = await readFilm(id);
  if (!blob) return;
  await shareFile(blob, `${name.replace(FORBIDDEN, "").trim()}.${getExtension(mime)}`, mime);
}
