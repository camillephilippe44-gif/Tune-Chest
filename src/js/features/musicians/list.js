/** Liste des musiciens : recherche, amis, demandes, classement. */
import { addOptions, selectValue } from "../../shared/dom.js";
import {
  describeError,
  getActiveTab,
  getFullName,
  getMyId,
  isAdministrator,
  isSignedIn,
  normalizeTitle,
  showScreen,
  toast,
} from "../../bridges/common.js";
import { loadProfiles } from "../../bridges/messages.js";
import {
  areFriendsLoaded,
  canSeeCatalogue,
  changeFriend,
  countReceivedRequests,
  getFirstName,
  getFriendStatus,
  getInstruments,
  getLastName,
  loadFriends,
} from "../../bridges/musicians.js";
import { isBannedByAdmin } from "../../bridges/roles.js";
import { createContributors, isBestContributor } from "./contributors.js";
import { mountLetterBar } from "./letter-bar.js";
import { createMusicianRow } from "./musician-row.js";
import { buildSections, sortByPseudo } from "./sections.js";
import { chooseSheetFor } from "./space-member.js";
import { listState } from "./state.js";
import { fetchMusicians } from "./store.js";
import { createNote, render } from "./templates.js";

const ORDERS = [
  { value: "", label: "Classer : pseudo" },
  { value: "n", label: "Classer : nom" },
  { value: "p", label: "Classer : prénom" },
  { value: "i", label: "Classer : instrument" },
];

const isMe = ({ user_id: userId }) => userId === getMyId();
const isFriend = ({ user_id: userId }) => getFriendStatus(userId) === "f";

export async function showList(openMusician) {
  if (!isSignedIn()) {
    showScreen(render("signed-out").content);
    return;
  }
  const { content, refs } = render("musicians");
  const redraw = () => drawList(refs);
  refs.search.value = listState.search;
  refs.search.addEventListener("input", () => {
    listState.search = refs.search.value;
    redraw();
  });
  addOptions(refs.order, ORDERS);
  selectValue(refs.order, listState.order);
  refs.order.addEventListener("change", () => {
    listState.order = refs.order.value;
    redraw();
  });
  refs.list.addEventListener("click", (event) => handleClick(event, { redraw, openMusician }));
  showScreen(content);

  try {
    const [musicians] = await Promise.all([fetchMusicians(), loadFriends()]);
    listState.musicians = sortByPseudo(musicians);
    await loadProfiles(musicians.map(({ user_id: userId }) => userId));
  } catch (error) {
    refs.list.replaceChildren(createNote(describeError(error)));
    return;
  }
  if (getActiveTab() === "mus" && refs.list.isConnected) redraw();
}

function drawList(refs) {
  drawRelations(refs);
  drawContributors(refs);
  drawHelp(refs);
  const musicians = listMatching();
  if (musicians.length) refs.list.replaceChildren(...createSections(musicians));
  else refs.list.replaceChildren(createNote(explainEmptyList()));
  mountLetterBar(refs.list);
}

/** L'explication ne sert qu'à ceux qui n'ont pas encore d'ami. */
function drawHelp({ help }) {
  help.hidden = listState.musicians.some((one) => isFriend(one) && !isMe(one));
}

/** Le classement s'efface pendant une recherche. */
function drawContributors({ contributors }) {
  const isShown = areFriendsLoaded() && listState.relation !== "req" && !listState.search;
  contributors.replaceChildren(isShown ? createContributors(listState.musicians) : "");
}

