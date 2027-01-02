/** Rangée de boutons dont un seul est choisi (`data-choice` donne la valeur de chacun). */
export function mountChoice(row, initialValue, onChoose = () => {}) {
  const buttons = [...row.querySelectorAll("[data-choice]")];
  let value = initialValue;

  function choose(newValue) {
    value = newValue;
    for (const button of buttons) button.classList.toggle("on", button.dataset.choice === value);
  }

  for (const button of buttons) {
    button.addEventListener("click", () => {
      choose(button.dataset.choice);
      onChoose(value);
    });
  }
  choose(initialValue);
  return { getValue: () => value };
}
