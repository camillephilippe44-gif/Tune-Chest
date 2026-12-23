/** Fenêtre « Modifier l'enregistrement » : nom, infos, qui joue quoi, compression, volume. */
import { openDialog } from "../../../shared/dom.js";
import { notify } from "../../../bridges/common.js";
import { compressRecording } from "../audio/compress.js";
import { normalizeWav } from "../audio/wav.js";
import { formatDuration, formatMegabytes, isWav } from "../format.js";
import { saveRecording } from "../storage/recordings.js";
import { createDetailsForm } from "./details-form.js";
import { render } from "./templates.js";

export async function openEditDialog(recording, onSaved) {
  const details = await createDetailsForm(recording, { isOpen: true });
  const { refs } = render("edit-dialog");
  const close = openDialog(refs.dialog);
  refs.close.addEventListener("click", close);
  refs.name.value = recording.name;
  refs.details.replaceWith(details.content);
  const savePlayers = mountPlayers(refs.players, recording.links || []);
  mountSoundTools(refs, recording);

  refs.save.addEventListener("click", async () => {
    recording.name = refs.name.value.trim() || recording.name;
    details.readInto(recording);
    savePlayers();
    await saveRecording(recording);
    close();
    onSaved();
  });
}

/** Un champ « joué par… » par morceau reconnu. Rend la fonction qui les enregistre. */
function mountPlayers(container, links) {
  if (!links.length) {
    container.remove();
    return () => {};
  }
  const fields = links.map((link) => {
    const { content, refs } = render("tune-player");
    refs.time.textContent = formatDuration(link.a);
    refs.title.textContent = link.title;
    refs.who.value = link.who || "";
    container.append(content);
    return refs.who;
  });
  return () => {
    links.forEach((link, index) => {
      const who = fields[index].value.trim();
      if (who) link.who = who;
      else delete link.who;
    });
  };
}

function mountSoundTools({ compressing, compress, normalizing, normalize }, recording) {
  if (!isWav(recording)) compressing.remove();
  if (!isWav(recording) || recording.norm) normalizing.remove();
  compress.addEventListener("click", () => compressHere(compress, recording));
  normalize.addEventListener("click", () => normalizeHere(normalize, recording));
}

async function compressHere(button, recording) {
  const label = button.textContent;
  const sizeBefore = recording.blob.size;
  button.disabled = true;
  button.textContent = "🗜 Compression…";
  const compressed = await compressRecording(recording.id);
  if (!compressed) {
    button.disabled = false;
    button.textContent = label;
    notify("Compression impossible sur cet appareil.");
    return;
  }
  const { blob, mime, wsz } = compressed;
  Object.assign(recording, { blob, mime, wsz });
  button.textContent = `✔ ${formatMegabytes(sizeBefore)} → ${formatMegabytes(blob.size)}`;
}

async function normalizeHere(button, recording) {
  const label = button.textContent;
  button.disabled = true;
  button.textContent = "🔊 Normalisation…";
  try {
    const { blob, gain } = await normalizeWav(recording.blob);
    Object.assign(recording, { blob, norm: Math.round(gain * 100) / 100 });
    await saveRecording(recording);
    button.textContent = gain > 1 ? `✔ Volume ×${gain.toFixed(1)}` : "✔ Déjà au bon niveau";
  } catch (error) {
    console.warn("Normalisation impossible", error);
    button.disabled = false;
    button.textContent = label;
    notify("Normalisation impossible.");
  }
}