/** « Tous les musiciens », « Mes amis », « Demandes ». Rien si le serveur ne donne pas les amis. */
function drawRelations(refs) {
  if (!areFriendsLoaded()) {
    refs.relations.replaceChildren();
    return;
  }
  const friendCount = listState.musicians.filter((one) => isFriend(one) && !isMe(one)).length;
  const requestCount = countReceivedRequests();
  const choices = [
    ["all", "👥 Tous les musiciens"],
    ["f", `🤝 Mes amis (${friendCount})`],
    ["req", `📨 Demandes${requestCount ? ` (${requestCount})` : ""}`],
  ];
  const buttons = choices.map(([relation, label]) => {
    const { button } = render("filter-button").refs;
    button.textContent = label;
    button.classList.toggle("p", listState.relation === relation);
    button.addEventListener("click", () => {
      listState.relation = relation;
      drawList(refs);
    });
    return button;
  });
  refs.relations.replaceChildren(...buttons);
}

function listMatching() {
  const search = normalizeTitle(listState.search);
  return listState.musicians.filter((musician) => {
    const isHidden = isBannedByAdmin(musician.user_id) && !isAdministrator() && !isMe(musician);
    return !isHidden && matchesRelation(musician) && getSearchText(musician).includes(search);
  });
}

function matchesRelation(musician) {
  if (!areFriendsLoaded() || listState.relation === "all") return true;
  if (listState.relation === "f") return isFriend(musician) || isMe(musician);
  return getFriendStatus(musician.user_id) === "in";
}

const getSearchText = ({ user_id: userId, pseudo }) =>
  normalizeTitle([pseudo, getFullName(userId), getInstruments(userId).join(" ")].join(" "));

function createSections(musicians) {
  const sections = buildSections(musicians, {
    order: listState.order,
    myId: getMyId(),
    isFriend,
    recallsFriends: areFriendsLoaded() && listState.relation === "all" && !listState.search,
    getInstruments: ({ user_id: userId }) => getInstruments(userId),
    getLastName: ({ user_id: userId }) => getLastName(userId),
    getFirstName: ({ user_id: userId }) => getFirstName(userId),
  });
  return sections.flatMap(({ title, letter, startsAll, musicians: members }) => {
    const rows = members.map((musician) =>
      createMusicianRow(musician, {
        isBest: isBestContributor(listState.musicians, musician.user_id),
      }),
    );
    return title ? [createHeading(title, letter, startsAll), ...rows] : rows;
  });
}

function createHeading(title, letter, startsAll) {
  const { heading } = render("heading").refs;
  heading.textContent = title;
  heading.classList.toggle("starts-all", Boolean(startsAll));
  if (letter) heading.dataset.az = letter;
  return heading;
}

const explainEmptyList = () =>
  listState.musicians.length
    ? "Aucun pseudo ne correspond."
    : "Personne n’a encore rendu son catalogue visible. Sois le premier : ⚙ → 👤 Compte.";

async function handleClick(event, { redraw, openMusician }) {
  const row = event.target.closest("[data-mu]");
  if (!row) return;
  const musician = listState.musicians.find(({ user_id: userId }) => userId === row.dataset.mu);
  const friendButton = event.target.closest("[data-fr]");
  if (friendButton) {
    friendButton.disabled = true;
    await changeFriend(musician.user_id, friendButton.dataset.fr, musician.pseudo);
    redraw();
  } else if (event.target.closest("[data-member]")) {
    chooseSheetFor(musician, redraw);
  } else if (checkCatalogueAccess(musician)) {
    openMusician(musician);
  }
}

/** Rend `true` si le catalogue peut s'ouvrir ; sinon dit pourquoi il reste fermé. */
function checkCatalogueAccess({ user_id: userId, pseudo, nt: tuneCount }) {
  if (!canSeeCatalogue(userId)) {
    const isWaiting = getFriendStatus(userId) === "out";
    toast(
      `🔒 ${pseudo || "Ce musicien"}`,
      isWaiting
        ? "Ta demande d’ami attend sa réponse"
        : "Ajoute-le en ami pour voir ses morceaux et lui écrire",
    );
    return false;
  }
  if (tuneCount == null) {
    toast(`👤 ${pseudo || ""}`, "Pas de catalogue visible pour l’instant");
    return false;
  }
  return true;
}
