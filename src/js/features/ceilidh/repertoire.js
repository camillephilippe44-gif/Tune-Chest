/** Onglet « Répertoire » de Céilí : tous les morceaux jouables en céilí, et leurs filtres. */
import { addOptions, selectValue } from "../../shared/dom.js";
import { listCeilidhTunes } from "../../shared/ceilidh-tunes.js";
import { showScreen } from "../../bridges/common.js";
import { openAddTunes } from "./add-tunes.js";
import { filterTunes, listChoices, NO_FILTER } from "./model/repertoire.js";
import { createMissingButton } from "./missing/dialog.js";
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
  refs.missing.replaceWith(createMissingButton(redraw));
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
  refs.add.addEventListener("click", () => openAddTunes(draw));
  showScreen(content);
  draw();
}

function drawTunes(refs, draw) {
  const tunes = listCeilidhTunes();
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
  refs.empty.hidden = tunes.length > 0;
  const cards = found.slice(0, shown.count).map((tune) =>
    createTuneCard(tune, {
      isOpen: shown.openId === String(tune.id),
      onToggle() {
        shown.openId = shown.openId === String(tune.id) ? null : String(tune.id);
        draw();
      },
      onChange: draw,
    }),
  );
  refs.list.replaceChildren(...cards.map(({ content }) => content));
  for (const { drawScore } of cards) drawScore();
  refs.more.hidden = found.length <= shown.count;
  refs.more.onclick = () => {
    shown.count += MAX_SHOWN;
    draw();
  };
}
