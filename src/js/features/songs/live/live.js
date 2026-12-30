/** Mode Live : la setlist en grand, puis une page par titre, d'où l'on revient à la setlist. */
import { selectValue, setCssVariables } from "../../../shared/dom.js";
import { fitLines, listFittedLines } from "../fit-lines.js";
import { hasModifier, isPressingButton } from "../../../shared/keyboard.js";
import { turnPage } from "../../../shared/turn-page.js";
import { drawLiveScores } from "../../../bridges/live-view.js";
import { translate } from "../../../bridges/common.js";
import { fitGrids } from "../../../bridges/songs.js";
import { render } from "../templates.js";
import { createAutoScroll } from "./auto-scroll.js";
import { createLock } from "./live-lock.js";
import { getShownName, isOnOneLine } from "./live-names.js";
import { createPage, listPages } from "./live-pages.js";
import { changeLiveSettings, liveSettings } from "./live-settings.js";

const SIZE_STEP = 2;
const SMALLEST_LYRICS = 11;
/** Les lettres de même largeur paraissent plus grandes. */
const FIXED_WIDTH_RATIO = 0.82;
const SUMMARY = 0;
/** Part de ce qu'on voit, quand on avance : l'autre moitié reste sous les yeux. */
const HALF_PAGE = 0.5;
const WHOLE_PAGE = 0.88;
const UNLOCK_HINT = "Reste appuyé sur 🔒 pour déverrouiller";
/** Ce qui répond déjà au doigt, dans une page. */
const TOUCHABLE = "button, a, input, select, textarea, summary, audio, .live-line, [role=button]";
/** Ouvertes par-dessus le Live : le clavier est à elles. */
const WINDOWS = ".live ~ :is(.overlay, .free-window, .score-editor)";
let currentPage = SUMMARY;
let closeCurrent = () => {};

/** Le Live reprend à la page où on l'a quitté ; ceci le remet au début. */
export function rewindLive() {
  currentPage = SUMMARY;
}

