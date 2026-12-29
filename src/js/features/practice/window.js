/** Fenêtre « Réviser » : une page par titre, qu'on fait glisser de côté comme dans le Live. */
import { stopPlayback } from "../../bridges/common.js";
import {
  closeBottomPlayer,
  getItemColor,
  openActionSheet,
  openTuner,
  pauseRecordings,
} from "../../bridges/practice.js";
import { setCssVariables } from "../../shared/dom.js";
import { findTopWindow, hasModifier, isPressingButton, isTyping } from "../../shared/keyboard.js";
import { turnPage } from "../../shared/turn-page.js";
import { getMark, KNOWN, TO_REVIEW } from "../../services/my-practice.js";
import { prepareListening } from "./listening.js";
import { readMaterial } from "./material.js";
import { mountOptions } from "./options.js";
import { drawPage, fillPage } from "./page.js";
import { render } from "./templates.js";

/** Le temps que le glissement s'arrête. */
const SETTLE_MS = 180;
const MARKS = { [KNOWN]: "✅", [TO_REVIEW]: "🔁" };
let closeCurrent = () => {};

/**
 * `titles` : `[{ item, key, name, setlist }]` ; `startKey` : premier titre montré ;
 * `onTitle(key, name)` : le titre affiché a changé.
 */
export function openWindow({ name, titles, startKey, onTitle = () => {}, onClose = () => {} }) {
  closeCurrent();
  const { refs } = render("practice");
  const view = { titles, index: 0, filled: new Set() };
  let settling = null;

  refs.close.addEventListener("click", close);
  refs.previous.addEventListener("click", () => move(-1));
  refs.next.addEventListener("click", () => move(1));
  refs.upcoming.addEventListener("click", () => move(1));
  refs.position.addEventListener("click", openList);
  refs.tuner.addEventListener("click", () => {
    // Le micro entendrait l'enregistrement.
    pauseRecordings();
    openTuner();
  });
  refs.pages.addEventListener("scroll", () => {
    clearTimeout(settling);
    settling = setTimeout(settle, SETTLE_MS);
  });
  document.addEventListener("keydown", handleKey);
  const observer = new ResizeObserver(redrawForWidth);
  document.body.append(refs.practice);
  closeCurrent = close;
  let width = refs.pages.clientWidth;
  mountOptions(refs, {
    titles,
    getTitle: () => view.titles[view.index],
    redraw: redrawAll,
    show: showTitles,
  });
  showTitles(titles, startKey);
  observer.observe(refs.pages);

  /** Montre ces titres, sur celui de `key` s'il en fait partie. */
  function showTitles(shown, key) {
    view.titles = shown;
    view.filled.clear();
    refs.pages.replaceChildren(...shown.map(() => render("practice-page").refs.page));
    refs.navigation.classList.toggle("is-alone", shown.length < 2);
    const index = shown.findIndex((title) => title.key === key);
    goTo(Math.max(0, index), "instant");
    showCurrent();
  }

  function goTo(index, behavior = "smooth") {
    if (behavior === "instant") view.index = index;
    refs.pages.scrollTo({ left: index * refs.pages.clientWidth, behavior });
  }

  function move(step) {
    const index = view.index + step;
    if (index >= 0 && index < view.titles.length) goTo(index);
  }

  /** Le glissement est fini : l'écoute suit le titre affiché. */
  function settle() {
    const { clientWidth, scrollLeft } = refs.pages;
    if (!clientWidth) return;
    const index = Math.min(view.titles.length - 1, Math.round(scrollLeft / clientWidth));
    if (index === view.index) return;
    view.index = index;
    showCurrent();
  }

  function showCurrent() {
    const title = view.titles[view.index];
    stopPlayback();
    showPosition();
    if (!title) return;
    onTitle(title.key, title.name);
    fill(view.index);
    prepareListening(title, readMaterial(title), () => isShown(title));
    // Les voisins sont prêts avant qu'on les fasse glisser.
    setTimeout(() => {
      if (isShown(title)) [view.index + 1, view.index - 1].forEach(fill);
    }, SETTLE_MS);
  }

  const isShown = (title) => refs.practice.isConnected && view.titles[view.index] === title;

  function showPosition() {
    refs.position.textContent = `${view.index + 1} / ${view.titles.length} ▾`;
    refs.previous.disabled = view.index === 0;
    refs.next.disabled = view.index >= view.titles.length - 1;
    showUpcoming(view.titles[view.index + 1]);
  }

  /** Encart du titre suivant ; au dernier, il garde sa place pour que rien ne saute. */
  function showUpcoming(title) {
    refs.upcoming.disabled = !title;
    refs.upcoming.hidden = view.titles.length < 2;
    refs.upcomingLabel.textContent = title ? "Ensuite" : "Dernier titre";
    refs.upcomingName.textContent = title?.name ?? "";
    setCssVariables(refs.upcoming, { "--item-color": title ? getItemColor(title.item) : "" });
  }

  function fill(index) {
    if (!view.titles[index] || view.filled.has(index)) return;
    view.filled.add(index);
    fillPage(refs.pages.children[index], view.titles[index], {
      redraw: () => redraw(index),
      listen: (source) => source.open(true),
    });
  }

  /** La page garde sa hauteur de défilement. */
  function redraw(index) {
    if (!refs.practice.isConnected) return;
    const page = refs.pages.children[index];
    const { scrollTop } = page;
    stopPlayback();
    view.filled.delete(index);
    fill(index);
    page.scrollTop = scrollTop;
  }

  function redrawAll() {
    const { index } = view;
    view.filled.clear();
    view.filled.add(index);
    redraw(index);
    [index + 1, index - 1].forEach(fill);
  }

  function redrawForWidth() {
    const { clientWidth } = refs.pages;
    if (!clientWidth || clientWidth === width) return;
    width = clientWidth;
    goTo(view.index, "instant");
    for (const index of view.filled) drawPage(refs.pages.children[index]);
  }

  /** Tous les titres, pour aller directement à l'un d'eux. */
  function openList() {
    openActionSheet(
      name,
      view.titles.map((title, index) => ({
        label: [`${index + 1}. ${title.name}`, MARKS[getMark(title.key)]].filter(Boolean).join(" "),
        action: () => {
          goTo(index, "instant");
          showCurrent();
        },
      })),
    );
  }

  function handleKey(event) {
    if (hasModifier(event) || isTyping(event) || isPressingButton(event)) return;
    // Une grille en grand, l'entraînement ou un menu est ouvert par-dessus.
    if (findTopWindow() !== refs.practice) return;
    const page = refs.pages.children[view.index];
    const turn = (direction) => turnPage(page, direction) || move(direction);
    const actions = {
      ArrowRight: () => move(1),
      ArrowLeft: () => move(-1),
      PageDown: () => turn(1),
      PageUp: () => turn(-1),
      Escape: close,
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  }

  function close() {
    clearTimeout(settling);
    observer.disconnect();
    document.removeEventListener("keydown", handleKey);
    stopPlayback();
    closeBottomPlayer();
    refs.practice.remove();
    closeCurrent = () => {};
    onClose();
  }
}
