/** Champs de la fenêtre « Source de la version » : ce qu'on y écrit va dans le brouillon. */

export function bindField(input, draft, name) {
  input.value = draft[name] || "";
  input.addEventListener("input", () => {
    draft[name] = input.value;
  });
}
/** Remplit des champs sans que la personne les tape : `{ a: [champ, texte] }`. */
export function fillFields(draft, fields) {
  for (const [name, [input, text]] of Object.entries(fields)) {
    draft[name] = text || "";
    input.value = draft[name];
  }
}
