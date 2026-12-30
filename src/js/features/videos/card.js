/** Carte d'une vidéo : son nom ; dépliée, le film, sa vitesse, et le cours auquel elle est jointe. */
import { askText, confirmAction, translate } from "../../bridges/common.js";
import { listLessons } from "../../bridges/videos.js";
import { formatDuration, formatMegabytes } from "../../shared/media-format.js";
import { addOptions } from "../../shared/dom.js";
import { shareFile } from "../../shared/share-file.js";
import { createFoldingCard } from "./folding-card.js";
import { createControls } from "./practice/controls.js";
import { openElementFilm } from "./practice/element-film.js";
import { deleteVideo, readFilm, saveVideo } from "./storage.js";
import { render } from "./templates.js";

const FORBIDDEN = /[^\wÀ-ÿ -]/g;
export const PASSING = "passing";

/** `redraw` : la liste a changé. */
export const createVideoCard = (video, redraw) =>
  createFoldingCard({ id: video.id, name: video.name, facts: describe(video) }, (card, close) =>
    openContent(card, video, { close, redraw }),
  );

/** Film du téléphone regardé sans être gardé ; `forget` : on n'en veut plus. */
export function createPassingCard(file, forget) {
  const facts = `${translate("Pas gardée")} · ${formatMegabytes(file.size)}`;
  return createFoldingCard({ id: PASSING, name: file.name, facts }, (card) => {
    const { content, ...refs } = render("video-content").refs;
    refs.tools.remove();
    const film = openElementFilm(refs.film, async () => file);
    const { element, stop } = createControls(film, {}, () => {});
    const { button } = render("video-forget").refs;
    button.addEventListener("click", forget);
    content.append(element, button);
    card.append(content);
    return () => {
      stop();
      film.close();
      content.remove();
    };
  });
}

const describe = ({ dur, t: date, sz: size }) =>
  [dur && formatDuration(dur), new Date(date).toLocaleDateString("fr-FR"), formatMegabytes(size)]
    .filter(Boolean)
    .join(" · ");

/** Rend la fonction qui la referme. */
function openContent(card, video, { close, redraw }) {
  const { content, ...refs } = render("video-content").refs;
  const film = openElementFilm(refs.film, () => readFilm(video.id));
  const { element, stop } = createControls(film, video, (changes) => {
    Object.assign(video, changes);
    saveVideo(video);
  });
  refs.tools.before(element);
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
    close();
    await deleteVideo(video.id);
    redraw();
  });
  card.append(content);
  return () => {
    stop();
    film.close();
    content.remove();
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
