/** Noms des parties, à la place de A, A′… : `grid.pn`, `{ groupe: nom }`. */
import { listParts } from "../../model/parts.js";
import { render } from "../../templates.js";

/** Parties telles qu'elles seraient nommées toutes seules : `[{ group, label, firstBar }]`. */
export function listNamedParts(grid) {
  const parts = new Map();
  for (const { group, label, start } of listParts({ ...grid, pn: null }) || []) {
    if (!parts.has(group)) parts.set(group, { group, label, firstBar: start + 1 });
  }
  return [...parts.values()];
}

export function createPartNames(editor) {
  const { grid } = editor;
  const parts = listNamedParts(grid);
  if (!parts.length) return render("no-part").content;
  const { content, refs } = render("part-names");
  refs.rows.append(
    ...parts.map(({ group, label, firstBar }) => {
      const { content: row, refs: found } = render("part-name");
      const automaticName = label.replace(/'/g, "′");
      found.label.textContent = `${automaticName} · mes. ${firstBar}`;
      found.input.placeholder = automaticName;
      found.input.value = grid.pn?.[group] || "";
      found.input.addEventListener("change", () => {
        rename(grid, group, found.input.value.trim());
        editor.commit();
      });
      return row;
    }),
  );
  return content;
}

function rename(grid, group, name) {
  const names = { ...grid.pn };
  if (name) names[group] = name;
  else delete names[group];
  if (Object.keys(names).length) grid.pn = names;
  else delete grid.pn;
}
