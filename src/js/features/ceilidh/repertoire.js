/** Onglet « Répertoire » de Céilí : mes morceaux jouables en céilí, ou ceux d'un groupe. */
import { addOptions, selectValue } from "../../shared/dom.js";
import { listCeilidhTunes } from "../../shared/ceilidh-tunes.js";
import { loadNamesOfPseudos } from "../../bridges/band-names.js";
import { confirmAction, notify, saveData, showScreen } from "../../bridges/common.js";
import { openAddGroupTunes } from "./add-group-tunes.js";
import { openAddTunes } from "./add-tunes.js";
import { createGroupTuneCard } from "./group-tune-card.js";
import {
  getRepertoireTunes,
  removeRepertoire,
  splitRepertoire,
} from "./model/group-repertoires.js";
import { filterTunes, listChoices, NO_FILTER } from "./model/repertoire.js";
import { createMissingButton } from "./missing/dialog.js";
import {
  createRepertoireSharing,
  fillRepertoireChoice,
  findShownRepertoire,
} from "./repertoire-choice.js";
import { createTabs } from "./tabs.js";
import { createTuneCard } from "./tune-card.js";
import { render } from "./templates.js";

const MAX_SHOWN = 100;
const plural = (count) => (count > 1 ? "s" : "");
const LABELS = {
  rhythm: { all: "Tous les rythmes", name: (value) => value },
  bars: { all: "Toutes mesures", name: (value) => `${value} mesures` },
  parts: { all: "Toutes parties", name: (value) => `${value} partie${plural(value)}` },
  key: { all: "Toutes tonalités", name: (value) => value },
};

/** Gardé tant que l'appli est ouverte. */
const shown = { query: "", filters: { ...NO_FILTER }, openId: null, count: MAX_SHOWN };

export function drawRepertoire(redraw) {
  const { content, refs } = render("repertoire");
  refs.tabs.replaceWith(createTabs(redraw));
  fillRepertoireChoice(refs.choice, redraw);
  const group = findShownRepertoire();
  refs.sharing.replaceWith(group ? createRepertoireSharing(group, redraw) : "");
  refs.missing.replaceWith(group ? "" : createMissingButton(redraw));
  fillRemoval(refs.removeAll, group, redraw);
  refs.search.value = shown.query;
  const draw = () => drawTunes(refs, draw);
  const restart = () => {
    shown.count = MAX_SHOWN;
    draw();
  };
  refs.search.addEventListener("input", () => {
    shown.query = refs.search.value.trim();
    restart();
  });
  for (const name of Object.keys(LABELS)) {
    refs[name].addEventListener("change", () => {
      shown.filters[name] = refs[name].value;
      restart();
    });
  }
  const onAdded = () => (group ? redraw() : draw());
  refs.add.addEventListener("click", () =>
    group ? openAddGroupTunes(group, onAdded) : openAddTunes(onAdded),
  );
  showScreen(content);
  draw();
  if (group) showFirstNames(group, draw);
}

/** Les prénoms arrivent après l'affichage, la première fois. */
async function showFirstNames(group, draw) {
  const players = getRepertoireTunes(group).flatMap(({ w: pseudos = [] }) => pseudos);
  if (players.length && (await loadNamesOfPseudos([...new Set(players)]))) draw();
}

/** Celui d'un groupe de Band reste avec le groupe. */
function fillRemoval(button, group, redraw) {
  if (!group?.holder?.rep) {
    button.parentElement.remove();
    return;
  }
  button.addEventListener("click", async () => {
    if (group.holder.sh) {
      notify("Répertoire partagé : touche « Membres » et quitte le partage avant de le supprimer.");
      return;
    }
    const question = "Supprimer ce répertoire ? Tes morceaux et tes programmes restent.";
    if (!(await confirmAction(question))) return;
    removeRepertoire(group);
    saveData();
    redraw();
  });
}

function drawTunes(refs, draw) {
  const group = findShownRepertoire();
  const { usable: tunes, setAside } = group
    ? splitRepertoire(group)
    : { usable: listCeilidhTunes(), setAside: [] };
  const choices = listChoices(tunes, shown.filters);
  for (const [name, { all, name: getLabel }] of Object.entries(LABELS)) {
    const select = refs[name];
    select.replaceChildren();
    addOptions(select, [
      { value: "", label: all },
      ...choices[name].map((value) => ({ value, label: getLabel(value) })),
    ]);
    selectValue(select, shown.filters[name]);
    shown.filters[name] = select.value;
  }
  const found = filterTunes(tunes, shown.query, shown.filters);
  refs.count.textContent = `${found.length} ${found.length > 1 ? "morceaux" : "morceau"}`;
  refs.empty.hidden = tunes.length + setAside.length > 0;
  if (group) {
    refs.empty.textContent =
      "Mettez ici tout ce que vous jouez ensemble : tes morceaux, ceux des autres musiciens, ou d’autres.";
  }
  const createCard = group ? createGroupTuneCard.bind(null, group) : createTuneCard;
  const toCard = (tune) =>
    createCard(tune, {
      isOpen: shown.openId === String(tune.id),
      onToggle() {
        shown.openId = shown.openId === String(tune.id) ? null : String(tune.id);
        draw();
      },
      onChange: draw,
    });
  const cards = found.slice(0, shown.count).map(toCard);
  refs.list.replaceChildren(...cards.map(({ content }) => content));
  const asideCards = setAside.map(toCard);
  refs.aside.hidden = !setAside.length;
  refs.asideCount.textContent = `Pas connus de tous (${setAside.length})`;
  refs.asideList.replaceChildren(...asideCards.map(({ content }) => content));
  for (const { drawScore } of [...cards, ...asideCards]) drawScore();
  refs.more.hidden = found.length <= shown.count;
  refs.more.onclick = () => {
    shown.count += MAX_SHOWN;
    draw();
  };
}
