/** La scène : la setlist et les titres choisis, en plein écran, sans aucun bouton. */
import { setCssVariables } from "../../../shared/dom.js";
import { hasModifier, isPressingButton } from "../../../shared/keyboard.js";
import { turnPage } from "../../../shared/turn-page.js";
import { drawLiveScores } from "../../../bridges/live-view.js";
import { fitGrids } from "../../../bridges/songs.js";
import { fitLines, listFittedLines } from "../fit-lines.js";
import { render } from "../templates.js";
import { createAutoScroll } from "./auto-scroll.js";
import { listenToGestures } from "./gestures.js";
import { isOnOneLine } from "./live-names.js";
import { createSummaryPage, createTitlePage } from "./live-pages.js";
import { liveSettings, TOUCH } from "./live-settings.js";
import { findNeighbours, findPosition, listComing, orderPages, SUMMARY } from "./sequence.js";
import { listChosen } from "./titles.js";

const START = { title: -1, isOnSummary: true };
const SMALLEST_LYRICS = 11;
/** Les lettres de même largeur paraissent plus grandes. */
const FIXED_WIDTH_RATIO = 0.82;
/** Part de l'écran, quand on avance : la suite reste sous les yeux. */
const HALF_PAGE = 0.5;
const WHOLE_PAGE = 0.88;
/** Place du titre qui vient sur la setlist, depuis le haut : le précédent se voit encore. */
const COMING_TITLE_HEIGHT = 0.15;
const HINT_MS = 3500;
const SLIDE = { duration: 220, easing: "ease-out" };

let hasSeenHint = false;

/**
 * `place` : où reprendre, ou rien ; `onMove(place)` suit chaque page ; `onLeave` : retour aux
 * réglages. Rend la fonction qui ferme.
 */
