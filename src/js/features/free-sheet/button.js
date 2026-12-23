/** Petit bouton d'une liste de choix. `content` : texte ou élément. */
export function createButton(content, onClick, { label, isOn, isDisabled } = {}) {
  const button = document.createElement("button");
  button.append(content);
  if (label) {
    button.ariaLabel = label;
    button.title = label;
  }
  button.classList.toggle("p", Boolean(isOn));
  button.disabled = Boolean(isDisabled);
  button.addEventListener("click", onClick);
  return button;
}
