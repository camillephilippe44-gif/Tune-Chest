/** Gabarits des diagrammes, et la liste des instruments. */
import { getInstrumentName } from "../../shared/legacy-chords.js";
import { loadTemplates } from "../../shared/dom.js";
import html from "./diagrams.html";
import { settings } from "./settings.js";

export const render = loadTemplates(html);

const INSTRUMENT_GROUPS = [
  { label: "Guitare", instruments: ["std", "dad"] },
  { label: "Mandoline", instruments: ["man"] },
  { label: "Bouzouki", instruments: ["bzke", "bzk", "bzka"] },
];

/** Ajoute un groupe de choix `{ value, label, isSelected }` à une liste déroulante. */
export function addOptionGroup(select, label, options) {
  const group = document.createElement("optgroup");
  group.label = label;
  group.append(...options.map(createOption));
  select.append(group);
}

/** `isSelected` est aussi écrit dans l'attribut : la grille copie le bandeau sous forme de texte. */
export const createOption = ({ value, label, isSelected }) =>
  new Option(label, value, isSelected, isSelected);

export function fillInstruments(select) {
  for (const { label, instruments } of INSTRUMENT_GROUPS) {
    addOptionGroup(
      select,
      label,
      instruments.map((instrument) => ({
        value: instrument,
        label: getInstrumentName(instrument),
        isSelected: instrument === settings.instrument,
      })),
    );
  }
}

export function createInstrumentSelect() {
  const { content, refs } = render("instrument");
  fillInstruments(refs.select);
  return content;
}
