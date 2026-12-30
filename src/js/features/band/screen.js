/** Espace 👥 Groupe : choix du groupe, dernières nouvelles, et l'écran de l'onglet ouvert. */
import { getActiveTab, notify, saveData, showScreen } from "../../bridges/common.js";
import { fetchMyPseudo, getMyPseudo, syncSharedDocuments } from "../../bridges/sharing.js";
import { listSheetsToDecide, openFreeSheet } from "../../bridges/band.js";
import { createGuestConcerts } from "../../bridges/guest-concerts.js";
import { createAccounts } from "./accounts/accounts.js";
import { createActivityLine, findLatestActivity } from "./activity.js";
import { createAgenda } from "./agenda/agenda.js";
import { createBandChoice, getChosenBand } from "./band-choice.js";
import { emptyOldBin, restoreFromBin } from "./bin.js";
import { openBinDialog } from "./bin-dialog.js";
import { getFirstName, loadFirstNames } from "./first-names.js";
import { loadMembers } from "./members.js";
import { openChecklists } from "./checklists/checklists-window.js";
import { openNotepad } from "./notepad/notepad.js";
import { createFirstSteps } from "./first-steps/first-steps.js";
import { manageMembers, openBandOptions } from "./options-dialog.js";
import { createPracticePage } from "./practice/practice-page.js";
import { convertArrangements } from "./repertoire/arrangements.js";
import { createRepertoire } from "./repertoire/repertoire.js";
import { setCurrency } from "./accounts/money.js";
import { getCurrency } from "./settings/settings.js";
import { createSetPage } from "./set-page/set-page.js";
import { createSongPage } from "./song-page/song-page.js";
import { createSetlists } from "./setlists/list.js";
import { showOpenSetlist } from "./setlists/page.js";
import { loadCalls } from "./substitutes/known-calls.js";
import { createBand, getBands, isBandTab, normalizeBand, view } from "./store.js";
import { createTasks } from "./tasks.js";
import { render } from "./templates.js";

/** Fenêtres qui restent ouvertes : l'écran n'est pas redessiné derrière elles. */
const OPEN_WINDOW = ".overlay, #shmmod";
const PARTS = {
  a: createAgenda,
  t: createTasks,
  r: createRepertoire,
  s: createSetlists,
  m: createAccounts,
  p: createPracticePage,
};

/** Bloc-notes et listes à cocher du groupe choisi ; rendent `false` sans groupe. */
export const showNotepad = () => showWindow(openNotepad);
export const showChecklists = () => showWindow(openChecklists);

function showWindow(open) {
  const band = getChosenBand();
  if (!band) return false;
  normalizeBand(band);
  open(band, () => {
    if (isBandTab(getActiveTab())) showBand();
  });
  return true;
}

export function showBand() {
  const tab = getActiveTab();
  if (/^bd[atrsmp]$/.test(tab)) view.v = tab[2];
  syncSharedDocuments();
  const bands = getBands();
  if (view.c >= bands.length) view.c = 0;
  const band = bands[view.c];
  if (!band) {
    showScreen(createWelcome());
    return;
  }

  normalizeBand(band);
  setCurrency(getCurrency(band));
  emptyOldBin(band);
  if (convertArrangements(band)) saveData();

  const openedSet = view.v === "r" && view.s && band.zs.find(({ id }) => id === view.s);
  if (openedSet) {
    showScreen(createSetPage(band, openedSet, showBand));
    return;
  }
  const openedSong = view.v === "r" && view.s && band.songs.find(({ id }) => id === view.s);
  if (openedSong) {
    showScreen(createSongPage(band, openedSong, showBand));
    return;
  }
  if (view.v === "s") {
    const page = showOpenSetlist(band, showBand);
    if (page) {
      showScreen(page);
      return;
    }
  }
  const screen = createHeader(band);
  const invite = () => manageMembers(band, showBand);
  screen.append(createFirstSteps(band, { invite, refresh: showBand }) || "");
  screen.append((PARTS[view.v] || createSetlists)(band, showBand));
  showScreen(screen);
  refreshFromServer(band);
}

function createWelcome() {
  const { content, refs } = render("welcome");
  refs.create.addEventListener("click", () => {
    const name = refs.name.value.trim();
    if (!name) {
      notify("Donne un nom au groupe.");
      return;
    }
    createBand(name);
    showBand();
  });
  content.append(createGuestConcerts());
  return content;
}

function createHeader(band) {
  const { content, refs } = render("band-header");
  refs.choice.replaceWith(createBandChoice(showBand));
  refs.options.addEventListener("click", () => openBandOptions(band, showBand));
  fillNews(refs, band);
  return content;
}

function fillNews(refs, band) {
  const latest = findLatestActivity(band);
  const binCount = band.bin?.length || 0;
  const toDecide = listSheetsToDecide(band);
  if (!latest && !binCount && !toDecide.length) {
    refs.news.remove();
    return;
  }
  if (latest) {
    const { content, refs: line } = createActivityLine(latest);
    if (!band.bin?.some(({ id }) => id === latest.b)) line.restore.remove();
    line.restore.addEventListener("click", () => {
      restoreFromBin(band, latest.b);
      showBand();
    });
    refs.latest.append(content);
  }
  refs.latest.append(...toDecide.map(createSheetToDecide));
  refs.bin.textContent = `🗑 Corbeille du groupe (${binCount})`;
  if (!binCount) refs.bin.remove();
  refs.bin.addEventListener("click", () => openBinDialog(band, showBand));
}

/** Correction d'une de mes grilles, en attente de ma réponse. */
function createSheetToDecide({ id, owner, title, by }) {
  const { line, author, name, open } = render("sheet-to-decide").refs;
  author.textContent = getFirstName(by);
  name.textContent = title;
  open.addEventListener("click", () => openFreeSheet(id, { owner, onClose: showBand }));
  return line;
}

/** Membres et pseudo : l'écran est redessiné s'ils ont changé. */
async function refreshFromServer(band) {
  const redraw = () => {
    if (isBandTab() && !document.querySelector(OPEN_WINDOW)) showBand();
  };
  loadMembers(band, redraw)
    .then(() => loadFirstNames(band))
    .then((hasChanged) => hasChanged && redraw());
  if (view.v === "a") {
    // Sans connexion, ou avant l'ouverture du service : la dernière liste connue reste affichée.
    loadCalls(band).then(
      (hasChanged) => hasChanged && redraw(),
      () => {},
    );
  }
  if (getMyPseudo()) return;
  const pseudo = await fetchMyPseudo();
  if (pseudo && isBandTab() && view.v === "t") showBand();
}
