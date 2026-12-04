(function () {
  const { esc, money, $ } = UI;
  const ETQ = { disponible: "Disponible", limitado: "Pocas piezas", agotado: "Agotado" };
  const COLORES = ["negro", "rojo", "negro", "amarillo"];
  const KEY = "tft_menu_v2";
  let ultimo = "", apiListo = false; const T0 = Date.now();
  const listo = () => { const c = document.getElementById("cargando"); if (c) setTimeout(() => c.classList.add("fuera"), Math.max(0, 900 - (Date.now() - T0))); };

  // Si no hay foto, se muestra el logo tenue (sin romper el diseño)
  window.TFTimg = function (img) {
    const d = document.createElement("div"); d.className = "foto vacia";
    d.innerHTML = '<img src="assets/img/logo.png" alt="">'; img.replaceWith(d);
  };
  const foto = (p) => {
    const src = p.imagen_url || "assets/img/productos/" + p.id.replace(/^prod_/, "") + ".png";
    return '<img class="foto" loading="lazy" decoding="async" src="' + esc(src) + '" alt="' + esc(p.nombre) + '" onerror="TFTimg(this)">';
  };

  function render(d) {
    const ing = window.TFT_ING || {}; d.productos.forEach(p => { if (!p.ingredientes) p.ingredientes = ing[p.id] || []; });
    const pan = d.productos.find(p => p.id === "prod_pan-dulce");
    if (pan && !d.categorias.some(k => k.id === "cat_pan")) { d.categorias.push({ id: "cat_pan", nombre: "Pan de dulce", descripcion: "", visible: true, orden: 99 }); pan.categoria_id = "cat_pan"; }
    d.categorias.forEach(k => { if (k.id === "cat_bebidas") k.nombre = "Bebidas"; });
    const firma = JSON.stringify(d); if (firma === ultimo) return; ultimo = firma;
    const c = Object.assign({}, d.config || {}, window.TFT_CONFIG.NEGOCIO || {});
    if (c.nombre_negocio) { document.title = c.nombre_negocio + " — Menú"; const w = c.nombre_negocio.split(" "); const u = w.pop(); $("#nombre").innerHTML = esc(w.join(" ")) + " <span>" + esc(u) + "</span>"; }
    $("#eslogan").textContent = c.eslogan || "";
    const w0 = c.whatsapp_pedidos ? String(c.whatsapp_pedidos) : "";
    $("#info").innerHTML = (c.horario ? '<span class="chip">🕖 ' + esc(c.horario) + (c.dias_servicio ? " · " + esc(c.dias_servicio) : "") + "</span>" : "") +
      (c.entrega ? '<span class="chip">🛵 ' + esc(c.entrega) + "</span>" : "") +
      (c.direccion ? '<a class="chip" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(c.direccion) + '">📍 ' + esc(c.direccion) + "</a>" : "") +
      (w0 ? '<a class="chip wa" href="https://wa.me/' + esc(w0) + '">💬 WhatsApp ' + esc(w0.replace(/^52/, "")) + "</a>" : "");

    $("#menu").innerHTML = d.categorias.map((k, i) => {
      const prods = d.productos.filter(p => p.categoria_id === k.id);
      if (!prods.length) return "";
      const slug = k.id.replace(/^cat_/, "");
      return '<section class="bloque ' + COLORES[i % COLORES.length] + '" id="' + esc(k.id) + '"><div class="wrap">' +
        '<header class="bloque-cab"><div><h2>' + esc(k.nombre) + "</h2>" + (k.descripcion ? "<p>" + esc(k.descripcion) + "</p>" : "") + "</div>" +
        '<img class="cat-img" src="assets/img/categorias/' + esc(slug) + '.png" alt="" onerror="this.remove()"></header>' +
        '<div class="rejilla">' + prods.map(p => {
          const desde = (p.variantes && p.variantes.length) ? "<small>desde</small>" : "";
          const chips = (p.variantes || []).slice(0, 2).map(v => { const cp = v.opciones.some(o => o.extra > 0); return v.opciones.slice(0, 5).map(o => "<span>" + esc(o.nombre) + (cp ? " " + money(p.precio + (o.extra || 0)) : "") + "</span>").join(""); }).join("");
          return '<article class="prod ' + (p.disponibilidad === "agotado" ? "agotado" : "") + '"><div class="fotow">' + foto(p) +
            '<div class="precio">' + desde + money(p.precio) + "</div>" + (p.disponibilidad === "agotado" ? "" : '<button class="add" data-id="' + esc(p.id) + '" aria-label="Agregar ' + esc(p.nombre) + '">+</button>') + "</div>" +
            '<div class="cuerpo"><h3>' + esc(p.nombre) + "</h3>" + (p.descripcion ? "<p>" + esc(p.descripcion) + "</p>" : "") +
            (chips ? '<div class="chips">' + chips + "</div>" : "") +
            '<div class="pie-card"><span class="tag ' + esc(p.disponibilidad) + '">' + (ETQ[p.disponibilidad] || "") + "</span>" +
            "</div></div></article>";
        }).join("") + "</div></div></section>";
    }).join("");

    window.TFT_DATA = { productos: d.productos, config: c };
    const wa = c.whatsapp_pedidos ? String(c.whatsapp_pedidos) : "";
    $("#pie").innerHTML = (wa ? '<p class="pedido">¡Haz tu pedido!</p><p><a href="https://wa.me/' + esc(wa) + '">' + esc(wa.replace(/^52/, "")) + "</a></p>" : "") +
      (c.horario ? "<p>Horario: " + esc(c.horario) + (c.dias_servicio ? " · " + esc(c.dias_servicio) : "") + "</p>" : "") +
      (c.direccion ? "<p>" + esc(c.direccion) + "</p>" : "");
    listo();
  }

  // 1) Pintar al instante: última versión guardada o el catálogo inicial del sitio
  const snap = fetch("assets/data/menu-inicial.json").then(r => r.json()).then(s => { window.TFT_ING = {}; s.productos.forEach(p => window.TFT_ING[p.id] = p.ingredientes || []); return s; }).catch(() => null);
  let cache = null; try { cache = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  snap.then(s => { if (cache) render(cache); else if (s && !apiListo) render(s); });
  // 2) Actualizar en segundo plano con los datos reales (precios, agotados…)
  snap.then(() => API.call("menu.publico", {}, { sinToken: true })).then(d => {
    apiListo = true; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} render(d);
  }).catch(e => { if (!ultimo) $("#menu").innerHTML = '<div class="wrap"><div class="panel">No se pudo cargar el menú. ' + esc(e.message) + "</div></div>"; listo(); });
})();
