/** Petits outils d'affichage communs aux écrans : gabarits HTML, listes déroulantes, fenêtres. */

/**
 * Lit un fichier de gabarits (`<template id="…">`) et rend une fonction qui en crée des copies.
 *
 * `render("card")` rend `{ content, refs }` : `refs.title` est l'élément marqué `data-ref="title"`.
 * Les retours à la ligne entre deux balises ne servent qu'à la lisibilité : ils sont retirés.
 */
export function loadTemplates(html) {
  let source = null;

  return function render(name) {
    source ??= parseTemplates(html);
    const template = source.content.getElementById(name);
    if (!template) throw new Error(`Gabarit introuvable : ${name}`);
    const content = template.content.cloneNode(true);
    const refs = {};
    for (const element of content.querySelectorAll("[data-ref]")) {
      refs[element.dataset.ref] = element;
    }
    return { content, refs };
  };
}

function parseTemplates(html) {
  const source = document.createElement("template");
  source.innerHTML = html.replace(/>\s*\n\s*</g, "><");
  return source;
}

/** Ajoute des choix `{ value, label }` à une liste déroulante. */
export function addOptions(select, options) {
  for (const { value, label } of options) select.add(new Option(label, value));
}

/** Choisit une valeur si elle existe dans la liste ; sinon garde le choix en place. */
export function selectValue(select, value) {
  const wanted = String(value ?? "");
  if ([...select.options].some((option) => option.value === wanted)) select.value = wanted;
}

/** Texte HTML d'un gabarit rempli, pour les écrans que l'ancien code dessine encore. */
export function toHtml(content) {
  const holder = document.createElement("div");
  holder.append(content);
  return holder.innerHTML;
}

/** Écrit un texte, ou retire l'élément s'il n'y a rien à écrire. */
export function setTextOrRemove(element, text) {
  if (text) element.textContent = text;
  else element.remove();
}

/**
 * Donne des valeurs calculées au style, par des variables CSS : `{ "--rc": "#1e6fe0" }`.
 * L'attribut est écrit en entier, car la feuille de style reconnaît les cartes de couleur à `--rc`.
 */
export function setCssVariables(element, variables) {
  const declarations = Object.entries(variables).map(([name, value]) => `${name}:${value}`);
  element.setAttribute("style", declarations.join(";"));
}

/** Change certaines variables CSS et garde les autres ; une valeur vide retire la variable. */
export function updateCssVariables({ style }, variables) {
  for (const [name, value] of Object.entries(variables)) {
    if (value) style.setProperty(name, value);
    else style.removeProperty(name);
  }
}

/**
 * Ouvre une fenêtre ; toucher le fond la ferme. Rend la fonction qui la ferme.
 * `onClose` est appelée à chaque fermeture.
 */
export function openDialog(dialog, onClose = () => {}) {
  const close = () => {
    dialog.remove();
    onClose();
  };
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) close();
  });
  document.body.append(dialog);
  return close;
}
