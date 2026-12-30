/** Un fichier dans la liste : sa case à cocher, sa taille, et de quoi l'ouvrir avant de l'effacer. */
import { openRecordingCard, openVideoCard } from "../../bridges/storage-space.js";
import { formatDuration, formatMegabytes } from "../../shared/media-format.js";
import { VIDEO } from "./files.js";
import { render } from "./templates.js";

export function createFileRow(file, recordings, onCheck) {
  const { row, box, icon, name, size, facts, attached, open } = render("file").refs;
  const isVideo = file.kind === VIDEO;
  icon.textContent = isVideo ? "🎥" : "🔴";
  name.textContent = file.name;
  size.textContent = formatMegabytes(file.size);
  const day = new Date(file.date).toLocaleDateString("fr-FR");
  facts.textContent = [day, file.length && formatDuration(file.length)].filter(Boolean).join(" · ");
  if (!file.isAttached) attached.remove();
  box.addEventListener("change", () => onCheck(box.checked));
  open.addEventListener("click", () => {
    if (isVideo) openVideoCard(file.id);
    else openRecordingCard(recordings.find(({ id }) => id === file.id));
  });
  return row;
}
