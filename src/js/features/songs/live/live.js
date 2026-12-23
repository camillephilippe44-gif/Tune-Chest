/** Mode Live : la setlist en grand, page par page, l'écran toujours allumé. */
import { setCssVariables } from "../../../shared/dom.js";
import { render } from "../templates.js";
import { createAutoScroll } from "./auto-scroll.js";
import { createPage, listPages } from "./live-pages.js";
import { changeLiveSettings, liveSettings } from "./live-settings.js";

const SIZE_STEP = 2;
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
    refs.pages.scrollLeft = page * refs.pages.clientWidth;
    showPosition();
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

  function handleKey({ key }) {
    if (key === "ArrowRight") move(1);
    else if (key === "ArrowLeft") move(-1);
    else if (key === "Escape") close();
  }

  function close() {
    autoScroll.stop();
    document.removeEventListener("keydown", handleKey);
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
