// Weihnachtliche Kulisse: Sternenhimmel, Lichterkette, Schnee, Hügel und Wichtel.
const NS = "http://www.w3.org/2000/svg";
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const WICHTEL_SVG = `
<svg viewBox="0 0 220 270" xmlns="${NS}" aria-hidden="true">
  <ellipse cx="112" cy="258" rx="92" ry="10" fill="#0b1a33" opacity=".35"/>
  <!-- Geschenk -->
  <g transform="translate(8 196)">
    <rect x="0" y="12" width="62" height="50" rx="5" fill="#d9a441"/>
    <rect x="-3" y="4" width="68" height="14" rx="4" fill="#e8b956"/>
    <rect x="26" y="4" width="10" height="58" fill="#b3262f"/>
    <path d="M31 4 C 16 -12, 2 0, 20 6 Z M31 4 C 46 -12, 60 0, 42 6 Z" fill="#c8323c"/>
  </g>
  <!-- Stiefel -->
  <ellipse cx="96" cy="250" rx="18" ry="9" fill="#3b2418"/>
  <ellipse cx="134" cy="250" rx="18" ry="9" fill="#3b2418"/>
  <!-- Mantel -->
  <path d="M78 150 Q 70 200 66 246 L 164 246 Q 160 200 152 150 Z" fill="#2f6b46"/>
  <path d="M66 246 L 164 246 L 164 238 L 66 238 Z" fill="#f4f1ea"/>
  <!-- Arme -->
  <ellipse cx="72" cy="196" rx="12" ry="22" fill="#2a5f3e" transform="rotate(20 72 196)"/>
  <ellipse cx="158" cy="196" rx="12" ry="22" fill="#2a5f3e" transform="rotate(-20 158 196)"/>
  <circle cx="66" cy="214" r="8" fill="#f2c7a5"/>
  <circle cx="164" cy="214" r="8" fill="#f2c7a5"/>
  <!-- Bart -->
  <path d="M70 140 C 64 175, 82 214, 115 232 C 148 214, 166 175, 160 140 Z" fill="#f7f5f0"/>
  <path d="M86 168 C 96 190, 108 204, 115 222 M144 168 C 134 190, 122 204, 115 222 M115 176 L 115 220"
        stroke="#e2ddd2" stroke-width="3" fill="none" stroke-linecap="round"/>
  <!-- Mütze -->
  <path d="M60 144 C 62 96, 92 46, 150 22 C 166 16, 180 26, 172 38 C 150 56, 160 100, 170 144 Z" fill="#c8323c"/>
  <path d="M104 64 C 118 50, 138 38, 156 30" stroke="#a8242e" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6"/>
  <rect x="54" y="132" width="122" height="20" rx="10" fill="#f4f1ea"/>
  <circle cx="176" cy="34" r="12" fill="#f4f1ea"/>
  <!-- Nase -->
  <ellipse cx="115" cy="158" rx="15" ry="13" fill="#eaa38c"/>
  <ellipse cx="110" cy="153" rx="5" ry="3.5" fill="#f6c9b8"/>
</svg>`;

const TREE_SVG = (h) => `
<svg viewBox="0 0 100 160" height="${h}" xmlns="${NS}" aria-hidden="true">
  <rect x="44" y="132" width="12" height="22" fill="#3b2418"/>
  <path d="M50 6 L 86 70 L 66 70 L 94 112 L 70 112 L 98 140 L 2 140 L 30 112 L 6 112 L 34 70 L 14 70 Z" fill="#1d4a33"/>
  <path d="M50 6 L 64 32 L 50 28 L 38 32 Z M14 70 L 34 70 L 30 76 Z M6 112 L 30 112 L 26 118 Z M2 140 L 98 140 L 92 136 L 8 136 Z" fill="#eef4f7" opacity=".9"/>
</svg>`;