export function openStage({ setlist, titles, place, onMove, onLeave }) {
  const { refs } = render("live-stage");
  const autoScroll = createAutoScroll();
  const chosen = listChosen(titles);
  /** Pages des titres, gardées quand l'ordre change. */
  const titlePages = new Map();
  const drawn = new Set();
  let order = [];
  let position = 0;
  let hinting = 0;

  refs.live.classList.add(liveSettings.isDark ? "lydk" : "lylt");
  refs.live.classList.toggle("is-one-line", isOnOneLine());
  setCssVariables(refs.live, {
    "--live-text-size": `${liveSettings.textSize}px`,
    "--live-setlist-size": `${liveSettings.setlistSize}px`,
  });
  document.body.append(refs.live);
  refs.pages.addEventListener("scroll", followScroll);
  for (const name of ["touchstart", "touchmove"]) {
    refs.pages.addEventListener(name, autoScroll.giveWay, { passive: true });
  }
  const gestures = listenToGestures(refs.pages, {
    getPage,
    onHold: leave,
    onPull: jump,
    onTouch: touch,
  });
  document.addEventListener("keydown", handleKey);
  addEventListener("resize", fit);
  show(place || START);
  if (!hasSeenHint) showHint();
  hasSeenHint = true;
  return close;

  function getPage() {
    return refs.pages.children[position];
  }

  /** Un titre touché sans être choisi prend place parmi les autres, le temps de le lire. */
  function show(wanted) {
    const { title, isOnSummary } = wanted;
    const isVisited = !isOnSummary && title >= 0 && !chosen.includes(title);
    const opened = isVisited ? [...chosen, title].sort((a, b) => a - b) : chosen;
    const { isAlternating } = liveSettings;
    order = orderPages(opened, { isAlternating, summaryAfter: isOnSummary ? title : -1 });
    const start = findPosition(order, wanted);
    const played = isOnSummary && title >= 0 ? title : undefined;
    refs.pages.replaceChildren(
      ...order.map((page, index) => createPage(page, index, index === start ? played : undefined)),
    );
    position = start;
    fit();
    goTo(start);
  }

  /** `played` : le titre d'où l'on revient, même s'il n'est pas choisi. */
  function createPage(title, index, played) {
    if (title === SUMMARY) {
      const { previous, next } = findNeighbours(order, index);
      const coming = listComing({ previous: played ?? previous, next }, titles.length);
      return createSummaryPage(setlist, { coming, next });
    }
    if (!titlePages.has(title)) {
      titlePages.set(title, createTitlePage(titles[title], titles[title + 1]));
    }
    return titlePages.get(title);
  }

  function returnToSetlist() {
    show({ title: order[position], isOnSummary: true });
  }

  /** Tout de suite, sans faire défiler les pages entre les deux. */
  function goTo(index) {
    refs.pages.scrollTo({ left: index * refs.pages.clientWidth, behavior: "instant" });
    reach(index);
  }
  function followScroll() {
    const { clientWidth, scrollLeft } = refs.pages;
    if (!clientWidth) return;
    const index = Math.max(0, Math.min(order.length - 1, Math.round(scrollLeft / clientWidth)));
    if (index !== position) reach(index);
  }
  function reach(index) {
    position = index;
    refs.hint.hidden = true;
    const title = order[index];
    const isOnSummary = title === SUMMARY;
    const { previous = -1 } = findNeighbours(order, index);
    onMove({ title: isOnSummary ? previous : title, isOnSummary });
    if (isOnSummary) autoScroll.stop();
    else autoScroll.start(getPage(), titles[title].line.duration);
    for (const near of [index, index + 1, index - 1]) drawScores(near);
  }

  /** Les partitions sont longues à dessiner : seulement la page à l'écran et ses voisines. */
  function drawScores(index) {
    const page = refs.pages.children[index];
    if (!page || page.matches(".live-summary") || drawn.has(page)) return;
    drawn.add(page);
    drawLiveScores(page, liveSettings.textSize);
  }

  function fit() {
    fitLyrics();
    fitGrids(refs.pages);
    for (const page of refs.pages.querySelectorAll(".live-summary")) placeSetlist(page);
    refs.pages.scrollLeft = position * refs.pages.clientWidth;
  }
  /** La setlist se place d'elle-même : ce qui vient en haut ; tout est joué, la fin. */
  function placeSetlist(page) {
    const line = page.querySelector(".is-coming");
    if (!line) {
      page.scrollTop = page.scrollHeight;
      return;
    }
    const { top } = page.getBoundingClientRect();
    const height = page.clientHeight * COMING_TITLE_HEIGHT;
    page.scrollTop += line.getBoundingClientRect().top - top - height;
  }
  /** Taille choisie, ou plus petite si une ligne ne tient pas : les lignes restent entières. */
  function fitLyrics() {
    const ratio = liveSettings.isFixedWidth ? FIXED_WIDTH_RATIO : 1;
    for (const holder of refs.pages.querySelectorAll(".live-lyrics")) {
      fitLines(holder, listFittedLines(holder), {
        smallest: Math.min(SMALLEST_LYRICS, liveSettings.textSize * ratio),
        largest: liveSettings.textSize * ratio,
        setSize: (size) => setCssVariables(holder, { "--lyrics-size": `${size}px` }),
      });
    }
  }

  /** De côté, en glissant. */
  function move(step) {
    const index = Math.max(0, Math.min(order.length - 1, position + step));
    refs.pages.scrollTo({ left: index * refs.pages.clientWidth, behavior: "smooth" });
  }
  /** Vers le haut ou le bas : la page arrive du même côté que le geste. */
  function jump(step) {
    const index = position + step;
    if (index < 0 || index >= order.length) return;
    if (order[index] !== SUMMARY) refs.pages.children[index].scrollTop = 0;
    goTo(index);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const from = { transform: `translateY(${step * 30}%)`, opacity: 0 };
    getPage().firstElementChild.animate([from, {}], SLIDE);
  }

  /** Pédale tourne-page, ou clavier : la suite de la chanson, puis la page suivante. */
  function turn(direction) {
    const isOnSummary = order[position] === SUMMARY;
    if (isOnSummary || !turnCurrentPage(direction)) move(direction);
  }
  function turnCurrentPage(direction) {
    autoScroll.giveWay();
    const ratio = liveSettings.touch === TOUCH.page ? WHOLE_PAGE : HALF_PAGE;
    return turnPage(getPage(), direction, ratio);
  }

  function touch({ target, clientY }) {
    if (order[position] === SUMMARY) {
      const line = target.closest(".live-line");
      if (line) show({ title: Number(line.dataset.title), isOnSummary: false });
      else showHint();
      return;
    }
    if (liveSettings.touch === TOUCH.setlist) {
      returnToSetlist();
      return;
    }
    // Le bas de l'écran avance, le haut recule ; jamais jusqu'à un autre titre.
    const { top, height } = refs.pages.getBoundingClientRect();
    turnCurrentPage(clientY > top + height / 2 ? 1 : -1);
  }

  function handleKey(event) {
    if (hasModifier(event) || isPressingButton(event)) return;
    const actions = {
      ArrowRight: () => move(1),
      ArrowLeft: () => move(-1),
      ArrowDown: () => turn(1),
      ArrowUp: () => turn(-1),
      PageDown: () => turn(1),
      PageUp: () => turn(-1),
      Escape: () => (order[position] === SUMMARY ? leave() : returnToSetlist()),
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    // Le pied resté sur la pédale : une seule page.
    if (!event.repeat) action();
  }

  function showHint() {
    clearTimeout(hinting);
    refs.hint.hidden = false;
    hinting = setTimeout(() => (refs.hint.hidden = true), HINT_MS);
  }

  function leave() {
    close();
    onLeave();
  }
  function close() {
    autoScroll.stop();
    gestures.stop();
    clearTimeout(hinting);
    document.removeEventListener("keydown", handleKey);
    removeEventListener("resize", fit);
    refs.live.remove();
  }
}
