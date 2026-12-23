/** Choix de la tonalité des accords proposés. */
export const NOTES = "C C# Db D Eb E F F# Gb G Ab A Bb B".split(" ");
const DORIAN_NOTES = ["D", "E", "A", "B", "G"];
const MIXOLYDIAN_NOTES = ["D", "E", "A", "G"];

const GROUPS = [
  { label: "Majeur", keys: NOTES.map((note) => ({ note, mode: "maj", suffix: "" })) },
  { label: "Mineur", keys: NOTES.map((note) => ({ note, mode: "min", suffix: "m" })) },
  {
    label: "Modes",
    keys: [
      ...DORIAN_NOTES.map((note) => ({ note, mode: "dor", suffix: " dor" })),
      ...MIXOLYDIAN_NOTES.map((note) => ({ note, mode: "mix", suffix: " mix" })),
    ],
  },
];

export function fillKeys(select, editor) {
  const current = editor.getKey();
  for (const { label, keys } of GROUPS) {
    const group = document.createElement("optgroup");
    group.label = label;
    for (const { note, mode, suffix } of keys) {
      group.append(new Option(editor.showChord(note) + suffix, `${note} ${mode}`));
    }
    select.append(group);
  }
  if (![...select.options].some(({ value }) => value === current)) {
    select.add(new Option(current, current));
  }
  select.value = current;
  select.addEventListener("change", () => {
    editor.getSheet().key = select.value;
    editor.update();
  });
}
