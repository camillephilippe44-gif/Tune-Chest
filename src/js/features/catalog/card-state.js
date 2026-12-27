/** Ce qui est déplié dans les cartes : groupes, rubriques, petits panneaux. */

/** Rubriques dépliées, par identifiant de morceau. */
export const openSections = {
  info: new Set(),
  edit: new Set(),
  links: new Set(),
  versions: new Set(),
  discs: new Set(),
};

/** Groupes dépliés, sous la forme `regroupement|nom`. */
export const openGroups = new Set();

/** Petits panneaux : un seul morceau à la fois. `null` : fermé. */
const panels = { level: null, set: null, transpose: null, keys: null };

export const isPanelOpen = (name, tune) => panels[name] === String(tune.id);
export function togglePanel(name, tune) {
  panels[name] = isPanelOpen(name, tune) ? null : String(tune.id);
}
export function closePanel(name) {
  panels[name] = null;
}

export const isSectionOpen = (name, tune) => openSections[name].has(String(tune.id));
export const toggleSection = (name, tune) => toggle(openSections[name], String(tune.id));

/** Ajoute la valeur à l'ensemble, ou l'en retire si elle y était. */
export function toggle(set, value) {
  if (!set.delete(value)) set.add(value);
}
