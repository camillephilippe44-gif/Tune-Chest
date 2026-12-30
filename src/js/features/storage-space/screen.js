/** Écran Stockage : total, puis les fichiers, à cocher pour les supprimer ensemble. */
import { hasSeveralApps } from "../../bridges/access.js";
import { confirmAction, getActiveTab, notify, showScreen, toast } from "../../bridges/common.js";
import {
  createCompression,
  eraseRecording,
  eraseVideo,
  listRecordings,
  listVideos,
} from "../../bridges/storage-space.js";
import { getAppName } from "../../shared/apps.js";
import { setCssVariables } from "../../shared/dom.js";
import { formatMegabytes } from "../../shared/media-format.js";
import { arrangeFiles, BIGGEST, listFiles, SOUND, sumSizes, VIDEO } from "./files.js";
import { createFileRow } from "./file-row.js";
import { render } from "./templates.js";

const STORAGE_TAB = "sto";
const ERASE = { [SOUND]: eraseRecording, [VIDEO]: eraseVideo };

const choice = { kind: "", order: BIGGEST };

export async function showStorageScreen() {
  let recordings = [];
  let videos = [];
  try {
    [recordings, videos] = await Promise.all([listRecordings(), listVideos()]);
  } catch (error) {
    console.warn("Stockage illisible", error);
    notify("Les fichiers n’ont pas pu être lus.");
  }
  if (getActiveTab() !== STORAGE_TAB) return;
  const files = listFiles(recordings, videos);
  const { content, refs } = render("screen");
  fillTotal(refs, files);
  refs.compression.replaceWith(createCompression(recordings, showStorageScreen));
  if (files.length) {
    refs.empty.remove();
    mountList(refs, files, recordings);
  } else {
    refs.files.remove();
    refs.summary.remove();
  }
  showScreen(content);
}

function fillTotal({ total, app, bar, sounds, videos }, files) {
  const [soundFiles, videoFiles] = [SOUND, VIDEO].map((kind) =>
    files.filter((file) => file.kind === kind),
  );
  const size = sumSizes(files);
  total.textContent = formatMegabytes(size);
  // Sur iPhone, chaque appli installée garde ses propres fichiers.
  if (hasSeveralApps()) app.textContent = getAppName();
  else app.parentElement.remove();
  if (size) setCssVariables(bar, { "--sounds": `${(100 * sumSizes(soundFiles)) / size}%` });
  else bar.remove();
  sounds.textContent = `${soundFiles.length} · ${formatMegabytes(sumSizes(soundFiles))}`;
  videos.textContent = `${videoFiles.length} · ${formatMegabytes(sumSizes(videoFiles))}`;
}

function mountList({ kind, order, list, actions, remove }, files, recordings) {
  const checked = new Set();
  kind.value = choice.kind;
  order.value = choice.order;
  const drawActions = () => {
    actions.hidden = !checked.size;
    remove.textContent = `🗑 Supprimer ${checked.size} · ${formatMegabytes(sumSizes([...checked]))}`;
  };
  const draw = () => {
    // Ce qui n'est plus sous les yeux ne doit pas partir avec le reste.
    checked.clear();
    const shown = arrangeFiles(files, choice);
    list.replaceChildren(
      ...shown.map((file) =>
        createFileRow(file, recordings, (isChecked) => {
          if (isChecked) checked.add(file);
          else checked.delete(file);
          drawActions();
        }),
      ),
    );
    drawActions();
  };
  for (const [name, select] of Object.entries({ kind, order })) {
    select.addEventListener("change", () => {
      choice[name] = select.value;
      draw();
    });
  }
  remove.addEventListener("click", () => eraseFiles([...checked], remove));
  draw();
}

const askToErase = (count, size) =>
  `Supprimer ${count} fichier(s), ${size} ? Ils seront effacés de cet appareil pour de bon.`;

async function eraseFiles(files, button) {
  const size = formatMegabytes(sumSizes(files));
  if (!(await confirmAction(askToErase(files.length, size)))) return;
  button.disabled = true;
  let count = 0;
  try {
    for (const { id, kind } of files) {
      await ERASE[kind](id);
      count += 1;
    }
    toast("🧹 Place libérée", size);
  } catch (error) {
    console.warn("Fichier non effacé", error);
    notify(`Seulement ${count} fichier(s) sur ${files.length} ont pu être effacés.`);
  }
  showStorageScreen();
}
