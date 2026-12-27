/** Mode Live : la setlist en grand, page par page, l'écran toujours allumé. */
import { setCssVariables } from "../../../shared/dom.js";
import { fitLines, listFittedLines } from "../fit-lines.js";
import { hasModifier, isPressingButton } from "../../../shared/keyboard.js";
import { turnPage } from "../../../shared/turn-page.js";
import { render } from "../templates.js";
import { createAutoScroll } from "./auto-scroll.js";
import { createPage, listPages } from "./live-pages.js";
import { changeLiveSettings, liveSettings } from "./live-settings.js";

const SIZE_STEP = 2;
const SMALLEST_LYRICS = 11;
/** Les lettres de même largeur paraissent plus grandes. */
const FIXED_WIDTH_RATIO = 0.82;
let currentPage = 0;
let closeCurrent = () => {};

/** Le Live reprend à la page où on l'a quitté ; ceci le remet au début. */
export function rewindLive() {
  currentPage = 0;
}

export function openLive(setlist) {
  closeCurrent();
  const pages = listPages(setlist);
  const { refs } = render("live");
  const autoScroll = createAutoScroll(() => refs.pages.children[currentPage]);
  let releaseScreen = () => {};

  refs.close.addEventListener("click", close);
  refs.previous.addEventListener("click", () => move(-1));
  refs.next.addEventListener("click", () => move(1));
  refs.smaller.addEventListener("click", () => resize(-SIZE_STEP));
  refs.larger.addEventListener("click", () => resize(SIZE_STEP));
  refs.theme.addEventListener("click", () => change({ isDark: !liveSettings.isDark }));
  refs.font.addEventListener("click", () => change({ isFixedWidth: !liveSettings.isFixedWidth }));
  refs.autoScroll.addEventListener("click", () => {
    refs.autoScroll.textContent = `⏬${autoScroll.changeSpeed() || ""}`;
  });
  refs.pages.addEventListener("scroll", showPosition);
  document.addEventListener("keydown", handleKey);
  addEventListener("resize", fitLyrics);
  document.body.append(refs.live);
  closeCurrent = close;
  keepScreenOn().then((release) => {
    releaseScreen = release;
    if (!refs.live.isConnected) release();
  });
  draw();

  function draw() {
    refs.live.classList.toggle("lydk", liveSettings.isDark);
    refs.live.classList.toggle("lylt", !liveSettings.isDark);
    refs.theme.textContent = liveSettings.isDark ? "☀️" : "🌙";
    refs.font.textContent = liveSettings.isFixedWidth ? "Aa" : "M";
    setCssVariables(refs.live, { "--live-text-size": `${liveSettings.textSize}px` });
    const page = Math.min(currentPage, pages.length - 1);
    refs.pages.replaceChildren(
      ...pages.map((_, index) =>
        createPage(setlist, pages, index, { goToPage: scrollToPage, redraw: redrawInPlace }),
      ),
    );
    fitLyrics();
    refs.pages.scrollLeft = page * refs.pages.clientWidth;
    showPosition();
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
    const title = pages[index].line?.title ?? "Setlist";
    refs.position.textContent = `${index + 1} / ${pages.length} · ${title}`;
  }

  function scrollToPage(index) {
    refs.pages.scrollTo({ left: index * refs.pages.clientWidth, behavior: "smooth" });
  }
  function move(step) {
    scrollToPage(Math.max(0, Math.min(pages.length - 1, currentPage + step)));
  }

  function handleKey(event) {
    if (hasModifier(event) || isPressingButton(event)) return;
    const actions = {
      ArrowRight: () => move(1),
      ArrowLeft: () => move(-1),
      PageDown: () => turn(1),
      PageUp: () => turn(-1),
      " ": () => turn(event.shiftKey ? -1 : 1),
      "+": () => resize(SIZE_STEP),
      "-": () => resize(-SIZE_STEP),
      Escape: close,
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  }

  /** Espace, ou pédale tourne-page : la suite de la chanson, puis la chanson suivante. */
  function turn(direction) {
    const page = refs.pages.children[currentPage];
    if (!turnPage(page, direction)) move(direction);
  }

  function close() {
    autoScroll.stop();
    document.removeEventListener("keydown", handleKey);
    removeEventListener("resize", fitLyrics);
    releaseScreen();
    refs.live.remove();
    closeCurrent = () => {};
  }
}

/** Rend une fonction qui laisse de nouveau l'écran s'éteindre. */
async function keepScreenOn() {
  try {
    const lock = await navigator.wakeLock.request("screen");
    return () => lock.release();
  } catch {
    return () => {};
  }
}
