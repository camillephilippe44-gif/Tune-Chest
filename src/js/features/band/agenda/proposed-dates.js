/** Dates proposées dans une fenêtre : en ajouter, en changer, en enlever. */
import { createId } from "../../../bridges/sharing.js";
import { last } from "../../../shared/lists.js";
import { render } from "../templates.js";
import { suggestNextDate } from "./polls.js";

/** `hasPeriod` : dit si chaque date a aussi un dernier jour. */
export function mountProposedDates(
  list,
  addButton,
  { initialDates = [], hasPeriod, onChange = () => {} },
) {
  let dates = initialDates.map((date) => ({ h: "", d2: "", ...date }));
  if (!dates.length) dates = [{ id: createId(), d: "", h: "", d2: "" }];
  addButton.addEventListener("click", () => {
    dates.push({ id: createId(), ...suggestNextDate(last(dates)) });
    draw();
  });
  draw();
  return { draw, getDates: () => dates };

  function draw() {
    list.replaceChildren(...dates.map(createDateRow));
    onChange(dates);
  }

  function createDateRow(date) {
    const { content, refs: row } = render("proposed-date");
    const fields = { d: row.day, h: row.hour, d2: row.lastDay };
    for (const [name, input] of Object.entries(fields)) {
      input.value = date[name];
      const change = () => {
        date[name] = input.value;
        onChange(dates);
      };
      input.addEventListener("input", change);
      input.addEventListener("change", change);
    }
    if (!hasPeriod()) row.period.remove();
    if (dates.length === 1) row.remove.remove();
    row.remove.addEventListener("click", () => {
      dates = dates.filter((other) => other !== date);
      draw();
    });
    return content;
  }
}
