/** Onglet Vidéos : filmer un passage du cours, et le revoir plus lentement. */
import { getActiveTab, showScreen } from "../../bridges/common.js";
import { formatMegabytes } from "../../shared/media-format.js";
import { createVideoCard, unfold } from "./card.js";
import { chooseFile, film } from "./new-video.js";
import { listVideos } from "./storage.js";
import { render } from "./templates.js";

export async function showVideos() {
  const { content, refs } = render("screen");
  const onAdded = ({ id }) => {
    unfold(id);
    redraw();
  };
  refs.film.addEventListener("click", () => film("", onAdded));
  refs.choose.addEventListener("click", () => chooseFile("", onAdded));
  showScreen(content);

  const videos = await listVideos();
  if (!refs.list.isConnected) return;
  refs.empty.hidden = videos.length > 0;
  refs.summary.hidden = !videos.length;
  const size = videos.reduce((total, { sz }) => total + sz, 0);
  refs.size.textContent = `${videos.length} · ${formatMegabytes(size)} sur cet appareil`;
  refs.list.append(...videos.map((video) => createVideoCard(video, redraw)));
}

const redraw = () => getActiveTab() === "vid" && showVideos();
