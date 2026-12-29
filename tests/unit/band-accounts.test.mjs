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
  assert.equal(expenses.computeTripCost(264, 20), 5280);
  assert.equal(expenses.computeTripCost(673, 25), 16825);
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

const settings = await import("../../src/js/features/band/settings/settings.js");

test("chaque groupe a ses tarifs, et un trajet noté garde le sien", () => {
  const band = createBand({});
  assert.deepEqual(
    settings.listRates(band).map(({ r }) => r),
    [20, 25],
  );
  assert.equal(band.tar, undefined);
  settings.editChoices(band, "tar")[0].r = 31.5;
  assert.deepEqual(
    settings.listRates(band, 20).map(({ r }) => r),
    [31.5, 25, 20],
  );
  assert.equal(settings.listRates(createBand({}))[0].r, 20);
});

test("un nouveau groupe écrit son propre tarif, et il est gardé", () => {
  const band = createBand({ tar: [{ id: "t1", n: "Tarif du groupe" }] });
  assert.deepEqual(settings.listRates(band), []);
  assert.deepEqual(
    settings.listRates(band, 20).map(({ r }) => r),
    [20],
  );
  settings.saveFirstRate(band, 31.5);
  assert.deepEqual(
    settings.listRates(band).map(({ r }) => r),
    [31.5],
  );
});

test("un tarif au kilomètre peut avoir trois décimales", () => {
  assert.equal(settings.parseRate("0,529 €"), 52.9);
  assert.equal(settings.parseRate("0.25"), 25);
  for (const text of ["", "zéro", "-1", "0"]) assert.equal(settings.parseRate(text), null);
  assert.equal(expenses.computeTripCost(100, 52.9), 5290);
});

test("deux membres qui changent les tarifs en même temps ne créent pas de doublon", () => {
  const [local, remote] = [createBand({}), createBand({})];
  settings.editChoices(local, "tar")[0].r = 30;
  settings.editChoices(remote, "tar").push({ id: "n", n: "Moto", r: 15 });
  const merged = mergeChanges(createBand({}), local, remote);
  assert.deepEqual(
    merged.tar.map(({ id, r }) => [id, r]),
    [
      ["t1", 30],
      ["t2", 25],
      ["n", 15],
    ],
  );
});

test("un fichier de groupe donne un nouveau groupe, à mon pseudo", async () => {
  const { isBandFile, readBandFile } = await import("../../src/js/features/band/band-file.js");
  const file = {
    app: "tune-chest-band",
    me: "Ana",
    band: {
      name: " Essai ",
      sh: { id: "autre" },
      fr: [
        { id: "1", w: "Ana", c: 500 },
        { id: "2", w: "Bob", c: 300 },
      ],
      mus: [{ id: "Ana" }, { id: "Bob" }],
    },
  };
  assert.ok(isBandFile(file));
  assert.ok(!isBandFile({ app: "tune-chest-full", S: { tunes: [] } }));
  const band = readBandFile(file, "ana35");
  assert.equal(band.name, "Essai");
  assert.equal(band.sh, undefined);
  assert.deepEqual(expenses.computeShares(band, ["ana35", "Bob"]), [
    { n: "ana35", c: 500, due: 200 },
    { n: "Bob", c: 300, due: 0 },
  ]);
  assert.equal(file.band.fr[0].w, "Ana");
});

test("l'argent reçu d'un organisateur baisse le total du musicien", () => {
  const refund = { id: "r", w: "B", k: expenses.REFUND, c: -4000 };
  const band = createBand({ fr: [...createExpenses(), refund] });
  assert.deepEqual(listDue(expenses.computeShares(band, NAMES)), [0, 10, 20, 0]);
});

test("un pack applique sa remise, sans compter ses articles deux fois", () => {
  const products = [
    { id: "a", t: "cd", p: 1500 },
    { id: "b", t: "cd", p: 1500 },
    { id: "s", t: "ts", p: 2000 },
    { id: "duo", t: "pk", p: 2500, cd: 2 },
    { id: "fan", t: "pk", p: 3000, cd: 1, ts: 1 },
  ];
  const quantities = { a: 3, b: 1, s: 1, duo: 1, fan: 1 };
  // Un duo (25 €), un CD et t-shirt (30 €), et un CD seul (15 €).
  assert.equal(treasury.computeListPrice(products, quantities), 7000);
  assert.equal(treasury.countItems({ q: quantities }, products), 5);
  assert.equal(treasury.hasStock(products[3]), false);
});

test("compléter un groupe n'ajoute pas deux fois la même ligne", async () => {
  const { completeBand, readBandFile } = await import("../../src/js/features/band/band-file.js");
  const received = readBandFile({ band: { name: "X", res: [{ id: "1", c: 100 }] } });
  const band = createBand({ name: "Mon groupe", res: [{ id: "0", c: 50 }] });
  assert.equal(completeBand(band, received), 1);
  assert.equal(completeBand(band, received), 0);
  assert.equal(band.name, "Mon groupe");
  assert.equal(treasury.sumReserves(band), 150);
});

test("la remise à zéro garde les articles, et s'annule d'un geste", async () => {
  const reset = await import(`${accounts}/reset.js`);
  const band = createBand({
    fr: [...createExpenses(), { id: "old", w: "A", c: 900, x: { by: "A", at: "2026-01-01" } }],
    prd: [{ id: "p1", t: "cd", p: 1500 }],
    stk: [{ id: "s1", p: "p1", q: 10 }],
    vnt: [{ id: "v1", q: { p1: 4 }, m: { l: 6000 } }],
    res: [{ id: "r1", c: 5000 }],
  });
  reset.resetAccounts(band, true);
  assert.equal(reset.countAccounts(band, true), 0);
  assert.equal(treasury.countStock(band, "p1"), 0);
  assert.equal(treasury.sumReserves(band), 0);
  assert.equal(band.prd[0].x, undefined);
  const [last] = reset.listResets(band);
  assert.equal(last.records.length, 7);
  reset.cancelReset(last);
  assert.equal(treasury.countStock(band, "p1"), 6);
  assert.equal(expenses.listOpenExpenses(band).length, 4);
});

test("ventes et réserves masquées : la remise à zéro des frais n'y touche pas", async () => {
  const reset = await import(`${accounts}/reset.js`);
  const band = createBand({ fr: createExpenses(), res: [{ id: "r1", c: 5000 }] });
  assert.equal(reset.countAccounts(band, false), 4);
  reset.resetAccounts(band, false);
  assert.equal(expenses.listOpenExpenses(band).length, 0);
  assert.equal(treasury.sumReserves(band), 5000);
});
