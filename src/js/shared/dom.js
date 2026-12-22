/** Petits outils d'affichage communs aux écrans : gabarits HTML et listes déroulantes. */

/**
 * Lit un fichier de gabarits (`<template id="…">`) et rend une fonction qui en crée des copies.
 *
 * `render("card")` rend `{ content, refs }` : `refs.title` est l'élément marqué `data-ref="title"`.
 * Les retours à la ligne entre deux balises ne servent qu'à la lisibilité : ils sont retirés.
 */
export function loadTemplates(html) {
  const source = document.createElement("template");
  source.innerHTML = html.replace(/>\s*\n\s*</g, "><");

  return function render(name) {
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
