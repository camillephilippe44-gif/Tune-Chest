/** Fenêtre « Bases de données » du menu : contenu des bases, mise à jour, fichiers ABC. */
import { openDialog } from "../../shared/dom.js";
import { createSessionCredit } from "../../shared/session-credit/session-credit.js";
import { notify, toast } from "../../bridges/common.js";
import { importAbcFiles } from "./import/abc-files.js";
import { createOneillRow } from "./oneill/oneill.js";
import { downloadTheSession } from "./search/download.js";
import { refreshSearch } from "./search/panel.js";
import { render } from "./templates.js";
import { getTunesUpdate } from "./the-session/update.js";
import { THE_SESSION, loadTunes } from "./tunes.js";

export function openDatabaseWindow() {
  const { dialog, status, update, files, credit, oneill, close } = render("database-window").refs;
  credit.replaceWith(createSessionCredit());
  close.addEventListener("click", openDialog(dialog));
  const say = (text) => {
    status.textContent = text;
  };
  const showContent = async () => say(await describeDatabases());
  oneill.replaceWith(
    ...createOneillRow(() => {
      showContent();
      refreshSearch();
    }),
  );

  update.addEventListener("click", async () => {
    update.disabled = true;
    const isUpdated = await downloadTheSession(say);
    update.disabled = false;
    if (!isUpdated) return;
    showContent();
    refreshSearch();
  });
  files.addEventListener("change", async () => {
    if (!files.files.length) return;
    say("Traitement…");
    await importFiles([...files.files]);
    files.value = "";
    showContent();
    refreshSearch();
  });
  showContent();
}

async function importFiles(files) {
  try {
    const count = await importAbcFiles(files);
    notify(`${count} morceaux importés.`);
    toast(`${count} morceaux importés`, "");
  } catch (error) {
    console.warn("Import impossible", error);
    notify("Import impossible : fichier non reconnu.");
  }
}

/** Une ligne par base : « thesession.org · 20000 morceaux · mis à jour le 2026-12-20 ». */
async function describeDatabases() {
  const counts = new Map();
  for (const { src } of await loadTunes()) counts.set(src, (counts.get(src) || 0) + 1);
  if (!counts.size) return "Aucune base chargée.";
  const update = getTunesUpdate();
  const lines = [...counts].sort().map(([source, count]) => {
    const line = `${source} · ${count} morceaux`;
    if (source !== THE_SESSION || !update) return line;
    return `${line} · mis à jour le ${new Date(update.t).toISOString().slice(0, 10)}`;
  });
  return lines.join("\n");
}
