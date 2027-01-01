/** Bouton « Dossier commun », dans le dictaphone et les vidéos. */
import { provide } from "../../bridges/registry.js";
import { notify } from "../../bridges/common.js";
import { openActionSheet } from "../../bridges/songs.js";
import { hasSeveralApps } from "../../bridges/access.js";
import { isAppleMobile } from "../../shared/device.js";
import { loadTemplates } from "../../shared/dom.js";
import html from "./common-folder.html";
import { chooseFolder, describeFiles, prepareSending, sendToFolder } from "./folder.js";

const render = loadTemplates(html);

/** Ailleurs que sur iPhone et iPad, les trois applis ont déjà la même mémoire. */
const isUseful = () => isAppleMobile() && hasSeveralApps();

/** Rend le bouton, ou un texte vide s'il ne sert à rien. `onDone` : liste à redessiner. */
function createFolderButton(onDone) {
  if (!isUseful()) return "";
  const { button } = render("common-folder").refs;
  button.addEventListener("click", () => openFolderMenu(onDone));
  return button;
}

async function openFolderMenu(onDone) {
  const sending = await prepareSending();
  const { waiting, batch } = sending;
  openActionSheet("📂 Dossier commun aux trois applis", [
    {
      label: "📥 Récupérer du dossier",
      detail: "Choisis-le dans Fichiers : ce qui manque ici s’ajoute",
      action: () => chooseFolder(onDone),
    },
    {
      label: "📤 Mettre dans le dossier",
      detail: waiting.length
        ? `${describeFiles(batch)}, puis « Enregistrer dans Fichiers »`
        : "Rien de nouveau depuis cette icône",
      action: () =>
        waiting.length ? sendToFolder(sending) : notify("Tout est déjà dans le dossier 👍"),
    },
  ]);
}

provide({ createFolderButton });
