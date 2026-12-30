/** ⭐ Mettre une vidéo de côté, pour la retrouver avec le filtre du même nom. */
export const showStar = (card, isStarred) => card.classList.toggle("is-starred", isStarred);

/** `video.st` : 1 si elle est mise de côté. `save(changes)`, puis `onChange()`. */
export function mountStar(button, card, video, { save, onChange }) {
  const show = () => {
    button.setAttribute("aria-pressed", Boolean(video.st));
    button.classList.toggle("on", Boolean(video.st));
    showStar(card, Boolean(video.st));
  };
  button.addEventListener("click", () => {
    video.st = video.st ? 0 : 1;
    save({ st: video.st });
    show();
    onChange();
  });
  show();
}
