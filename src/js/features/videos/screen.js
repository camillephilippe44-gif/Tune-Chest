/**
 * Écran Vidéos : travailler une vidéo en ligne, filmée ou importée, plus lentement et en boucle.
 * Dans Teach, un onglet ; dans ReelMate, depuis Outils ou le dictaphone.
 */
import { getActiveTab, getSpace, showScreen } from "../../bridges/common.js";
import { listMyVideos } from "./online/collection.js";
import { TEACHING } from "../../shared/apps.js";
import { formatMegabytes } from "../../shared/media-format.js";
import { createPassingCard, createVideoCard, PASSING } from "./card.js";
import { unfold } from "./folding-card.js";
import { chooseFile, film } from "./new-video.js";
import { askOnlineVideo } from "./online/add-online.js";
import { createOnlineCard } from "./online/online-card.js";
import { listVideos } from "./storage.js";
import { render } from "./templates.js";

/** Film du téléphone que l'on regarde sans le garder. */
let passing = null;

export async function showVideos() {
  const { content, refs } = render("screen");
  const show = (id) => {
    unfold(id);
    redraw();
  };
  const showAdded = ({ id }) => show(id);
  refs.online.addEventListener("click", () => askOnlineVideo(show));
  refs.film.addEventListener("click", () => film("", showAdded));
  refs.choose.addEventListener("click", () =>
    chooseFile("", showAdded, (file) => {
      passing = file;
      show(PASSING);
    }),
  );
  (getSpace() === TEACHING ? refs.forAll : refs.forLessons).remove();
  showScreen(content);

  const kept = await listVideos();
  if (!refs.list.isConnected) return;
  const videos = [
    ...kept.map((video) => ({ t: video.t, create: () => createVideoCard(video, redraw) })),
    ...listMyVideos().map((video) => ({
      t: video.t,
      create: () => createOnlineCard(video, redraw),
    })),
  ].sort((a, b) => b.t - a.t);
  refs.empty.hidden = videos.length > 0 || Boolean(passing);
  refs.summary.hidden = !videos.length;
  const size = kept.reduce((total, { sz }) => total + sz, 0);
  refs.size.textContent = kept.length
    ? `${videos.length} · ${formatMegabytes(size)} sur cet appareil`
    : videos.length;
  if (passing) refs.passing.append(createPassingCard(passing, forgetPassing));
  refs.list.append(...videos.map(({ create }) => create()));
}

function forgetPassing() {
  passing = null;
  redraw();
}

const redraw = () => getActiveTab() === "vid" && showVideos();