const CAT_SVG = `
<svg viewBox="0 0 100 124" xmlns="${NS}" aria-hidden="true">
  <ellipse cx="52" cy="119" rx="36" ry="5" fill="#0b1a33" opacity=".3"/>
  <path class="tail" d="M70 108 C 96 108, 100 80, 84 70" stroke="#d98234" stroke-width="9" fill="none" stroke-linecap="round"/>
  <ellipse cx="50" cy="90" rx="27" ry="29" fill="#e8913f"/>
  <ellipse cx="50" cy="97" rx="14" ry="18" fill="#f6d9b4"/>
  <ellipse cx="38" cy="116" rx="9" ry="5" fill="#f6d9b4"/>
  <ellipse cx="62" cy="116" rx="9" ry="5" fill="#f6d9b4"/>
  <path d="M31 40 L 27 14 L 47 31 Z M69 40 L 73 14 L 53 31 Z" fill="#e8913f"/>
  <path d="M33 34 L 31 20 L 42 30 Z M67 34 L 69 20 L 58 30 Z" fill="#f3a6a0"/>
  <circle cx="50" cy="50" r="23" fill="#e8913f"/>
  <path d="M44 30 L 46 38 M50 28 L 50 37 M56 30 L 54 38" stroke="#c46f25" stroke-width="3" stroke-linecap="round"/>
  <path d="M39 50 q 4 -4.5 8 0 M53 50 q 4 -4.5 8 0" stroke="#3a2416" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <circle cx="38" cy="58" r="4" fill="#f3a6a0" opacity=".7"/><circle cx="62" cy="58" r="4" fill="#f3a6a0" opacity=".7"/>
  <path d="M47 56 L 53 56 L 50 59.5 Z" fill="#d4646a"/>
  <path d="M50 60 q -3 4 -6 2 M50 60 q 3 4 6 2" stroke="#3a2416" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <path d="M30 57 L 18 55 M30 61 L 19 63 M70 57 L 82 55 M70 61 L 81 63" stroke="#fff6e6" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>
  <path d="M28 68 Q 50 78 72 68 L 72 76 Q 50 86 28 76 Z" fill="#c8323c"/>
  <path d="M60 76 L 66 98 L 57 98 L 54 78 Z" fill="#b3262f"/>
  <path d="M58 95 L 66 95 M58 91 L 65 91" stroke="#f4f1ea" stroke-width="2"/>
</svg>`;

const BUNNY_SVG = `
<svg viewBox="0 0 100 134" xmlns="${NS}" aria-hidden="true">
  <ellipse cx="50" cy="129" rx="34" ry="5" fill="#0b1a33" opacity=".3"/>
  <g class="ears">
    <ellipse cx="38" cy="32" rx="9" ry="27" fill="#f3f0ea" transform="rotate(-12 38 32)"/>
    <ellipse cx="38" cy="34" rx="4.5" ry="19" fill="#f2b8be" transform="rotate(-12 38 34)"/>
    <ellipse cx="63" cy="30" rx="9" ry="27" fill="#f3f0ea" transform="rotate(14 63 30)"/>
    <ellipse cx="63" cy="32" rx="4.5" ry="19" fill="#f2b8be" transform="rotate(14 63 32)"/>
  </g>
  <circle cx="78" cy="112" r="8" fill="#ffffff"/>
  <ellipse cx="50" cy="104" rx="27" ry="25" fill="#e9e5dd"/>
  <ellipse cx="50" cy="108" rx="15" ry="17" fill="#f7f5f0"/>
  <ellipse cx="38" cy="126" rx="10" ry="5" fill="#f7f5f0"/>
  <ellipse cx="62" cy="126" rx="10" ry="5" fill="#f7f5f0"/>
  <circle cx="50" cy="66" r="22" fill="#f3f0ea"/>
  <circle cx="42" cy="63" r="3" fill="#2a2230"/><circle cx="58" cy="63" r="3" fill="#2a2230"/>
  <circle cx="43" cy="62" r="1" fill="#fff"/><circle cx="59" cy="62" r="1" fill="#fff"/>
  <circle cx="36" cy="71" r="4.5" fill="#f2b8be" opacity=".75"/><circle cx="64" cy="71" r="4.5" fill="#f2b8be" opacity=".75"/>
  <ellipse cx="50" cy="70" rx="3.2" ry="2.4" fill="#e58a94"/>
  <path d="M50 72 L 50 75 M50 75 q -3 3 -5 1 M50 75 q 3 3 5 1" stroke="#7a5a60" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  <path d="M30 84 Q 50 93 70 84 L 70 91 Q 50 100 30 91 Z" fill="#2f8a55"/>
  <path d="M36 90 L 32 108 L 40 108 L 43 92 Z" fill="#256f44"/>
  <circle cx="50" cy="89" r="3.2" fill="#f3c76a"/>
</svg>`;

