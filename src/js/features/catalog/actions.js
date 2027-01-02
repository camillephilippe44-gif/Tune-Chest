/** Boutons d'action du morceau ouvert : Versions, Éditeur, Modifier, Grille… */
import { displayTitle, stopPlayback, toast } from "../../bridges/common.js";
import {
  countVersionUpdates,
  editScore,
  hasFreeSheet,
  hasGrid,
  isAnnotating,
  isTablatureOnly,
  openMySheet,
  openTuneGrid,
  toggleAnnotation,
} from "../../bridges/tune.js";
import { FREE_SCORE } from "../../services/my-practice.js";
import { BAND, getCurrentApp } from "../../shared/apps.js";
import { getMySheet, getTuneKey } from "../../services/my-scores.js";
import { isSectionOpen, openSections, toggleSection } from "./card-state.js";
import { moveToDrafts } from "./draft.js";
import { toggleLearning } from "./learning.js";
import { askToRemove } from "./remove-tune.js";
import { redrawList } from "./redraw.js";
import { getSource } from "./source.js";
import { render } from "./templates.js";
import { openTuneExport } from "../../bridges/sharing.js";

const SCROLL_DELAY = 60;

export function createActions(tune, card) {
  const { content, refs } = render("actions");
  const actions = listActions(tune, card).filter(Boolean);
  const changed = getSource()?.changeActions?.(tune, actions) || actions;
  refs.actions.append(...changed.map(createAction));
  return content;
}

function createAction({ icon, label, title, count, onClick, ...state }) {
  const { button, ...refs } = render("action").refs;
  refs.icon.prepend(icon);
  refs.label.textContent = label;
  button.title = title;
  if (count) refs.count.textContent = count;
  else refs.count.remove();
  refs.count.classList.toggle("is-urgent", Boolean(state.isUrgent));
  button.classList.toggle("on", Boolean(state.isOn));
  button.classList.toggle("ok", Boolean(state.isDone));
  button.classList.toggle("del", Boolean(state.isDanger));
  button.toggleAttribute("data-annotates", Boolean(state.annotates));
  if (onClick) button.addEventListener("click", onClick);
  return button;
}

function listActions(tune, card) {
  const versions = tune.alts?.length;
  const isInfoOpen = isSectionOpen("info", tune);
  return [
    {
      id: "versions",
      icon: "🔀",
      label: versions ? `Versions (${versions + 1})` : "Versions",
      title: "Mes versions, celles des autres musiciens et de The Session",
      count: countVersionUpdates(tune) ? "🔄" : "",
      isUrgent: true,
      isOn: isSectionOpen("versions", tune),
      onClick: () => showSection("versions", tune),
    },
    tune.abc && {
      id: "editor",
      icon: "🎼",
      label: "Éditeur",
      title: isTablatureOnly() ? "Éditeur de tablature" : "Éditeur de partition",
      onClick: () => editScore(String(tune.id), card),
    },
    {
      id: "edit",
      icon: "✏️",
      label: "Modifier",
      title: "Rythme, tonalité, parties, transposer…",
      isOn: isSectionOpen("edit", tune) && !isInfoOpen,
      onClick: () => showEditSection(tune),
    },
    createGridAction(tune),
    createFreeScoreAction(tune),
    {
      id: "info",
      icon: "ℹ️",
      label: "Infos",
      title: "Infos",
      isOn: isInfoOpen,
      onClick: () => showSection("info", tune),
    },
    {
      id: "learn",
      icon: "📚",
      label: tune.learn ? "À appr. ✓" : "Apprendre",
      title: tune.learn ? "Retirer de « À apprendre »" : "Envoyer dans « À apprendre »",
      isOn: tune.learn,
      onClick: () => {
        toggleLearning(tune);
        const message = tune.learn ? "📚 À apprendre" : "📚 Retiré de « À apprendre »";
        toast(message, displayTitle(tune.title));
      },
    },
    !tune.draft && {
      id: "draft",
      icon: "📝",
      label: "Brouillon",
      title: "Mettre en brouillon : à finir, visible de toi seul",
      onClick: () => moveToDrafts(tune),
    },
    {
      id: "links",
      icon: "🎧",
      label: "En ligne",
      title: "Écouter des musiciens jouer ce morceau : YouTube, Spotify, Deezer…",
      count: tune.links?.length,
      isOn: isSectionOpen("links", tune),
      onClick: () => showSection("links", tune),
    },
    {
      id: "discs",
      icon: "💿",
      label: "Disques",
      title: "Discographie : les disques où ce morceau est joué",
      isOn: isSectionOpen("discs", tune),
      onClick: () => showSection("discs", tune),
    },
    // `annotates` : le stylet marque lui-même le bouton (js/features/ink/).
    tune.abc && {
      id: "ink",
      icon: "✍️",
      label: "Annoter",
      title: "Annoter la partition (stylet, souris)",
      isOn: isAnnotating(tune),
      annotates: true,
      onClick: () => toggleAnnotation(tune),
    },
    {
      id: "export",
      icon: "📤",
      label: "Exporter",
      title: "Imprimer, PDF, envoyer, partager",
      onClick: () => openTuneExport(tune),
    },
    {
      id: "remove",
      icon: "🗑",
      label: "Supprimer",
      title: "Supprimer le morceau",
      isDanger: true,
      onClick: () => askToRemove(tune),
    },
  ];
}

function createGridAction(tune) {
  const isDone = hasGrid(tune) || hasFreeSheet(tune);
  return {
    id: "grid",
    icon: "🎸",
    label: isDone ? "Grille ✓" : "+ Grille",
    title: isDone ? "Voir la grille d’accords" : "Créer une grille d’accords",
    isDone,
    onClick: () => openTuneGrid(tune, redrawList),
  };
}

/**
 * Ma partition libre, pour le Live et Réviser : dans ReelMate Band. Ailleurs, celle qui est déjà
 * écrite reste accessible.
 */
function createFreeScoreAction(tune) {
  const key = getTuneKey(tune.id);
  const isDone = Boolean(getMySheet(key, FREE_SCORE));
  if (!isDone && getCurrentApp() !== BAND) return null;
  return {
    id: "free",
    icon: "🎻",
    label: isDone ? "Libre ✓" : "Libre",
    title: "Ma partition libre sur ce morceau",
    isDone,
    onClick: () =>
      openMySheet(key, FREE_SCORE, { title: displayTitle(tune.title), onClose: redrawList }),
  };
}

function showSection(name, tune) {
  toggleSection(name, tune);
  redrawList();
}

/** « Infos » contient déjà les modifications : on passe alors de l'une à l'autre. */
function showEditSection(tune) {
  const id = String(tune.id);
  if (openSections.info.delete(id)) openSections.edit.add(id);
  else toggleSection("edit", tune);
  stopPlayback();
  redrawList();
  if (!isSectionOpen("edit", tune)) return;
  setTimeout(() => {
    const section = document.querySelector("#list .sect.fixs");
    section?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, SCROLL_DELAY);
}
