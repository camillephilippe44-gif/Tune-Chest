/** Heures habituelles : la roue du téléphone s'ouvre dessus au lieu de l'heure qu'il est. */
const USUAL_HOURS = { getIn: "17:00", soundcheck: "17:30" };

/** `refs` : `{ getIn, soundcheck }`. Un champ jamais touché reste vide. */
export function mountUsualHours(refs) {
  for (const [name, hour] of Object.entries(USUAL_HOURS)) {
    const input = refs[name];
    const suggest = () => {
      if (!input.value) input.value = hour;
    };
    // Avant que la roue s'ouvre ; `focus` seul arrive trop tard sur certains iPhone.
    input.addEventListener("mousedown", suggest);
    input.addEventListener("focus", suggest);
  }
}
