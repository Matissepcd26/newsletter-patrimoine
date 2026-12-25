// node vercel/cours.test.js : dernière séance, référence et allègement des courbes
import assert from "node:assert";
import { alleger, seance } from "./api/cours.js";
const h = s => Date.parse(s), veille = [h("2026-12-23T16:00Z"), 100], jour = [h("2026-12-24T10:00Z"), 101];
const s = seance([veille, jour], [veille, jour], h("2026-12-24T13:00Z"), "Europe/Paris");
assert.deepEqual(s, {points: [veille, jour], reference: 100});
const pleine = Array.from({length: 8}, (_, i) => [jour[0] + i * 3e5, 101 + i]);
assert.deepEqual(seance([veille, ...pleine], [veille], h("2026-12-24T13:00Z"), "Europe/Paris").points, pleine);
assert.equal(seance([jour], [jour], h("2026-12-24T13:00Z"), "Europe/Paris").reference, undefined);
const l = alleger(Array.from({length: 1000}, (_, i) => [i, i]));
assert.ok(l.length <= 150 && l.at(-1)[0] === 999);
console.log("cours : ok");
