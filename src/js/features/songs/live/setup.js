/** Préparer le Live : taille, déroulé, et titres à ouvrir. Tout est retenu. */
import { selectValue, setCssVariables } from "../../../shared/dom.js";
import { createIcon } from "../../../shared/icons/icons.js";
import { createLiveDefaultKinds, openLiveChoice } from "../../../bridges/live-view.js";
import { saveData, translate } from "../../../bridges/common.js";
import { getItemColor, SONG } from "../setlist-items.js";
import { render } from "../templates.js";
import { getShownName } from "./live-names.js";
import { BY_DURATION, changeLiveSettings, liveSettings } from "./live-settings.js";
import { choose, isChosen, listChosen } from "./titles.js";

const SIZE_STEP = 2;
const EXPLANATIONS = {
  inOrder: "Tu passes d’un titre choisi au suivant.",
  alternating: "La setlist revient après chaque titre choisi.",
};

const SCROLL_NOTE =
  "Ouvre le titre quand il commence : la page suit la musique. Un geste la recale.";

/** `place` : où l'on s'est arrêté ; `onStart(place)` ouvre la scène. Rend la fonction qui ferme. */
export function openSetup({ setlist, titles, place, onStart }) {
  const { refs } = render("live-setup");
  const boxes = titles.map(createTitle);

  refs.name.textContent = setlist.name;
  refs.titles.append(...boxes.map(({ row }) => row));
  refs.close.addEventListener("click", close);
  refs.theme.addEventListener("click", () => change({ isDark: !liveSettings.isDark }));
  mountOrder();
  mountPanels();
  mountSize(refs.setlistSmaller, refs.setlistLarger, "setlistSize");
  mountSize(refs.titleSmaller, refs.titleLarger, "titleSize");
  mountSize(refs.textSmaller, refs.textLarger, "textSize");
  mountMenu(refs.names, "names");
  mountMenu(refs.touch, "touch");
  mountMenu(refs.scroll, "scrollSpeed", Number);
  mountMenu(refs.font, "isFixedWidth", (value) => value === "1", Number);
  mountBox(refs.fitsScreen, "fitsScreen");
  mountBox(refs.greysPlayed, "greysPlayed");
  drawKinds();
  refs.all.addEventListener("click", () => chooseWhere(() => true));
  refs.none.addEventListener("click", () => chooseWhere(() => false));
  refs.songs.addEventListener("click", () => chooseWhere(({ item }) => item.k === SONG));
  if (!titles.some(({ item }) => item.k === SONG)) refs.songs.remove();
  mountStart();
  document.addEventListener("keydown", handleKey);
  document.body.append(refs.setup);
  show();
  return close;

  function drawKinds() {
    refs.kinds.replaceChildren(...createLiveDefaultKinds());
  }

  function change(changes) {
    changeLiveSettings(changes);
    show();
  }

  function show() {
    const { isDark, isAlternating, setlistSize, titleSize, textSize } = liveSettings;
    refs.setup.classList.toggle("lydk", isDark);
    refs.setup.classList.toggle("lylt", !isDark);
    refs.theme.replaceChildren(createIcon(isDark ? "sun" : "moon"));
    markPressed(refs.inOrder, !isAlternating);
    markPressed(refs.alternating, isAlternating);
    refs.explanation.textContent = isAlternating ? EXPLANATIONS.alternating : EXPLANATIONS.inOrder;
    refs.setlistSize.textContent = setlistSize;
    refs.titleSize.textContent = titleSize;
    refs.textSize.textContent = textSize;
    refs.playedRow.hidden = !isAlternating;
    refs.textRow.hidden = liveSettings.fitsScreen;
    setCssVariables(refs.sample, { "font-size": `${setlistSize}px` });
    setCssVariables(refs.titleSample, { "font-size": `${titleSize}px` });
    for (const sample of [refs.sample, refs.titleSample]) {
      sample.textContent = titles.length ? getShownName(titles[0].line) : "";
    }
    for (const { box, name, title } of boxes) {
      box.checked = isChosen(title);
      name.textContent = getShownName(title.line);
    }
    showScrollNote();
    refs.count.textContent = `${listChosen(titles).length} / ${titles.length}`;
  }

  /** Sans durée notée, un titre ne défile pas : autant le savoir avant de jouer. */
  function showScrollNote() {
    refs.scrollNote.hidden = liveSettings.scrollSpeed !== BY_DURATION;
    const missing = listChosen(titles).filter((index) => !titles[index].line.duration).length;
    const warning = missing
      ? ` ${translate(`Titres sans durée, qui ne défileront pas : ${missing}`)}`
      : "";
    refs.scrollNote.textContent = translate(SCROLL_NOTE) + warning;
  }

  function mountOrder() {
    refs.inOrder.addEventListener("click", () => change({ isAlternating: false }));
    refs.alternating.addEventListener("click", () => change({ isAlternating: true }));
  }
  /** Un seul panneau ouvert à la fois ; le même bouton le referme. */
  function mountPanels() {
    const panels = new Map([
      [refs.look, refs.lookPanel],
      [refs.parts, refs.partsPanel],
      [refs.more, refs.morePanel],
    ]);
    for (const [pressed, wanted] of panels) {
      pressed.addEventListener("click", () => {
        const isOpening = wanted.hidden;
        for (const [button, panel] of panels) {
          panel.hidden = panel !== wanted || !isOpening;
          button.ariaExpanded = String(!panel.hidden);
        }
      });
    }
  }
  function mountSize(smaller, larger, name) {
    smaller.addEventListener("click", () => change({ [name]: liveSettings[name] - SIZE_STEP }));
    larger.addEventListener("click", () => change({ [name]: liveSettings[name] + SIZE_STEP }));
  }
  function mountMenu(menu, name, read = String, write = String) {
    selectValue(menu, write(liveSettings[name]));
    menu.addEventListener("change", () => change({ [name]: read(menu.value) }));
  }

  function mountBox(box, name) {
    box.checked = liveSettings[name];
    box.addEventListener("change", () => change({ [name]: box.checked }));
  }

  function createTitle(title) {
    const { refs: row } = render("live-setup-title");
    setCssVariables(row.row, { "--item-color": getItemColor(title.item) });
    row.number.textContent = title.line.num;
    row.box.addEventListener("change", () => {
      choose(title, row.box.checked);
      saveData();
      show();
    });
    row.look.addEventListener("click", () => openLiveChoice(title, drawKinds));
    return { title, row: row.row, box: row.box, name: row.name };
  }
  function chooseWhere(isWanted) {
    for (const title of titles) {
      if (isChosen(title) !== isWanted(title)) choose(title, isWanted(title));
    }
    saveData();
    show();
  }

  function mountStart() {
    const start = (from) => {
      close();
      onStart(from);
    };
    refs.start.addEventListener("click", () => start(place));
    if (!place) {
      refs.restart.remove();
      return;
    }
    refs.start.textContent = translate("▶ Reprendre");
    refs.restart.addEventListener("click", () => start(null));
  }

  function handleKey({ key }) {
    if (key === "Escape" && !document.querySelector(".live-setup ~ .overlay")) close();
  }
  function close() {
    document.removeEventListener("keydown", handleKey);
    refs.setup.remove();
  }
}

function markPressed(button, isPressed) {
  button.classList.toggle("on", isPressed);
  button.ariaPressed = String(isPressed);
}
