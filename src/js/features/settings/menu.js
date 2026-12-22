/** Menu ⚙ : ouverture, rubriques repliables, langue, et liens vers les autres écrans. */
import {
  goToTab,
  openFeedback,
  openHelp,
  redrawTuneList,
  scrollToTop,
  getLanguage,
} from "../../shared/legacy.js";
import {
  getAccount,
  getDeviceName,
  getKnownPseudo,
  getRecordingQuality,
  isAutoRecognitionOn,
} from "../../shared/legacy-account.js";
import { STORAGE } from "../../shared/legacy-profiles.js";
import { openAccountDialog } from "./account-dialog.js";
import { openProfilesDialog } from "./profiles-dialog.js";
import { readText, writeText } from "./local-settings.js";

const OPEN_SECTION_KEY = "tc_stgo";
const LISTENING_PLATFORM_KEY = "tc_plat";
const SCROLL_DELAY_MS = 30;

const find = (id) => document.getElementById(id);
const menu = find("menu");

export function mountMenu() {
  // Dans <body>, le menu passe au-dessus de tous les écrans.
  document.body.append(menu, find("stgbd"));
  find("gear").addEventListener("click", (event) => {
    event.stopPropagation();
    menu.hidden = !menu.hidden;
    if (!menu.hidden) showCurrentValues();
  });
  find("stgx").addEventListener("click", closeMenu);
  document.addEventListener("click", (event) => {
    if (!menu.contains(event.target)) closeMenu();
  });
  mountSections();
  mountLanguage();
  mountListeningPlatform();
  mountLinks();
}

function closeMenu() {
  menu.hidden = true;
}

function showCurrentValues() {
  const deviceName = find("devnm");
  if (document.activeElement !== deviceName) deviceName.value = getDeviceName();
  find("scnsel").value = isAutoRecognitionOn() ? "1" : "0";
  find("rqsel").value = getRecordingQuality();
  find("stgacc").textContent = describeAccount();
}

function describeAccount() {
  const account = getAccount();
  if (!account || account.dead) return "Pas encore de compte : synchro en ligne et partage";
  const pseudo = getKnownPseudo();
  return `Connecté${pseudo ? ` : ${pseudo}` : ""} · synchro, notifications`;
}

/** Une seule rubrique ouverte à la fois, la même en revenant dans les réglages. */
function mountSections() {
  menu.addEventListener("click", (event) => {
    const header = event.target.closest("[data-stg]");
    if (!header) return;
    event.stopPropagation();
    const wasOpen = header.getAttribute("aria-expanded") === "true";
    openSection(wasOpen ? "" : header.dataset.stg);
    if (wasOpen) return;
    setTimeout(
      () => header.scrollIntoView({ block: "nearest", behavior: "smooth" }),
      SCROLL_DELAY_MS,
    );
  });
  openSection(readText(OPEN_SECTION_KEY));
}

function openSection(name) {
  for (const header of menu.querySelectorAll("[data-stg]")) {
    const isOpen = header.dataset.stg === name;
    header.setAttribute("aria-expanded", isOpen);
    menu.querySelector(`[data-stgb="${header.dataset.stg}"]`).hidden = !isOpen;
  }
  writeText(OPEN_SECTION_KEY, name);
}

function mountLanguage() {
  find("lfr").addEventListener("click", () => changeLanguage("fr"));
  find("len").addEventListener("click", () => changeLanguage("en"));
  showLanguage();
}

export function showLanguage() {
  const buttons = [
    { button: find("lfr"), language: "fr", label: "Français" },
    { button: find("len"), language: "en", label: "English" },
  ];
  for (const { button, language, label } of buttons) {
    button.textContent = label;
    button.classList.toggle("on", getLanguage() === language);
  }
}

function changeLanguage(language) {
  closeMenu();
  if (language === getLanguage()) return;
  writeText(STORAGE.language, language);
  location.reload();
}

function mountListeningPlatform() {
  const select = find("platsel");
  select.value = readText(LISTENING_PLATFORM_KEY);
  select.addEventListener("change", () => {
    writeText(LISTENING_PLATFORM_KEY, select.value);
    redrawTuneList();
  });
}

function mountLinks() {
  const links = {
    acopen: openAccountDialog,
    prfopen: openProfilesDialog,
    instopen: () => goToTab("inst"),
    fbopen: openFeedback,
    hlpopen() {
      openHelp();
      scrollToTop();
    },
  };
  for (const [id, open] of Object.entries(links)) {
    find(id).addEventListener("click", () => {
      closeMenu();
      open();
    });
  }
}