export function openLive(setlist) {
  closeCurrent();
  const pages = listPages(setlist);
  const { refs } = render("live");
  const autoScroll = createAutoScroll(() => refs.pages.children[currentPage]);

  /** Pages dont les partitions sont dessinées. */
  const drawn = new Set();

  refs.close.addEventListener("click", goBack);
  refs.previous.addEventListener("click", () => move(-1));
  refs.next.addEventListener("click", () => move(1));
  refs.smaller.addEventListener("click", () => resize(-SIZE_STEP));
  refs.larger.addEventListener("click", () => resize(SIZE_STEP));
  refs.theme.addEventListener("click", () => change({ isDark: !liveSettings.isDark }));
  refs.font.addEventListener("click", () => change({ isFixedWidth: !liveSettings.isFixedWidth }));
  refs.autoScroll.addEventListener("click", () => {
    refs.autoScroll.textContent = `⏬${autoScroll.changeSpeed() || ""}`;
  });
  refs.names.addEventListener("change", () => change({ names: refs.names.value }));
  refs.halfPage.addEventListener("click", () =>
    change({ turnsHalfPages: !liveSettings.turnsHalfPages }),
  );
  refs.following.addEventListener("click", () => move(1));
  const lock = createLock(refs.lock, {
    showHint: (isShown) => {
      refs.live.classList.toggle("has-hint", isShown);
      refs.hint.textContent = isShown ? translate(UNLOCK_HINT) : "";
    },
    onChange: (isLocked) => {
      refs.live.classList.toggle("is-locked", isLocked);
      showTopHeight();
    },
  });
  refs.pages.addEventListener("scroll", showPosition);
  refs.pages.addEventListener("click", turnByTouch);
  document.addEventListener("keydown", handleKey);
  addEventListener("resize", fit);
  document.body.append(refs.live);
  closeCurrent = close;
  draw();

  function draw() {
    refs.live.classList.toggle("is-one-line", isOnOneLine());
    selectValue(refs.names, liveSettings.names);
    refs.halfPage.classList.toggle("on", liveSettings.turnsHalfPages);
    refs.halfPage.ariaPressed = String(liveSettings.turnsHalfPages);
    refs.live.classList.toggle("lydk", liveSettings.isDark);
    refs.live.classList.toggle("lylt", !liveSettings.isDark);
    refs.theme.textContent = liveSettings.isDark ? "☀️" : "🌙";
    refs.font.textContent = liveSettings.isFixedWidth ? "Aa" : "M";
    setCssVariables(refs.live, { "--live-text-size": `${liveSettings.textSize}px` });
    const page = Math.min(currentPage, pages.length - 1);
    refs.pages.replaceChildren(
      ...pages.map((_, index) =>
        createPage(setlist, pages, index, { goToPage: openPage, redraw: redrawInPlace }),
      ),
    );
    fit();
    fitGrids(refs.pages);
    drawn.clear();
    refs.pages.scrollLeft = page * refs.pages.clientWidth;
    showPosition();
  }

  function fit() {
    showTopHeight();
    fitLyrics();
  }
  /** Les pages commencent sous ce qui reste en haut. */
  function showTopHeight() {
    setCssVariables(refs.live, { "--live-top": `${refs.top.offsetHeight}px` });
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

  /** Un accord a changé : la page garde sa hauteur de défilement. */
  function redrawInPlace() {
    const index = currentPage;
    const { scrollTop } = refs.pages.children[index];
    draw();
    refs.pages.children[index].scrollTop = scrollTop;
  }

  function change(changes) {
    changeLiveSettings(changes);
    draw();
  }
  function resize(step) {
    change({ textSize: liveSettings.textSize + step });
  }

  function showPosition() {
    const { clientWidth, scrollLeft } = refs.pages;
    if (!clientWidth) return;
    const index = Math.max(0, Math.min(pages.length - 1, Math.round(scrollLeft / clientWidth)));
    if (index !== currentPage) autoScroll.restart();
    currentPage = index;
    refs.position.textContent = index ? `${index}/${pages.length - 1}` : setlist.name;
    const label = index ? "Revenir à la setlist" : "Fermer";
    refs.live.classList.toggle("is-summary", !index);
    showFollowing(pages[index + 1]);
    refs.close.ariaLabel = label;
    refs.close.title = `${label} (Échap)`;
    if (index) markLast(index);
    for (const near of [index, index + 1, index - 1]) drawScores(near);
  }

  function showFollowing(page) {
    refs.following.disabled = !page;
    refs.followingLabel.hidden = !page;
    refs.followingName.textContent = page ? getShownName(page.line) : translate("Dernier titre");
  }

  /** Les partitions sont longues à dessiner : seulement la page à l'écran et ses voisines. */
  function drawScores(index) {
    const page = refs.pages.children[index];
    if (!page || drawn.has(index)) return;
    drawn.add(index);
    drawLiveScores(page, liveSettings.textSize);
  }

  function markLast(index) {
    refs.pages.querySelectorAll(".live-line").forEach((line, position) => {
      line.classList.toggle("is-last", position === index - 1);
    });
  }

  /** ✕ sur un titre : retour à la setlist, sans refaire défiler les autres pages. */
  function goBack() {
    if (currentPage === SUMMARY) close();
    else refs.pages.scrollTo({ left: 0, behavior: "instant" });
  }

  function scrollToPage(index) {
    refs.pages.scrollTo({ left: index * refs.pages.clientWidth, behavior: "smooth" });
  }
  /** Depuis la setlist : tout de suite, quel que soit le titre. */
  function openPage(index) {
    refs.pages.scrollTo({ left: index * refs.pages.clientWidth, behavior: "instant" });
  }
  function move(step) {
    scrollToPage(Math.max(0, Math.min(pages.length - 1, currentPage + step)));
  }

  function handleKey(event) {
    if (hasModifier(event) || isPressingButton(event) || document.querySelector(WINDOWS)) return;
    const actions = {
      ArrowRight: () => move(1),
      ArrowLeft: () => move(-1),
      PageDown: () => turn(1),
      PageUp: () => turn(-1),
      "+": () => resize(SIZE_STEP),
      "-": () => resize(-SIZE_STEP),
      Escape: () => lock.isLocked() || goBack(),
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  }

  /** Page ↑ ↓, ou pédale tourne-page : la suite de la chanson, puis la chanson suivante. */
  function turn(direction) {
    if (!turnCurrentPage(direction)) move(direction);
  }
  function turnCurrentPage(direction) {
    const page = refs.pages.children[currentPage];
    const visible = 1 - refs.top.offsetHeight / page.clientHeight;
    const ratio = liveSettings.turnsHalfPages ? HALF_PAGE : WHOLE_PAGE;
    return turnPage(page, direction, visible * ratio);
  }
  /** Toucher le bas de l'écran avance, le haut recule ; jamais jusqu'à un autre titre. */
  function turnByTouch({ target, clientY, defaultPrevented }) {
    if (defaultPrevented || target.closest(TOUCHABLE) || String(getSelection())) return;
    const { top, height } = refs.pages.getBoundingClientRect();
    turnCurrentPage(clientY > top + height / 2 ? 1 : -1);
  }

  function close() {
    autoScroll.stop();
    lock.stop();
    document.removeEventListener("keydown", handleKey);
    removeEventListener("resize", fit);
    refs.live.remove();
    closeCurrent = () => {};
  }
}
