/** Vidéos d'un cours, sur sa carte : les revoir, ou filmer. */
import { goToTab } from "../../bridges/common.js";
import { unfold } from "./folding-card.js";
import { film } from "./new-video.js";
import { listVideos } from "./storage.js";
import { render } from "./templates.js";

export function createLessonVideos(lessonId) {
  const { row, film: filmButton } = render("lesson-videos").refs;
  const draw = async () => {
    const videos = (await listVideos()).filter(({ ls }) => ls === lessonId);
    filmButton.before(...videos.map(createLink));
  };
  filmButton.addEventListener("click", () =>
    film(lessonId, (video) => filmButton.before(createLink(video))),
  );
  draw();
  return row;
}

function createLink({ id, name }) {
  const { button, name: label } = render("lesson-video").refs;
  label.textContent = name;
  button.addEventListener("click", () => {
    unfold(id);
    goToTab("vid");
  });
  return button;
}
