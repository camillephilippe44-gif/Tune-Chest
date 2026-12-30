/** Carte d'une vidéo en ligne : YouTube se travaille ici, les autres sites s'ouvrent chez eux. */
import { askText, confirmAction, saveData } from "../../../bridges/common.js";
import { openSiteLink } from "../../../bridges/videos.js";
import { changeMyVideo, removeMyVideo } from "./collection.js";
import { describeLink, YOUTUBE } from "../../../shared/links.js";
import { createFoldingCard } from "../folding-card.js";
import { mountStar } from "../star.js";
import { createControls } from "../practice/controls.js";
import { render } from "../templates.js";
import { openYoutubeFilm } from "./youtube-film.js";

const ONLY_ON_YOUTUBE = "Cette vidéo ne peut être lue que sur YouTube : touche ↗.";
const OFFLINE = "Il faut du réseau pour lire cette vidéo.";
const NOT_YOUTUBE =
  "Ce site ne permet pas de ralentir ses vidéos ici. Enregistre l’écran pendant qu’elle joue, " +
  "puis touche 📂 Importer.";
const SHORT = /\/shorts\//;

export function createOnlineCard(video, { redraw, onStar }) {
  const { site } = describeLink(video.u) || {};
  return createFoldingCard(
    { id: video.id, name: video.n, facts: site || "", symbol: "🔗", isStarred: video.st },
    (card, close) => openContent(card, video, { close, redraw, onStar }),
  );
}

/** Rend la fonction qui la referme. */
function openContent(card, video, { close, redraw, onStar }) {
  const { content, ...refs } = render("video-online").refs;
  const { site, source } = describeLink(video.u) || {};
  const save = (changes) => {
    changeMyVideo(video.id, changes);
    Object.assign(video, changes);
    saveData();
  };
  card.append(content);
  const stop = site === YOUTUBE && source ? play() : explain(NOT_YOUTUBE);

  mountStar(refs.star, card, video, { save, onChange: onStar });
  refs.open.addEventListener("click", () => openSiteLink(video.u));
  refs.rename.addEventListener("click", async () => {
    const name = (await askText("Nom de la vidéo", video.n))?.trim();
    if (!name) return;
    save({ n: name });
    redraw();
  });
  refs.remove.addEventListener("click", async () => {
    if (!(await confirmAction(`Retirer « ${video.n} » de ta collection ?`))) return;
    close();
    removeMyVideo(video.id);
    saveData();
    redraw();
  });
  return () => {
    stop();
    content.remove();
  };

  function play() {
    if (!navigator.onLine) return explain(OFFLINE);
    refs.frame.classList.toggle("is-portrait", SHORT.test(video.u));
    const film = openYoutubeFilm(refs.frame, source, () => showMessage(ONLY_ON_YOUTUBE));
    const { element, stop: stopControls } = createControls(film, video, save);
    refs.tools.before(element);
    return () => {
      stopControls();
      film.close();
    };
  }
  function explain(text) {
    refs.frame.remove();
    showMessage(text);
    return () => {};
  }
  function showMessage(text) {
    refs.message.textContent = text;
    refs.message.hidden = false;
  }
}
