/** Fenêtre de recherche : champ de saisie et résultats. */
import { loadTemplates } from "../../shared/dom.js";
import { closeMobileMenu, scrollToTop } from "../../bridges/common.js";
import { simplify } from "./matching.js";
import html from "./search.html";
import { searchEverywhere } from "./sources.js";

const render = loadTemplates(html);

const MIN_QUERY_LENGTH = 2;
const TYPING_PAUSE_MS = 120;
const RESULT_STEPS = { ArrowDown: 1, ArrowUp: -1 };

let closeCurrentPanel = null;

/** Ouvre la recherche, ou la ferme si elle est déjà ouverte. */
export function togglePanel() {
  if (closeCurrentPanel) closeCurrentPanel();
  else openPanel();
}

function openPanel() {
  const { content, refs } = render("panel");
  const { panel, input, results } = refs;
  let typingTimer = 0;

  const readKey = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key in RESULT_STEPS) {
      event.preventDefault();
      goToResult(results, input, RESULT_STEPS[event.key]);
    } else if (event.key === "Enter" && event.target === input) {
      event.preventDefault();
      refresh();
      results.querySelector("button")?.click();
    }
  };
  const close = () => {
    document.removeEventListener("keydown", readKey, true);
    clearTimeout(typingTimer);
    panel.remove();
    closeCurrentPanel = null;
  };
  const choose = (result) => {
    close();
    closeMobileMenu();
    result.open();
    scrollToTop();
  };
  const refresh = () => showResults(results, input.value.trim(), choose);

  document.addEventListener("keydown", readKey, true);
  refs.close.addEventListener("click", close);
  input.addEventListener("input", () => {
    clearTimeout(typingTimer);
    typingTimer = setTimeout(refresh, TYPING_PAUSE_MS);
  });

  closeCurrentPanel = close;
  document.body.append(content);
  refresh();
  // Tout de suite : après un délai, l'iPhone n'ouvrirait pas le clavier.
  input.focus();
}

/** ↑ ↓ passent d'un résultat à l'autre ; avant le premier, on revient au champ. */
function goToResult(results, input, step) {
  const places = [input, ...results.querySelectorAll("button")];
  const index = Math.max(0, places.indexOf(document.activeElement));
  places[Math.min(places.length - 1, Math.max(0, index + step))].focus();
}

function showResults(container, typedText, choose) {
  const query = simplify(typedText);
  if (query.length < MIN_QUERY_LENGTH) {
    container.replaceChildren(render("hint").content);
    return;
  }
  const groups = searchEverywhere(query, typedText);
  if (groups.length) {
    container.replaceChildren(...groups.map((group) => createGroup(group, choose)));
  } else {
    container.replaceChildren(render("nothing-found").content);
  }
}

function createGroup({ heading, results }, choose) {
  const { content, refs } = render("group");
  refs.heading.textContent = heading;
  refs.count.textContent = `(${results.length})`;
  content.append(...results.map((result) => createResult(result, choose)));
  return content;
}

function createResult(result, choose) {
  const { content, refs } = render("result");
  refs.label.textContent = result.label;
  if (result.detail) refs.detail.textContent = result.detail;
  else refs.detail.remove();
  refs.button.addEventListener("click", () => choose(result));
  return content;
}
