/** Répertoires (Session, Bal, un groupe…) : étiquettes portées par les morceaux et les suites (`ctx`). */
import { askText, getData, normalizeTitle, saveData } from "../bridges/common.js";

/** Les répertoires créés, et ceux trouvés sur les suites et les morceaux. */
export function listRepertoires() {
  const { ctx: created = [], sets, tunes } = getData();
  return [...new Set([...created, ...[...sets, ...tunes].flatMap((item) => item.ctx || [])])];
}

/** Un répertoire de ce nom existe déjà, aux accents et aux majuscules près. */
export const isKnownRepertoire = (name) =>
  listRepertoires().some((other) => normalizeTitle(other) === normalizeTitle(name));

export function addRepertoire(name) {
  const data = getData();
  data.ctx = [...(data.ctx || []), name];
  saveData();
}

/**
 * Un bouton par répertoire, et « ＋ Nouveau répertoire ».
 * `onToggle` reçoit la nouvelle liste des répertoires choisis, et si l'un d'eux vient d'être ajouté.
 */
export function createRepertoireButtons(selected, onToggle) {
  const toggle = (name) => {
    const isAdded = !selected.includes(name);
    onToggle(isAdded ? [...selected, name] : selected.filter((other) => other !== name), isAdded);
  };
  const buttons = listRepertoires().map((name) => {
    const button = createButton(name, () => toggle(name));
    button.classList.toggle("p", selected.includes(name));
    return button;
  });
  const addNew = async () => {
    const name = await askNewName();
    if (!name) return;
    if (!listRepertoires().includes(name)) addRepertoire(name);
    if (!selected.includes(name)) toggle(name);
  };
  const newButton = createButton("＋ Nouveau répertoire", addNew);
  newButton.classList.add("is-new");
  return [...buttons, newButton];
}

function createButton(text, onClick) {
  const button = document.createElement("button");
  button.className = "repertoire-choice";
  button.textContent = text;
  button.addEventListener("click", onClick);
  return button;
}

async function askNewName() {
  const answer = await askText(
    "Nom du nouveau répertoire (ex. : Session de Port-Louis, Poppy Seeds, Bal…)",
  );
  return (answer || "").trim();
}
