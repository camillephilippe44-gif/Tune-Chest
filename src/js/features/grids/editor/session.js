/** Le morceau tel qu'il était à l'ouverture de l'éditeur, pour quitter sans enregistrer. */
export function openSession(tune) {
  let original = JSON.stringify(tune);
  return {
    isChanged: () => JSON.stringify(tune) !== original,
    accept() {
      original = JSON.stringify(tune);
    },
    cancel() {
      for (const name of Object.keys(tune)) delete tune[name];
      Object.assign(tune, JSON.parse(original));
    },
  };
}
