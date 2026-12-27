/** Comptes d'un groupe : frais, répartition, ventes, stocks, réserves (features/band/accounts/). */
import assert from "node:assert/strict";
import test from "node:test";
import { provide } from "../../src/js/bridges/registry.js";

provide({ translation: { language: "fr", translate: (text) => text } });

const accounts = "../../src/js/features/band/accounts";
const { parseAmount } = await import(`${accounts}/money.js`);
const expenses = await import(`${accounts}/expenses.js`);
const treasury = await import(`${accounts}/treasury.js`);
const { measureRoad, searchPlaces } = await import("../../src/js/services/road-distance.js");

const createBand = (values) => ({
  ...{ fr: [], frd: [], mus: [], prd: [], stk: [], vnt: [], cpt: [], res: [] },
  ...values,
});
const NAMES = ["A", "B", "C", "D"];
const listDue = (shares) => shares.map(({ due }) => due / 100);
const createExpenses = () =>
  [50, 100, 70, 50].map((euros, index) => ({ id: `f${index}`, w: NAMES[index], c: euros * 100 }));

test("une somme se lit avec virgule, espaces ou signe", () => {
  assert.equal(parseAmount("1 234,50 €"), 123450);
  assert.equal(parseAmount("307,25"), 30725);
  assert.equal(parseAmount("-40"), -4000);
  assert.equal(parseAmount("101 ?"), null);
  assert.equal(parseAmount(""), null);
});

test("un trajet coûte 0,20 € ou 0,25 € du kilomètre", () => {
  assert.equal(expenses.computeTripCost(264, expenses.LIGHT_RATE), 5280);
  assert.equal(expenses.computeTripCost(673, expenses.LOADED_RATE), 16825);
});

test("répartition : le total le plus bas est retiré à tout le monde", () => {
  const band = createBand({ fr: createExpenses() });
  assert.deepEqual(listDue(expenses.computeShares(band, NAMES)), [0, 50, 20, 0]);
});

test("un musicien sans frais met le plus bas à zéro, sauf s'il ne compte pas", () => {
  const band = createBand({ fr: createExpenses() });
  assert.deepEqual(listDue(expenses.computeShares(band, [...NAMES, "E"])), [50, 100, 70, 50, 0]);
  band.mus = [{ id: "E", off: 1 }];
  assert.deepEqual(listDue(expenses.computeShares(band, [...NAMES, "E"])), [0, 50, 20, 0]);
});

test("répartir remet les compteurs à zéro ; annuler les remet comme avant", () => {
  const band = createBand({ fr: createExpenses() });
  const split = { id: "r1", t: expenses.computeShares(band, NAMES) };
  expenses.applySplit(band, split);
  assert.equal(expenses.listOpenExpenses(band).length, 0);
  assert.equal(expenses.listExpensesOf(band, "r1").length, 4);
  expenses.cancelSplit(band, split);
  assert.equal(expenses.listOpenExpenses(band).length, 4);
});

test("le stock suit les ventes, et revient si une vente est retirée", () => {
  const sale = { id: "v1", q: { p1: 3 }, m: { l: 3000 } };
  const band = createBand({ stk: [{ id: "s1", p: "p1", q: 50 }], vnt: [sale] });
  assert.equal(treasury.countStock(band, "p1"), 47);
  sale.x = { at: "2026-01-01" };
  assert.equal(treasury.countStock(band, "p1"), 50);
});

test("une réserve part de la dernière somme comptée", () => {
  const reserve = { id: "r", c: 10000, at: "2026-01-02" };
  const band = createBand({
    res: [reserve],
    vnt: [
      { id: "v1", at: "2026-01-01", m: { l: 500 }, to: { l: "r" } },
      { id: "v2", at: "2026-01-03", m: { l: 1500, c: 900 }, to: { l: "r", c: "autre" } },
    ],
    cpt: [
      { id: "c1", at: "2026-01-04", k: "out", c: 200, ok: 1, res: "r" },
      { id: "c2", at: "2026-01-04", k: "out", c: 700, res: "r" },
      { id: "c3", at: "2026-01-05", k: "mv", c: 300, ok: 1, res: "autre", res2: "r" },
    ],
    frd: [{ id: "d1", at: "2026-01-06", res: "r", t: [{ due: 1000 }, { due: 0 }] }],
  });
  assert.equal(treasury.computeBalance(band, reserve), 10600);
});

test("bilan d'un concert : cachet et ventes, moins dépenses et frais", () => {
  const band = createBand({
    cpt: [
      { id: "1", k: "in", c: 60000, ev: "e" },
      { id: "2", k: "out", c: 5000, ev: "e" },
    ],
    vnt: [{ id: "3", m: { l: 9000, c: 1000 }, ev: "e" }],
    fr: [{ id: "4", c: 4000, ev: "e" }],
  });
  assert.equal(treasury.summarizeEvent(band, "e").rest, 61000);
  assert.equal(treasury.summarizeEvent(band, "autre").count, 0);
});

test("les communes passent avant les rues du même nom", async () => {
  const answer = (features) => ({ ok: true, json: async () => ({ features }) });
  const town = { label: "Châteauroux", type: "municipality", postcode: "36000" };
  const street = { label: "Rue de Châteauroux 17430 Tonnay-Charente", type: "street" };
  const geometry = { coordinates: [1.69, 46.81] };
  globalThis.fetch = async (address) =>
    answer([{ properties: address.includes("municipality") ? town : street, geometry }]);
  const names = (await searchPlaces("Chateauroux")).map(({ n }) => n);
  assert.deepEqual(names, ["Châteauroux (36)", "Rue de Châteauroux 17430 Tonnay-Charente"]);
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ distance: 131.7 }) });
  assert.equal(await measureRoad([0, 0], [1, 1]), 132);
});

const links = await import("../../src/js/features/band/contacts/links.js");
const { mergeChanges } = await import("../../src/js/shared/merge.js");

test("le mail de la fiche technique est prêt, avec son lien", () => {
  const sheets = [{ n: "Quartet", u: "https://exemple.fr/f?a=1&b=2" }];
  const event = { day: "samedi 2 mai 2026", place: "Salle" };
  const mail = links.writeSheetMail({ bandName: "Trio", contactName: "Ana", sheets, event });
  assert.match(mail.body, /Bonjour Ana,/);
  const address = new URL(links.toMailLink("ana@exemple.fr", mail));
  assert.equal(address.pathname, "ana@exemple.fr");
  assert.ok(address.searchParams.get("body").includes("Quartet : https://exemple.fr/f?a=1&b=2"));
});

test("le lien d'une fiche doit être une adresse internet", () => {
  assert.equal(links.readWebLink("javascript:alert(1)"), null);
  assert.equal(links.readWebLink("ma fiche"), null);
  assert.equal(links.readWebLink(" https://exemple.fr/f.pdf "), "https://exemple.fr/f.pdf");
});

test("un frais ajouté ailleurs pendant une répartition reste à répartir", () => {
  const base = createBand({ fr: createExpenses() });
  const local = structuredClone(base);
  const remote = structuredClone(base);
  expenses.applySplit(local, { id: "r1", t: [] });
  remote.fr.push({ id: "f9", w: "A", c: 900 });
  const merged = mergeChanges(base, local, remote);
  assert.deepEqual(
    expenses.listOpenExpenses(merged).map(({ id }) => id),
    ["f9"],
  );
});
