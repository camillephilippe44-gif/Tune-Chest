/**
 * Registre : ce que chaque écran prête aux autres.
 *
 * Un écran n'importe jamais un autre écran. Il donne ses fonctions ici, dans son `index.js`
 * (`provide`), et les autres s'en servent par les fonctions de js/bridges/, qui lisent `app`.
 */
export const app = {};

/** Donne des fonctions aux autres écrans : `provide({ showCatalog })`. */
export function provide(services) {
  provideState(Object.getOwnPropertyDescriptors(services));
}

/** Donne une valeur qui change : `provideState({ activeTab: { get, set } })`. */
export function provideState(properties) {
  const [duplicate] = Object.keys(properties).filter((name) => name in app);
  if (duplicate) throw new Error(`Déjà fourni par un autre écran : ${duplicate}`);
  Object.defineProperties(app, properties);
}
