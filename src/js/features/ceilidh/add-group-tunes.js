/** Fenêtre « ＋ Ajouter » du répertoire d'un groupe : depuis un musicien, un programme ou une base. */
import { addOptions, openDialog } from "../../shared/dom.js";
import { mountTuneChoice } from "../../bridges/band.js";
import { displayTitle, saveData, stopPlayback, toast, translate } from "../../bridges/common.js";
import { chooseByEar } from "../../bridges/search.js";
import { matchesQuery } from "../../bridges/tune.js";
import { playScores } from "./play-scores.js";
import { describeTune } from "./figure-card.js";
import { listOwnSources, loadMusicianSources } from "./group-sources.js";
import {
  addToRepertoire,
  findRepertoire,
  isInRepertoire,
  listNewTunes,
} from "./model/group-repertoires.js";
import { createWatch, mountOpening } from "../../shared/score-view/tune-opening.js";
import { render } from "./templates.js";

const MAX_SHOWN = 60;
const TYPING_DELAY_MS = 250;

export function openAddGroupTunes({ key, name }, onClose) {
  const { refs } = render("add-group-tunes");
  const getRepertoire = () => findRepertoire(key);
  const close = openDialog(refs.dialog, () => {
    stopPlayback();
    onClose();
  });
  refs.close.addEventListener("click", close);
  refs.name.textContent = name;
  const sources = [];
  const addSources = (added) => {
    sources.push(...added);
    addOptions(
      refs.source,
      added.map(({ id, label, isHidden }) => ({
        value: id,
        label: isHidden ? `${label} (${translate("collection non visible")})` : label,
      })),
    );
    for (const { id } of added.filter(({ isHidden }) => isHidden)) {
      [...refs.source.options].find(({ value }) => value === id).disabled = true;
    }
  };
  const watch = createWatch();
  const searchDatabases = mountTuneChoice(refs.databases, (tune) => add([tune]));
  refs.listen.addEventListener("click", () => chooseByEar((tune) => add([tune])));
  let timer = null;

  const findTunes = () => {
    const source = sources.find(({ id }) => id === refs.source.value);
    const query = refs.search.value.trim();
    refs.onlyRow.hidden = Boolean(source.isAll);
    const tunes = source.tunes
      .filter((tune) => source.isAll || !refs.only.checked || tune.kl)
      .filter(({ title }) => !query || matchesQuery(title, query));
    return { source, tunes: listNewTunes(getRepertoire(), tunes, source.pseudo) };
  };

  function add(tunes, pseudo) {
    const { count } = addToRepertoire(getRepertoire(), tunes, pseudo);
    saveData();
    const title = tunes.length === 1 ? displayTitle(tunes[0].title) : `${count} morceaux`;
    toast(count ? "Ajouté au répertoire du groupe" : "Déjà dans le répertoire du groupe", title);
    draw();
  }

  function draw() {
    const { source, tunes } = findTunes();
    tunes.sort((a, b) => a.title.localeCompare(b.title));
    refs.addAll.hidden = tunes.length < 2;
    refs.addAll.textContent = `＋ Tout ajouter (${tunes.length})`;
    refs.addAll.onclick = () => add(tunes, source.pseudo);
    refs.empty.hidden = tunes.length > 0;
    const addOne = (tune) => add([tune], source.pseudo);
    refs.list.replaceChildren(...tunes.slice(0, MAX_SHOWN).map((tune) => createRow(tune, addOne)));
  }

  function createRow(tune, onAdd) {
    const { content, refs: row } = render("picker-tune");
    const isKnown = isInRepertoire(getRepertoire(), tune);
    row.title.textContent = displayTitle(tune.title);
    row.details.textContent =
      `${tune.rhythm} · ${describeTune(tune, { hidesTag: true })}` +
      (isKnown ? " · déjà dans le répertoire" : "");
    if (tune.abc) mountOpening({ ...row, holder: row.extras }, tune, watch);
    else for (const part of [row.play, row.extras]) part.remove();
    row.play.addEventListener("click", () => playScores(row.play, [tune.abc]));
    row.add.textContent = "＋";
    row.add.ariaLabel = "Ajouter";
    row.add.addEventListener("click", () => onAdd(tune));
    return content;
  }

  refs.source.addEventListener("change", draw);
  refs.only.addEventListener("change", draw);
  refs.search.addEventListener("input", () => {
    draw();
    clearTimeout(timer);
    timer = setTimeout(() => {
      refs.elsewhere.hidden = !refs.search.value.trim();
      searchDatabases(refs.search.value);
    }, TYPING_DELAY_MS);
  });
  addSources(listOwnSources(getRepertoire()));
  draw();
  loadMusicianSources(getRepertoire()).then((others) => {
    if (refs.dialog.isConnected) addSources(others);
  });
}
