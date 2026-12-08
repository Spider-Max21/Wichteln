import { initScene } from "./scene.js?v=3";
import { CONFIG, loadDraw, publicUrl, githubNewFileUrl, githubUploadUrl } from "./config.js?v=3";
import { createDraw, validateParticipants, normalizeCode } from "./core.js?v=3";

initScene();

const $ = (id) => document.getElementById(id);
const sections = ["loading", "setup", "pending", "done", "failure"];
const show = (id) => sections.forEach((s) => $(s).classList.toggle("hidden", s !== id));

const STORE = "wichteln.admin";
const load = () => { try { return JSON.parse(localStorage.getItem(STORE) || "null"); } catch { return null; } };
const store = (v) => { try { localStorage.setItem(STORE, JSON.stringify(v)); } catch {} };
const clear = () => { try { localStorage.removeItem(STORE); } catch {} };

const DRAFT = "wichteln.admin.names";

let local = load();
let pollTimer = null;

// ---------- Schritt 1 ----------
function updateCount() {
  const { names } = validateParticipants($("names").value.split("\n"));
  $("count").textContent = names.length;
  try { localStorage.setItem(DRAFT, $("names").value); } catch {}
}

function setupError(text) {
  $("setup-error").textContent = text;
  $("setup-error").classList.toggle("hidden", !text);
}

$("names").addEventListener("input", () => { updateCount(); setupError(""); $("confirm").classList.add("hidden"); $("draw-btn").classList.remove("hidden"); });

$("draw-btn").addEventListener("click", () => {
  const { errors } = validateParticipants($("names").value.split("\n"));
  if (errors.length) return setupError(errors.join(" "));
  $("draw-btn").classList.add("hidden");
  $("confirm").classList.remove("hidden");
});
$("confirm-no").addEventListener("click", () => {
  $("confirm").classList.add("hidden");
  $("draw-btn").classList.remove("hidden");
});
$("confirm-yes").addEventListener("click", async () => {
  // Sicherheitsnetz: niemals auslosen, wenn bereits eine Auslosung veröffentlicht ist
  const existing = await loadDraw().catch(() => null);
  if (existing) return showDone(existing);

  const btn = $("confirm-yes");
  btn.disabled = true;
  $("confirm-no").disabled = true;
  try {
    const { names } = validateParticipants($("names").value.split("\n"));
    const { data, codes } = await createDraw(names, {
      onProgress: (i, n) => { btn.innerHTML = `<span class="spinner"></span> ${i}/${n}`; },
    });
    local = { id: data.id, data, codes, sent: {} };
    store(local);
    showPending();
  } catch (e) {
    setupError(e.message);
    $("confirm").classList.add("hidden");
    $("draw-btn").classList.remove("hidden");
  } finally {
    btn.disabled = false;
    $("confirm-no").disabled = false;
    btn.textContent = "Ja, auslosen";
  }
});

// ---------- Schritt 2 ----------
function dataJson() {
  return JSON.stringify(local.data) + "\n";
}

function showPending() {
  $("pending-count").textContent = local.data.count;
  $("gh-link").href = githubNewFileUrl(dataJson());
  $("upload-link").href = githubUploadUrl();
  show("pending");
  startPolling();
}

async function checkPublished(manual) {
  const status = $("check-status");
  if (manual) status.textContent = "Prüfe …";
  try {
    const d = await loadDraw();
    if (d && local && d.id === local.id) {
      stopPolling();
      return showDone(d);
    }
    if (d && (!local || d.id !== local.id)) {
      stopPolling();
      return showDone(d);
    }
    status.textContent = manual
      ? "Noch nicht gespeichert bzw. noch nicht online (dauert nach dem Commit ca. 1 Minute)."
      : "Warte auf Speicherung …";
  } catch (e) {
    status.textContent = "Prüfung fehlgeschlagen: " + e.message;
  }
}
function startPolling() {
  stopPolling();
  pollTimer = setInterval(() => checkPublished(false), 15000);
}
function stopPolling() { clearInterval(pollTimer); pollTimer = null; }

