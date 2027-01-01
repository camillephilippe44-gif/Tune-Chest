/**
 * Écran Vidéos : travailler une vidéo en ligne, filmée ou importée, plus lentement et en boucle.
 * Dans Teach, à côté des audios ; ailleurs, dans Apprendre ou depuis le dictaphone.
 */
import { getActiveTab, getSpace, showScreen } from "../../bridges/common.js";
import { createFolderButton } from "../../bridges/common-folder.js";
import { listMyVideos } from "./online/collection.js";
import { TEACHING } from "../../shared/apps.js";
import { formatMegabytes } from "../../shared/media-format.js";
import { createPassingCard, createVideoCard, PASSING } from "./card.js";
import { createFilterBar, forgetFilters } from "./filter-bar.js";
import { takeRequest, unfold } from "./folding-card.js";
import { findKind, ONLINE } from "./list-filters.js";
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
  refs.folder.append(createFolderButton(redraw));
  showScreen(content);

  const kept = await listVideos();
  if (!refs.list.isConnected) return;
  const options = { redraw, onStar: () => filterBar.refresh() };
  const videos = [
    ...kept.map((video) => describeKept(video, createVideoCard(video, options))),
    ...listMyVideos().map((video) => describeOnline(video, createOnlineCard(video, options))),
  ];
  if (takeRequest()) forgetFilters();
  const filterBar = createFilterBar(videos, refs.list);
  refs.filters.replaceWith(filterBar.element);
  refs.empty.hidden = videos.length > 0 || Boolean(passing);
  refs.summary.hidden = !videos.length;
  const size = kept.reduce((total, { sz }) => total + sz, 0);
  refs.size.textContent = kept.length
    ? `${videos.length} · ${formatMegabytes(size)} sur cet appareil`
    : videos.length;
  if (passing) refs.passing.append(createPassingCard(passing, forgetPassing));
}

/** Ce que lisent les filtres (list-filters.js). */
const describeKept = (video, card) => ({
  ...{ card, name: video.name, t: video.t, lesson: video.ls },
  kind: findKind(video),
  isStarred: () => Boolean(video.st),
});
const describeOnline = (video, card) => ({
  ...{ card, name: video.n, t: video.t, lesson: "" },
  kind: ONLINE,
  isStarred: () => Boolean(video.st),
});

function forgetPassing() {
  passing = null;
  redraw();
}

const redraw = () => getActiveTab() === "vid" && showVideos();
