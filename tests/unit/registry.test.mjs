/** Registre des fonctions que les écrans se prêtent (src/js/bridges/registry.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { app, provide, provideState } from "../../src/js/bridges/registry.js";

test("une fonction donnée par un écran est disponible pour les autres", () => {
  provide({ sayHello: (name) => `Bonjour ${name}` });
  assert.equal(app.sayHello("Ana"), "Bonjour Ana");
});

test("deux écrans ne peuvent pas donner le même nom", () => {
  provide({ openThing: () => 1 });
  assert.throws(() => provide({ openThing: () => 2 }), /openThing/);
  assert.equal(app.openThing(), 1);
});

test("une valeur qui change se lit et s'écrit chez l'écran qui la garde", () => {
  const state = { tab: "cat" };
  provideState({
    shownTab: {
      get: () => state.tab,
      set(tab) {
        state.tab = tab;
      },
    },
  });
  app.shownTab = "sets";
  assert.equal(state.tab, "sets");
  assert.equal(app.shownTab, "sets");
});
