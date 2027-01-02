/**
 * Onglet « Répertoire » de Céilí : mes morceaux jouables en céilí, ou ceux d'un groupe, dans la même
 * liste que Mes morceaux (js/features/catalog/source.js).
 */
import { loadNamesOfPseudos } from "../../bridges/band-names.js";
import { showTuneBrowser } from "../../bridges/catalog.js";
import { confirmAction, notify, redrawTuneList, saveData } from "../../bridges/common.js";
import { openAddGroupTunes } from "./add-group-tunes.js";
import { openAddTunes } from "./add-tunes.js";
import { createMissingButton } from "./missing/dialog.js";
import { getRepertoireTunes, removeRepertoire } from "./model/group-repertoires.js";
import { openMusicians } from "./musicians/dialog.js";
import { createMusiciansButton } from "./musicians/names.js";
import { fillRepertoireChoice, findShownRepertoire } from "./repertoire-choice.js";
import { changeGroupActions, changeOwnActions } from "./repertoire-actions.js";
import { describeGroupTune, describeOwnTune, listGroup, listOwn } from "./repertoire-tunes.js";
import { createTabs } from "./tabs.js";
import { render } from "./templates.js";

const TAB = "kelly";
const EMPTY_OWN =
  "Ajoute ici les morceaux que tu peux jouer en céilí : les programmes se remplissent avec eux.";
const EMPTY_GROUP =
  "Mettez ici tout ce que vous jouez ensemble : tes morceaux, ceux des autres musiciens, ou d’autres.";

export function drawRepertoire(redraw) {
  const group = findShownRepertoire();
  showTuneBrowser({
    tab: TAB,
    createHeader: () => createHeader(redraw),
    ...(group ? createGroupSource(redraw) : createOwnSource()),
  });
  if (group) showFirstNames(group);
}

const createOwnSource = () => ({
  listTunes: listOwn,
  getEmptyText: () => EMPTY_OWN,
  describe: describeOwnTune,
  changeActions: changeOwnActions,
});

/** Le répertoire se relit à chaque fois : la synchro peut l'avoir remplacé. */
function createGroupSource(redraw) {
  const read = () => listGroup(findShownRepertoire());
  return {
    listTunes: () => read().usable,
    getAside: () => ({ label: "Pas connus de tous", tunes: read().setAside }),
    getEmptyText: () => EMPTY_GROUP,
    isForeign: (tune) => getRepertoireTunes(findShownRepertoire()).includes(tune),
    describe: (tune) => describeGroupTune(findShownRepertoire(), tune),
    changeActions: (tune, actions) => changeGroupActions(findShownRepertoire(), tune, actions),
    createFooter: () => createRemoval(findShownRepertoire(), redraw),
  };
}

function createHeader(redraw) {
  const group = findShownRepertoire();
  const { content, refs } = render("repertoire");
  refs.tabs.replaceWith(createTabs(redraw));
  fillRepertoireChoice(refs.choice, redraw);
  refs.musicians.replaceWith(
    group ? createMusiciansButton(group, () => openMusicians(group.name, redraw)) : "",
  );
  refs.missing.replaceWith(group ? "" : createMissingButton(redraw));
  refs.add.addEventListener("click", () =>
    group ? openAddGroupTunes(group, redraw) : openAddTunes(redraw),
  );
  return content;
}

/** Les prénoms arrivent après l'affichage, la première fois. */
async function showFirstNames(group) {
  const players = getRepertoireTunes(group).flatMap(({ w: pseudos = [] }) => pseudos);
  if (players.length && (await loadNamesOfPseudos([...new Set(players)]))) redrawTuneList();
}

/** Celui d'un groupe de Band reste avec le groupe. */
function createRemoval(group, redraw) {
  if (!group?.holder?.rep) return "";
  const { content, refs } = render("repertoire-removal");
  refs.remove.addEventListener("click", async () => {
    if (group.holder.sh) {
      notify("Quitte d’abord le partage : « Musiciens », puis « Membres ».");
      return;
    }
    const question = "Supprimer ce répertoire ? Tes morceaux et tes programmes restent.";
    if (!(await confirmAction(question))) return;
    removeRepertoire(group);
    saveData();
    redraw();
  });
  return content;
}
