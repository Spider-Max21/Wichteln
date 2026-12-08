// Ausführen: node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import {
  drawAssignments, checkAssignments, createDraw, lookup, validateParticipants,
  normalizeName, normalizeCode, generateCode, CODE_ALPHABET,
} from "../js/core.js";

const NAMES = ["Anna", "Ben", "Clara", "David", "Emma", "Felix", "Jürgen"];

test("Auslosung: jeder genau einmal, niemand zieht sich selbst (10.000 Läufe)", () => {
  for (let n = 3; n <= 12; n++) {
    const names = Array.from({ length: n }, (_, i) => `P${i}`);
    for (let k = 0; k < 1000; k++) {
      const pairs = drawAssignments(names);
      assert.equal(pairs.length, n);
      assert.ok(checkAssignments(pairs));
    }
  }
});

test("Auslosung ist zufällig und gleichverteilt (n=4: 9 Derangements)", () => {
  const counts = new Map();
  const runs = 45000;
  for (let i = 0; i < runs; i++) {
    const key = drawAssignments(["A", "B", "C", "D"]).map((p) => p.receiver).join("");
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  assert.equal(counts.size, 9);
  for (const c of counts.values()) assert.ok(Math.abs(c - runs / 9) < runs / 9 * 0.1, `ungleich: ${c}`);
});

test("Validierung: zu wenige und doppelte Namen", () => {
  assert.ok(validateParticipants(["A", "B"]).errors.length);
  assert.ok(validateParticipants(["Anna", "anna ", "Ben"]).errors.length);
  assert.ok(validateParticipants(["Jürgen", "Jurgen", "Ben"]).errors.length);
  assert.deepEqual(validateParticipants(["  Anna ", "", "Ben", "Clara"]), { names: ["Anna", "Ben", "Clara"], errors: [] });
  assert.throws(() => drawAssignments(["A", "A", "B"]));
});

test("Codes: Format und Alphabet", () => {
  for (let i = 0; i < 200; i++) {
    const c = generateCode();
    assert.equal(c.length, 8);
    assert.ok([...c].every((ch) => CODE_ALPHABET.includes(ch)));
  }
  assert.equal(normalizeCode(" abcd-efgh "), "ABCDEFGH");
  assert.equal(normalizeName("  JÜRGEN   Müller "), "jurgen muller");
});

test("Verschlüsselung: jeder findet nur seinen Partner, falsche Codes scheitern", async () => {
  const { data, codes, pairs } = await createDraw(NAMES, { iterations: 2000 });
  const json = JSON.parse(JSON.stringify(data));
  const raw = JSON.stringify(data);
  for (const n of NAMES) assert.ok(!raw.includes(n), "Klarname in data.json");

  const truth = new Map(pairs.map((p) => [p.giver, p.receiver]));
  const seen = [];
  for (const { name, code } of codes) {
    const r = await lookup(json, name, code);
    assert.equal(r.receiver, truth.get(name));
    seen.push(r.receiver);
    // Varianten in Schreibweise
    assert.ok(await lookup(json, ` ${name.toUpperCase()} `, code.toLowerCase().replace("-", "")));
  }
  assert.equal(new Set(seen).size, NAMES.length);

  // Fremder Code / falscher Name / zufälliger Code
  assert.equal(await lookup(json, codes[0].name, codes[1].code), null);
  assert.equal(await lookup(json, codes[1].name, codes[0].code), null);
  assert.equal(await lookup(json, codes[0].name, "AAAA-AAAA"), null);
  assert.equal(await lookup(json, "Niemand", codes[0].code), null);
  assert.equal(await lookup(json, codes[0].name, "ABC"), null);
});

test("Manipulierte Daten werden nicht akzeptiert", async () => {
  const { data, codes } = await createDraw(["A", "B", "C"], { iterations: 1000 });
  const bad = structuredClone(data);
  for (const e of bad.entries) e.ct = e.ct.slice(0, -4) + (e.ct.endsWith("AAA=") ? "BBB=" : "AAA=");
  assert.equal(await lookup(bad, codes[0].name, codes[0].code), null);
  await assert.rejects(lookup({ foo: 1 }, "A", "AAAAAAAA"));
});