document.addEventListener("visibilitychange", () => {
  if (!document.hidden && pollTimer) checkPublished(false);
});
$("check-btn").addEventListener("click", () => checkPublished(true));
$("download-btn").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([dataJson()], { type: "application/json" }));
  a.download = "data.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
});
$("discard-btn").addEventListener("click", () => {
  if (!confirm("Auslosung wirklich verwerfen? Nur tun, wenn sie NICHT auf GitHub gespeichert wurde.")) return;
  stopPolling();
  clear();
  local = null;
  show("setup");
});

// ---------- Schritt 3 ----------
function personalMessage(name, code) {
  const url = publicUrl();
  const direct = `${url}#n=${encodeURIComponent(name)}&c=${normalizeCode(code)}`;
  return (
    `🎄 Hallo ${name}! Die Wichtel-Auslosung für die ${CONFIG.event} ist fertig.\n\n` +
    `Hier erfährst du, wen du beschenkst:\n${direct}\n\n` +
    `Oder ${url} öffnen und eingeben:\nName: ${name}\nGeheimcode: ${code}\n\n` +
    `Bitte nicht weitergeben 🤫🎁`
  );
}

function renderCodes() {
  const list = $("code-list");
  list.replaceChildren();
  const sorted = local.codes.slice().sort((a, b) => a.name.localeCompare(b.name, "de"));
  for (const { name, code } of sorted) {
    const li = document.createElement("li");
    if (local.sent?.[name]) li.classList.add("sent");
    const who = document.createElement("div");
    who.className = "who";
    const b = document.createElement("b");
    b.textContent = (local.sent?.[name] ? "✓ " : "") + name;
    const c = document.createElement("code");
    c.textContent = code;
    who.append(b, c);
    const wa = document.createElement("a");
    wa.className = "btn green small";
    wa.target = "_blank";
    wa.rel = "noopener";
    wa.href = "https://wa.me/?text=" + encodeURIComponent(personalMessage(name, code));
    wa.textContent = "WhatsApp";
    wa.addEventListener("click", () => {
      local.sent = { ...(local.sent || {}), [name]: true };
      store(local);
      setTimeout(renderCodes, 300);
    });
    li.append(who, wa);
    list.appendChild(li);
  }
}

function showDone(d) {
  const date = new Date(d.createdAt).toLocaleString("de-DE", { dateStyle: "long", timeStyle: "short" });
  $("done-info").textContent = `Ausgelost am ${date} für ${d.count} Teilnehmer. Eine neue Auslosung ist nicht möglich.`;
  const url = publicUrl();
  $("public-link").href = url;
  $("public-link").textContent = url;

  if (local && local.id === d.id) {
    $("codes-box").classList.remove("hidden");
    $("no-codes").classList.add("hidden");
    renderCodes();
    const group =
      `🎄 Das Wichteln für die ${CONFIG.event} ist ausgelost!\n\nHier erfährst du, wen du beschenkst: ${url}\n` +
      `Deinen persönlichen Geheimcode bekommst du gleich von mir per Einzelnachricht. 🎁`;
    $("group-msg").href = "https://wa.me/?text=" + encodeURIComponent(group);
  } else {
    if (local) { clear(); local = null; } // veraltete lokale Auslosung
    $("codes-box").classList.add("hidden");
    $("no-codes").classList.remove("hidden");
  }
  show("done");
}

$("copy-all").addEventListener("click", async () => {
  const text =
    `Wichteln – Geheimcodes (${publicUrl()})\n` +
    local.codes.map((c) => `${c.name}: ${c.code}`).join("\n");
  try {
    await navigator.clipboard.writeText(text);
    $("copy-all").textContent = "✓ Kopiert";
  } catch {
    prompt("Zum Kopieren markieren:", text);
  }
  setTimeout(() => ($("copy-all").textContent = "📋 Alle Codes kopieren"), 2000);
});

// ---------- Start ----------
(async function start() {
  let d;
  try {
    d = await loadDraw();
  } catch (e) {
    $("failure-text").textContent = "Die Daten konnten nicht geladen werden: " + e.message;
    return show("failure");
  }
  if (d) return showDone(d);
  if (local?.data) return showPending();
  try { $("names").value = localStorage.getItem(DRAFT) || ""; } catch {}
  updateCount();
  show("setup");
})();
