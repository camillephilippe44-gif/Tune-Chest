/** Fenêtre « Modifier … morceaux » : un même changement pour tous les morceaux choisis. */
import { addOptions, openDialog } from "../../shared/dom.js";
import { confirmAction, getData, listRhythms, notify, toast } from "../../bridges/common.js";
import {
  DIFFICULTIES,
  LEVEL_NAMES,
  POPULARITIES,
  POPULARITY_ORDER,
  getLevelLabel,
} from "./labels.js";
import { redrawScreen, saveAndRedraw } from "./redraw.js";
import { removeTunes } from "./remove-tune.js";
import { listStyles } from "./styles.js";
import { render } from "./templates.js";
import { setRhythm } from "../../shared/music/abc-fields.js";
import { listRepertoires } from "../../shared/repertoires.js";

const setNumber = (name) => (tune, value) => {
  tune[name] = Number(value);
};

/** Choix `[valeur, nom]` de chaque liste, et ce qu'ils changent dans un morceau. */
const CHOICES = [
  {
    name: "Rythme",
    list: () => listRhythms().map((rhythm) => [rhythm, rhythm]),
    apply: (tune, rhythm) => {
      setRhythm(tune, rhythm);
    },
  },
  {
    name: "Statut",
    isLast: true,
    list: () => [
      ["learn", "📚 À apprendre"],
      ["known", "✓ Je le connais"],
      ["draft", "📝 En brouillon, à finir"],
    ],
    apply: (tune, status) => {
      if (status === "draft") {
        tune.draft = 1;
        return;
      }
      delete tune.draft;
      tune.learn = status === "learn";
      if (tune.learn) tune.lvl = 0;
    },
  },
  {
    name: "Niveau",
    list: () => [
      [0, LEVEL_NAMES[0]],
      ...[-1, 1, 2, 3].map((level) => [level, getLevelLabel(level)]),
    ],
    apply: (tune, level) => {
      tune.lvl = Number(level);
      if (tune.lvl) tune.learn = false;
    },
  },
  {
    name: "Notoriété",
    list: () => [
      [0, "Non renseignée"],
      ...[...POPULARITY_ORDER].reverse().map((value) => [value, POPULARITIES[value]]),
    ],
    apply: setNumber("pop"),
  },
  {
    name: "Difficulté",
    list: () => [[0, "Non renseignée"], ...[1, 2, 3].map((value) => [value, DIFFICULTIES[value]])],
    apply: setNumber("diff"),
  },
  {
    name: "Préférence",
    list: () => [[0, "Pas de note"], ...[1, 2, 3, 4, 5].map((count) => [count, "★".repeat(count)])],
    apply: setNumber("stars"),
  },
  {
    name: "Version",
    list: () => [
      [1, "✓ Version validée"],
      [0, "Version non validée"],
    ],
    apply: (tune, isValidated) => {
      if (isValidated === "1") {
        tune.fin = 1;
        delete tune.priv;
      } else {
        delete tune.fin;
      }
    },
  },
];

const countTunes = (count) => `${count} morceau${count > 1 ? "x" : ""}`;

export function openSelectionDialog(tunes, { onChange, onRemove }) {
  const { refs } = render("selection-dialog");
  const contexts = fillContexts(refs);
  const selects = createSelects(refs.choices);
  refs.title.textContent = `✏️ Modifier ${countTunes(tunes.length)}`;
  refs.apply.textContent = `Appliquer à ${countTunes(tunes.length)}`;
  refs.regions.append(...listStyles().map((style) => new Option("", style)));

  const close = openDialog(refs.dialog);
  refs.close.addEventListener("click", close);
  refs.apply.addEventListener("click", () => {
    addNewContext(refs.newContext.value.trim(), contexts);
    for (const tune of tunes) {
      for (const { apply, select } of selects) if (select.value) apply(tune, select.value);
      changeText(tune, "sty", refs.region, refs.clearsRegion);
      changeText(tune, "comp", refs.composer, refs.clearsComposer);
      changeContexts(tune, contexts);
    }
    close();
    saveAndRedraw();
    // Le bouton « Brouillons » compte peut-être un morceau de plus ou de moins.
    redrawScreen();
    onChange();
    toast("Modifié", countTunes(tunes.length));
  });
  refs.remove.addEventListener("click", async () => {
    const question = `Supprimer définitivement ces ${tunes.length} morceaux ?`;
    if (!(await confirmAction(`${question} Ils seront aussi retirés des suites.`))) return;
    removeTunes(tunes.map(({ id }) => id));
    close();
    saveAndRedraw();
    onRemove();
    notify(`${tunes.length} morceaux supprimés.`);
  });
}

function createSelects(container) {
  const selects = CHOICES.map(({ name, list, apply, isLast }) => {
    const { content, refs } = render("selection-choice");
    refs.name.textContent = name;
    refs.select.setAttribute("aria-label", name);
    addOptions(
      refs.select,
      list().map(([value, label]) => ({ value, label })),
    );
    return { content, apply, isLast, select: refs.select };
  });
  // « Statut » s'applique avant « Niveau », qui l'emporte, mais s'affiche en dernier.
  const isShownLast = (choice) => Number(Boolean(choice.isLast));
  const displayed = [...selects].sort((a, b) => isShownLast(a) - isShownLast(b));
  container.replaceWith(...displayed.map(({ content }) => content));
  return selects;
}

/** Chaque répertoire passe par trois états : inchangé, à ajouter, à retirer. */
function fillContexts({ contexts: container, noContext }) {
  const choice = { added: new Set(), removed: new Set() };
  const names = listRepertoires();
  if (names.length) noContext.remove();
  for (const name of names) {
    const button = document.createElement("button");
    button.textContent = name;
    button.addEventListener("click", () => {
      if (choice.added.delete(name)) choice.removed.add(name);
      else if (!choice.removed.delete(name)) choice.added.add(name);
      const isAdded = choice.added.has(name);
      const isRemoved = choice.removed.has(name);
      button.textContent = `${isAdded ? "＋ " : ""}${isRemoved ? "− " : ""}${name}`;
      button.classList.toggle("p", isAdded);
      button.classList.toggle("is-removed", isRemoved);
    });
    container.append(button);
  }
  return choice;
}

function addNewContext(name, { added }) {
  if (!name) return;
  added.add(name);
  const known = (getData().ctx ??= []);
  if (!known.includes(name)) known.push(name);
}

function changeContexts(tune, { added, removed }) {
  if (!added.size && !removed.size) return;
  const contexts = new Set([...(tune.ctx || []), ...added]);
  tune.ctx = [...contexts].filter((name) => !removed.has(name));
}

function changeText(tune, name, input, clears) {
  const text = input.value.trim();
  if (clears.checked) tune[name] = "";
  else if (text) tune[name] = text;
}