function buildLights(container) {
  const w = window.innerWidth;
  const h = 96;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svg.setAttribute("width", w);
  svg.setAttribute("height", h);
  svg.setAttribute("aria-hidden", "true");

  const swags = Math.max(2, Math.round(w / 260));
  const seg = w / swags;
  const sag = 34;
  let d = `M -10 10`;
  for (let i = 0; i < swags; i++) {
    const x0 = i * seg;
    d += ` Q ${x0 + seg / 2} ${10 + sag * 2} ${x0 + seg} 10`;
  }
  const wire = document.createElementNS(NS, "path");
  wire.setAttribute("d", d);
  wire.setAttribute("class", "wire");
  svg.appendChild(wire);

  const colors = ["#ff4d5e", "#ffd25e", "#4fe08a", "#5ec8ff", "#fff1c9", "#ff8a3d"];
  const per = Math.max(4, Math.round(seg / 46));
  let k = 0;
  for (let i = 0; i < swags; i++) {
    for (let j = 1; j < per; j++) {
      const t = j / per;
      const x = i * seg + t * seg;
      // Punkt auf der quadratischen Bézierkurve (y)
      const y = (1 - t) * (1 - t) * 10 + 2 * (1 - t) * t * (10 + sag * 2) + t * t * 10;
      const g = document.createElementNS(NS, "g");
      g.setAttribute("class", "bulb");
      g.style.setProperty("--c", colors[k % colors.length]);
      g.style.animationDelay = `${(Math.random() * 3).toFixed(2)}s`;
      g.style.animationDuration = `${(2.2 + Math.random() * 2).toFixed(2)}s`;
      g.innerHTML = `
        <rect x="${x - 3}" y="${y - 1}" width="6" height="6" rx="1.5" fill="#2b3446"/>
        <circle cx="${x}" cy="${y + 13}" r="13" class="glow"/>
        <ellipse cx="${x}" cy="${y + 12}" rx="5.2" ry="8" class="glass"/>`;
      svg.appendChild(g);
      k++;
    }
  }
  container.replaceChildren(svg);
}

function buildStars(container) {
  const n = Math.round((window.innerWidth * window.innerHeight) / 9000);
  const frag = document.createDocumentFragment();
  for (let i = 0; i < n; i++) {
    const s = document.createElement("span");
    s.className = "star";
    s.style.left = `${Math.random() * 100}%`;
    s.style.top = `${Math.random() * 65}%`;
    s.style.opacity = (0.25 + Math.random() * 0.6).toFixed(2);
    s.style.animationDelay = `${(Math.random() * 5).toFixed(2)}s`;
    frag.appendChild(s);
  }
  container.replaceChildren(frag);
}

function startSnow(canvas) {
  const ctx = canvas.getContext("2d");
  let flakes = [];
  let w, h, dpr;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(160, (w * h) / 6500));
    flakes = Array.from({ length: count }, () => newFlake(true));
  }
  function newFlake(anywhere) {
    const r = 0.8 + Math.random() * 2.6;
    return {
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -5,
      r,
      vy: 0.25 + r * 0.22,
      phase: Math.random() * Math.PI * 2,
      sway: 0.3 + Math.random() * 0.7,
      a: 0.45 + Math.random() * 0.5,
    };
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      ctx.beginPath();
      ctx.fillStyle = `rgba(255,255,255,${f.a})`;
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function step() {
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.phase += 0.012;
      f.y += f.vy;
      f.x += Math.sin(f.phase) * f.sway * 0.5;
      if (f.y > h + 5) flakes[i] = newFlake(false);
      if (f.x > w + 5) f.x = -5;
      if (f.x < -5) f.x = w + 5;
    }
    draw();
    requestAnimationFrame(step);
  }
  resize();
  window.addEventListener("resize", resize);
  if (reduceMotion) draw();
  else requestAnimationFrame(step);
}

export function initScene() {
  const scene = document.createElement("div");
  scene.className = "scene";
  scene.setAttribute("aria-hidden", "true");
  scene.innerHTML = `
    <div class="stars"></div>
    <div class="moon"></div>
    <div class="hills">
      <svg viewBox="0 0 400 120" preserveAspectRatio="none" xmlns="${NS}">
        <path d="M0 70 C 70 40, 140 50, 210 66 C 280 82, 340 44, 400 56 L 400 120 L 0 120 Z" fill="#c9d8e8"/>
        <path d="M0 92 C 90 70, 170 88, 250 84 C 320 80, 360 70, 400 78 L 400 120 L 0 120 Z" fill="#eef4fa"/>
      </svg>
    </div>
    <div class="trees">${TREE_SVG(110)}${TREE_SVG(76)}</div>
    <div class="cat">${CAT_SVG}</div>
    <div class="bunny">${BUNNY_SVG}</div>
    <div class="wichtel">${WICHTEL_SVG}</div>
    <canvas class="snow"></canvas>`;
  document.body.prepend(scene);

  const lights = document.createElement("div");
  lights.className = "lights";
  lights.setAttribute("aria-hidden", "true");
  document.body.prepend(lights);

  buildStars(scene.querySelector(".stars"));
  buildLights(lights);
  startSnow(scene.querySelector(".snow"));

  let t;
  let lastW = window.innerWidth;
  window.addEventListener("resize", () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (window.innerWidth === lastW) return; // mobile Adressleiste ignorieren
      lastW = window.innerWidth;
      buildLights(lights);
      buildStars(scene.querySelector(".stars"));
    }, 200);
  });
}
