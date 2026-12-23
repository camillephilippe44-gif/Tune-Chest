/** Rubrique « Infos » : répertoires, note, niveau, notoriété, style, histoire… */
import {
  askText,
  getData,
  normalizeTitle,
  saveData,
  stopPlayback,
  toast,
} from "../../shared/legacy.js";
import { createContextChips, listContexts, openDiscography } from "../../shared/legacy-tune.js";
import { isPanelOpen, togglePanel } from "./card-state.js";
import { createComposerField } from "./composer-field.js";
import {
  DIFFICULTIES,
  POPULARITIES,
  POPULARITY_DETAILS,
  POPULARITY_ORDER,
  getLevelLabel,
} from "./labels.js";
import { toggleLearning } from "./learning.js";
import { redrawList, saveAndRedraw } from "./redraw.js";
import { createSetChoice } from "./sets-of-tune.js";
import { hasStyle, listStyles, setStyle } from "./styles.js";
import { render } from "./templates.js";

export function createInfoSection(tune) {
  const { content, refs } = render("info");
  fillContexts(refs.contexts, tune);
  fillRatings(refs, tune);
  fillStyles(refs, tune);
  refs.ceilidh.checked = Boolean(tune.kl);
  refs.ceilidh.addEventListener("click", () => {
    tune.kl = !tune.kl;
    saveData();
    redrawList();
  });
  refs.composer.replaceWith(createComposerField(tune));
  fillActions(refs, tune);
  fillText(refs.history, tune, "hist");
  fillText(refs.note, tune, "note");
  refs.source.textContent = describeSource(tune);
  return content;
}

/** Le bouton « ＋ Nouveau répertoire » ajoute lui-même son bouton : le clic est donc suivi ici. */
function fillContexts(container, tune) {
  container.append(createContextChips(tune.ctx || []));
  container.addEventListener("click", ({ target }) => {
    const context = listContexts()[target.dataset.k];
    if (context === undefined) return;
    const contexts = tune.ctx || [];
    tune.ctx = contexts.includes(context)
      ? contexts.filter((other) => other !== context)
      : [...contexts, context];
    saveData();
    redrawList();
  });
}

function fillRatings(refs, tune) {
  const createStar = (count) => {
    const star = createToggle(tune, "stars", count, "★");
    star.className = `star ${count <= (tune.stars || 0) ? "on" : ""}`;
    return star;
  };
  refs.stars.append(...[1, 2, 3, 4, 5].map(createStar));

  refs.levels.append(
    ...[-1, 1, 2, 3].map((level) => createToggle(tune, "lvl", level, getLevelLabel(level))),
  );
  refs.popularities.append(
    ...POPULARITY_ORDER.map((popularity) => {
      const button = createToggle(tune, "pop", popularity, POPULARITIES[popularity]);
      button.title = POPULARITY_DETAILS[popularity];
      return button;
    }),
  );
  refs.difficulties.append(
    ...[1, 2, 3].map((value) => createToggle(tune, "diff", value, DIFFICULTIES[value])),
  );
}

/** Bouton d'une note : toucher la note déjà choisie l'efface. */
function createToggle(tune, name, value, text) {
  const button = document.createElement("button");
  button.textContent = text;
  button.classList.toggle("p", tune[name] === value);
  button.dataset[name] = value;
  button.addEventListener("click", () => {
    tune[name] = tune[name] === value ? 0 : value;
    if (name === "lvl" && tune.lvl > 0) tune.learn = false;
    saveAndRedraw();
  });
  return button;
}

function fillStyles({ newStyle }, tune) {
  for (const style of listStyles()) {
    const button = document.createElement("button");
    const isChosen = hasStyle(tune, style);
    button.textContent = style;
    button.classList.toggle("p", isChosen);
    button.addEventListener("click", () => {
      setStyle(tune, style, !isChosen);
      saveData();
      redrawList();
    });
    newStyle.before(button);
  }
  newStyle.addEventListener("click", () => askNewStyle(tune));
}

async function askNewStyle(tune) {
  const answer = await askText("Nom du nouveau style (ex. : Leitrim, Shetland…)");
  const name = answer?.trim();
  if (!name) return;
  const known = listStyles().find((style) => normalizeTitle(style) === normalizeTitle(name));
  if (!known) (getData().sty ??= []).push(name);
  setStyle(tune, known || name, true);
  saveData();
  redrawList();
  toast("Style ajouté", tune.sty);
}

function fillActions(refs, tune) {
  if (tune.learn) {
    refs.learn.remove();
    refs.addToSet.remove();
    refs.progress.textContent = tune.wip ? "🔨 En cours" : "⏳ Pas commencé";
    refs.progress.classList.toggle("p", Boolean(tune.wip));
  } else {
    refs.progress.remove();
    if (!tune.abc) refs.addToSet.remove();
  }
  refs.learn.addEventListener("click", () => {
    toggleLearning(tune);
    toast("📚 À apprendre", tune.title);
  });
  refs.progress.addEventListener("click", () => {
    tune.wip = !tune.wip;
    saveAndRedraw();
  });
  refs.addToSet.addEventListener("click", () => {
    togglePanel("set", tune);
    redrawList();
  });
  refs.discography.addEventListener("click", () => openDiscography(String(tune.id)));
  if (isPanelOpen("set", tune) && tune.abc) refs.setChoice.replaceWith(createSetChoice(tune));
  else refs.setChoice.remove();
}

function fillText(textarea, tune, name) {
  textarea.value = tune[name] || "";
  textarea.addEventListener("change", () => {
    const text = textarea.value.trim();
    if (text) tune[name] = text;
    else delete tune[name];
    saveData();
    stopPlayback();
    redrawList();
  });
}

function describeSource({ src, added }) {
  const date = new Date(added || 0).toLocaleDateString("fr-FR");
  return `${src ? `Source : ${src} · ` : ""}Ajouté le ${date}`;
}
