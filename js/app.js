import { initScene } from "./scene.js?v=3";
import { loadDraw } from "./config.js?v=3";
import { lookup, normalizeCode, formatCode } from "./core.js?v=3";

initScene();

const $ = (id) => document.getElementById(id);
const sections = ["loading", "not-ready", "login", "result", "failure"];
function show(id) {
  for (const s of sections) $(s).classList.toggle("hidden", s !== id);
}

const STORE = "wichteln.login";
let data = null;

function saved() {
  try {
    const v = JSON.parse(localStorage.getItem(STORE) || "null");
    return v && v.id === data.id ? v : null;
  } catch {
    return null;
  }
}
function save(name, code) {
  try { localStorage.setItem(STORE, JSON.stringify({ id: data.id, name, code })); } catch {}
}
function forget() {
  try { localStorage.removeItem(STORE); } catch {}
}

function showResult(r) {
  $("giver").textContent = r.giver;
  $("partner").textContent = r.receiver;
  show("result");
}

function setBusy(busy) {
  const btn = $("login-btn");
  btn.disabled = busy;
  btn.innerHTML = busy ? '<span class="spinner"></span> Wird geprüft …' : "🎁 Wichtelpartner enthüllen";
}

function showError(text) {
  const el = $("login-error");
  el.textContent = text;
  el.classList.toggle("hidden", !text);
}

async function tryLogin(name, code, remember) {
  setBusy(true);
  showError("");
  try {
    const r = await lookup(data, name, code);
    if (!r) {
      showError("Name oder Geheimcode stimmt nicht. Bitte genau so eingeben, wie du ihn bekommen hast.");
      return false;
    }
    if (remember) save(name, code); else forget();
    showResult(r);
    return true;
  } catch (e) {
    showError("Fehler: " + e.message);
    return false;
  } finally {
    setBusy(false);
  }
}

$("code").addEventListener("input", (e) => {
  const c = normalizeCode(e.target.value).slice(0, 8);
  e.target.value = c.length > 4 ? `${c.slice(0, 4)}-${c.slice(4)}` : c;
});

$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $("name").value.trim();
  const code = $("code").value;
  if (!name) return showError("Bitte gib deinen Namen ein.");
  if (normalizeCode(code).length !== 8) return showError("Der Geheimcode hat 8 Zeichen (z. B. ABCD-EFGH).");
  await tryLogin(name, code, $("remember").checked);
});

$("logout").addEventListener("click", () => {
  forget();
  $("code").value = "";
  show("login");
});

(async function start() {
  try {
    data = await loadDraw();
  } catch (e) {
    $("failure-text").textContent = "Die Daten konnten nicht geladen werden. Prüfe deine Internetverbindung. (" + e.message + ")";
    return show("failure");
  }
  if (!data) return show("not-ready");

  // Persönlicher Direkt-Link: #n=Name&c=CODE (der Teil nach # wird nie an den Server gesendet)
  const hash = new URLSearchParams(location.hash.slice(1));
  if (hash.get("n") || hash.get("c")) {
    $("name").value = hash.get("n") || "";
    $("code").value = formatCode(hash.get("c") || "");
    history.replaceState(null, "", location.pathname + location.search);
  }

  const s = saved();
  if (s) {
    show("loading");
    const r = await lookup(data, s.name, s.code).catch(() => null);
    if (r) return showResult(r);
    forget();
  }
  show("login");
  if ($("name").value && $("code").value) $("login-btn").focus();
})();
