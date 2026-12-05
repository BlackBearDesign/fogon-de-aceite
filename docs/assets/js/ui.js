window.UI = {
  $: (s, r = document) => r.querySelector(s),
  $$: (s, r = document) => Array.from(r.querySelectorAll(s)),
  money: (n) => "$" + Number(n || 0).toLocaleString("es-MX", { maximumFractionDigits: 2 }),
  esc: (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),
  toast(msg, tipo) {
    let t = document.getElementById("toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.className = tipo || ""; t.style.display = "block";
    clearTimeout(t._h); t._h = setTimeout(() => t.style.display = "none", 3500);
  },
  /** Evita doble clic: deshabilita el botón mientras corre la acción. */
  async busy(btn, fn) {
    if (btn.disabled) return;
    btn.disabled = true;
    try { return await fn(); } finally { btn.disabled = false; }
  }
};

/* Íconos vectoriales (estilo línea). Uso: UI.i("reloj") */
UI.ICONOS = {
  reloj: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  bolsa: '<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  wa: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z"/>',
  moto: '<rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
  slash: '<circle cx="12" cy="12" r="10"/><line x1="4.9" y1="4.9" x2="19.1" y2="19.1"/>',
  nota: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  nav: '<polygon points="3 11 22 2 13 21 11 13 3 11"/>'
};
UI.i = (n) => '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (UI.ICONOS[n] || "") + "</svg>";

/* Quita el fondo negro de las fotos: recorre desde los bordes y vuelve transparente solo el negro conectado al borde. */
UI.cacheFondo = new Map();
UI.quitarNegro = function (c) {
  const W = c.width, H = c.height, x = c.getContext("2d", { willReadFrequently: true }), d = x.getImageData(0, 0, W, H), p = d.data;
  if (p[3] < 250 || p[(W - 1) * 4 + 3] < 250) return false; // ya trae transparencia real
  const lum = (i) => (p[i] * 299 + p[i + 1] * 587 + p[i + 2] * 114) / 1000, T = 40, vis = new Uint8Array(W * H), pila = [];
  const push = (n) => { if (!vis[n] && lum(n * 4) < T) { vis[n] = 1; pila.push(n); } };
  for (let i = 0; i < W; i++) { push(i); push((H - 1) * W + i); } for (let j = 0; j < H; j++) { push(j * W); push(j * W + W - 1); }
  while (pila.length) { const q = pila.pop(), a = q % W, b = (q / W) | 0; if (a > 0) push(q - 1); if (a < W - 1) push(q + 1); if (b > 0) push(q - W); if (b < H - 1) push(q + W); }
  for (let k = 0; k < W * H; k++) if (vis[k]) { const l = lum(k * 4); p[k * 4 + 3] = l < 16 ? 0 : Math.round((l - 16) / (T - 16) * 255); }
  x.putImageData(d, 0, 0); return true;
};
UI.limpiarFondo = function (img) {
  if (img.dataset.ok) return; img.dataset.ok = "1";
  const listo = () => { img.dataset.listo = "1"; };
  try {
    if (!img.naturalWidth) return listo();
    const orig = img.getAttribute("src"), W = Math.min(img.naturalWidth, 720), H = Math.round(img.naturalHeight * W / img.naturalWidth);
    const c = document.createElement("canvas"); c.width = W; c.height = H; c.getContext("2d", { willReadFrequently: true }).drawImage(img, 0, 0, W, H);
    if (!UI.quitarNegro(c)) return listo();
    c.toBlob(b => { if (!b) return listo(); const u = URL.createObjectURL(b); UI.cacheFondo.set(orig, u); img.onload = listo; img.src = u; }, "image/png");
  } catch (e) { listo(); } // foto de otro dominio: se muestra tal cual
};
document.addEventListener("load", (e) => { const t = e.target; if (t && t.tagName === "IMG" && t.classList.contains("limpia")) UI.limpiarFondo(t); }, true);
