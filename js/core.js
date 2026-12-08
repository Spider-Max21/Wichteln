// Wichteln – Kernlogik (Auslosung + Verschlüsselung)
// Läuft identisch im Browser und in Node (>= 20) über die Web Crypto API.

const subtle = globalThis.crypto.subtle;
const enc = new TextEncoder();
const dec = new TextDecoder();

export const KDF_ITERATIONS = 400000;
// Ohne leicht verwechselbare Zeichen (0/O, 1/I/L)
export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 8;
export const MIN_PARTICIPANTS = 3;

// ---------- Hilfsfunktionen ----------

export function normalizeName(name) {
  return String(name ?? "")
    .normalize("NFKD")
    .replace(/ß/g, "ss")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeCode(code) {
  return String(code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function formatCode(code) {
  const c = normalizeCode(code);
  return c.length === 8 ? `${c.slice(0, 4)}-${c.slice(4)}` : c;
}

// Gleichverteilte Zufallszahl in [0, max) ohne Modulo-Verzerrung
export function randomInt(max) {
  if (!Number.isInteger(max) || max <= 0) throw new Error("max muss > 0 sein");
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  for (;;) {
    globalThis.crypto.getRandomValues(buf);
    if (buf[0] < limit) return buf[0] % max;
  }
}

export function generateCode() {
  let s = "";
  for (let i = 0; i < CODE_LENGTH; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return s;
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const toB64 = (buf) => {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
};
const fromB64 = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

// ---------- Teilnehmer prüfen ----------

export function validateParticipants(names) {
  const cleaned = names.map((n) => String(n).replace(/\s+/g, " ").trim()).filter(Boolean);
  const errors = [];
  if (cleaned.length < MIN_PARTICIPANTS) {
    errors.push(`Mindestens ${MIN_PARTICIPANTS} Teilnehmer nötig.`);
  }
  const seen = new Map();
  for (const n of cleaned) {
    const key = normalizeName(n);
    if (seen.has(key)) errors.push(`„${n}“ ist doppelt (wie „${seen.get(key)}“).`);
    else seen.set(key, n);
  }
  if (cleaned.some((n) => n.length > 40)) errors.push("Namen dürfen höchstens 40 Zeichen lang sein.");
  return { names: cleaned, errors };
}

// ---------- Auslosung ----------
// Gleichverteilte zufällige Permutation ohne Fixpunkt (Derangement):
// mischen und so lange wiederholen, bis niemand sich selbst zieht.
export function drawAssignments(names) {
  const { names: list, errors } = validateParticipants(names);
  if (errors.length) throw new Error(errors.join(" "));
  const idx = list.map((_, i) => i);
  let perm;
  do {
    perm = shuffle(idx);
  } while (perm.some((p, i) => p === i));
  return list.map((giver, i) => ({ giver, receiver: list[perm[i]] }));
}

export function checkAssignments(pairs) {
  const givers = new Set(pairs.map((p) => p.giver));
  const receivers = new Set(pairs.map((p) => p.receiver));
  return (
    givers.size === pairs.length &&
    receivers.size === pairs.length &&
    pairs.every((p) => p.giver !== p.receiver && givers.has(p.receiver))
  );
}

// ---------- Verschlüsselung ----------

async function deriveKey(name, code, salt, iterations) {
  const material = await subtle.importKey(
    "raw",
    enc.encode(`${normalizeName(name)}\u0000${normalizeCode(code)}`),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

// Erstellt die komplette Auslosung: Paare, Codes und die öffentliche, verschlüsselte data.json.
// onProgress(i, n) wird nach jedem verschlüsselten Eintrag aufgerufen.
export async function createDraw(names, { iterations = KDF_ITERATIONS, onProgress } = {}) {
  const pairs = drawAssignments(names);
  if (!checkAssignments(pairs)) throw new Error("Interner Fehler bei der Auslosung.");
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const usedCodes = new Set();
  const codes = [];
  const entries = [];
  for (let i = 0; i < pairs.length; i++) {
    let code;
    do code = generateCode(); while (usedCodes.has(code));
    usedCodes.add(code);
    const key = await deriveKey(pairs[i].giver, code, salt, iterations);
    const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
    const payload = enc.encode(JSON.stringify({ g: pairs[i].giver, r: pairs[i].receiver }));
    const ct = await subtle.encrypt({ name: "AES-GCM", iv }, key, payload);
    entries.push({ iv: toB64(iv), ct: toB64(ct) });
    codes.push({ name: pairs[i].giver, code: formatCode(code) });
    onProgress?.(i + 1, pairs.length);
  }
  const id = toB64(globalThis.crypto.getRandomValues(new Uint8Array(9)));
  const data = {
    app: "wichteln",
    version: 1,
    id,
    createdAt: new Date().toISOString(),
    count: pairs.length,
    kdf: { name: "PBKDF2", hash: "SHA-256", iterations, salt: toB64(salt) },
    // Reihenfolge gemischt, damit nichts aus der Position ablesbar ist
    entries: shuffle(entries),
  };
  return { data, codes, pairs };
}

// Sucht mit Name + Code den eigenen Eintrag. Gibt den Namen des Wichtelpartners zurück oder null.
export async function lookup(data, name, code) {
  if (!data || data.app !== "wichteln" || !Array.isArray(data.entries)) {
    throw new Error("Ungültige Auslosungsdaten.");
  }
  if (!normalizeName(name) || normalizeCode(code).length !== CODE_LENGTH) return null;
  const key = await deriveKey(name, code, fromB64(data.kdf.salt), data.kdf.iterations);
  for (const e of data.entries) {
    try {
      const plain = await subtle.decrypt({ name: "AES-GCM", iv: fromB64(e.iv) }, key, fromB64(e.ct));
      const obj = JSON.parse(dec.decode(plain));
      if (normalizeName(obj.g) === normalizeName(name)) return { giver: obj.g, receiver: obj.r };
    } catch {
      // falscher Schlüssel für diesen Eintrag – weiter
    }
  }
  return null;
}
