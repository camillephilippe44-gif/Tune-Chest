/** Fenêtre Sauvegardes : enregistrer, restaurer, copies automatiques de l'appareil. */
import { loadTemplates } from "../../shared/dom.js";
import {
  addBandFromFile,
  confirmAction,
  getSets,
  getTunes,
  notify,
  openAccount,
  toast,
} from "../../bridges/common.js";
import { getLastBackupDate, parseBackup, restoreBackup, saveBackupFile } from "./backup-file.js";
import { listSnapshots, restoreSnapshot } from "./snapshots.js";
import html from "./backup.html";

const render = loadTemplates(html);

const DAY_MS = 24 * 60 * 60 * 1000;
const OLD_BACKUP_DAYS = 30;

export function openBackupPanel() {
  const { content, refs } = render("panel");
  const close = () => refs.panel.remove();
  const showState = () => {
    refs.state.textContent = describeState();
  };

  refs.panel.addEventListener("click", (event) => {
    if (event.target === refs.panel) close();
  });
  refs.close.addEventListener("click", close);
  refs.account.addEventListener("click", (event) => {
    event.preventDefault();
    close();
    openAccount();
  });
  refs.save.addEventListener("click", async () => {
    if (await saveBackupFile()) {
      showState();
      toast("Sauvegarde prête", "Choisis « Enregistrer dans Fichiers »");
    } else {
      notify("Sauvegarde impossible sur cet appareil.");
    }
  });
  refs.file.addEventListener("change", () => {
    const [file] = refs.file.files;
    if (file) restoreFromFile(file);
  });

  showState();
  document.body.append(content);
  showSnapshots(refs.snapshots);
}

function describeState() {
  const counts = `${getTunes().length} morceaux, ${getSets().length} suites.`;
  const lastDate = getLastBackupDate();
  if (!lastDate) return `${counts} Aucune sauvegarde faite depuis cet appareil.`;
  const age = Math.floor((Date.now() - lastDate) / DAY_MS);
  const warning = age > OLD_BACKUP_DAYS ? " (il y a plus d’un mois)" : "";
  const day = new Date(lastDate).toISOString().slice(0, 10);
  return `${counts} Dernière sauvegarde : ${day}${warning}`;
}

async function restoreFromFile(file) {
  const { backup, bandFile, error } = parseBackup(await file.text());
  if (error) notify(error);
  else if (bandFile) await addBand(bandFile);
  else if (await confirmAction(describeReplacement(backup))) restoreBackup(backup);
}

/** Un groupe s'ajoute aux autres : rien n'est remplacé. */
async function addBand(bandFile) {
  const { name } = bandFile.band;
  const question = `Ajouter le groupe « ${name} » ? Rien d’autre ne change dans l’appli.`;
  if (!(await confirmAction(question))) return;
  addBandFromFile(bandFile);
  toast("👥 Groupe ajouté", name);
}

function describeReplacement({ profiles, S: saved }) {
  if (profiles?.length > 1) {
    const names = profiles.map((profile) => profile.name).join(", ");
    return `Remplacer tous les profils par ceux de la sauvegarde (${names}) ?`;
  }
  const current = countItems(getTunes(), getSets());
  const replacement = countItems(saved.tunes, saved.sets || []);
  return `Remplacer le catalogue actuel (${current}) par la sauvegarde (${replacement}) ?`;
}

const countItems = (tunes, sets) => `${tunes.length} morceaux, ${sets.length} suites`;

async function showSnapshots(container) {
  const snapshots = await listSnapshots();
  if (!snapshots.length) {
    container.replaceChildren(render("no-snapshot").content);
    return;
  }
  container.replaceChildren(render("snapshots-title").content, ...snapshots.map(createSnapshot));
}

function createSnapshot(snapshot) {
  const { content, refs } = render("snapshot");
  const date = new Date(snapshot.k).toLocaleString("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
  });
  refs.description.textContent = `${date} · ${snapshot.nt} morceaux, ${snapshot.ns} suites`;
  refs.restore.addEventListener("click", () => restoreSnapshot(snapshot));
  return content;
}
