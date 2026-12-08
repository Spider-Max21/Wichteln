// Zentrale Einstellungen
export const CONFIG = {
  title: "Wichteln 2026",
  event: "Preise Christmas Party",
  // GitHub-Repository, in dem die Auslosung (data.json) gespeichert wird
  owner: "Spider-Max21",
  repo: "Wichteln",
  branch: "main",
  dataFile: "data.json",
};

// Öffentliche Adresse der Teilnehmer-Seite (wird aus der aktuellen Adresse abgeleitet)
export function publicUrl() {
  const u = new URL("./", location.href);
  u.hash = "";
  u.search = "";
  return u.href;
}

export function githubNewFileUrl(content) {
  const { owner, repo, branch, dataFile } = CONFIG;
  const params = new URLSearchParams({ filename: dataFile, value: content });
  return `https://github.com/${owner}/${repo}/new/${branch}?${params}`;
}

export function githubUploadUrl() {
  const { owner, repo, branch } = CONFIG;
  return `https://github.com/${owner}/${repo}/upload/${branch}`;
}

// Lädt data.json. Gibt null zurück, wenn noch nicht ausgelost wurde.
export async function loadDraw() {
  const res = await fetch(`${CONFIG.dataFile}?t=${Date.now()}`, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Server antwortet mit ${res.status}`);
  const data = await res.json();
  if (!data || data.app !== "wichteln") throw new Error("data.json hat ein unbekanntes Format.");
  return data;
}
