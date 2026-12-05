(function () {
  const { esc, money, $ } = UI;
  const ETQ = { disponible: "Disponible", limitado: "Pocas piezas", agotado: "Agotado" };
  const COLORES = ["negro"];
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
    return '<img class="foto limpia" loading="lazy" decoding="async" src="' + esc(src) + '" alt="' + esc(p.nombre) + '" onerror="TFTimg(this)">';
  };

  function tiles(d) {
    $("#tiles").innerHTML = d.categorias.map(k => {
      const ps = d.productos.filter(p => p.categoria_id === k.id); if (!ps.length || k.id === "cat_pan") return "";
      const f = ps[0], src = f.imagen_url || "assets/img/productos/" + f.id.replace(/^prod_/, "") + ".png";
      return '<a class="tile" href="#' + esc(k.id) + '"><div class="tile-img"><img class="limpia" loading="lazy" src="' + esc(src) + '" alt="" onerror="this.src=\'assets/img/logo.png\';this.className=\'logo\'"></div><b>' + esc(k.nombre) + "</b><small>" + ps.length + (ps.length === 1 ? " artículo" : " artículos") + "</small></a>";
    }).join("");
  }
  let slideTimer, slideI = 0;
  function carrusel() {
    const S = window.TFT_CONFIG.SLIDES || [], el = $("#carrusel"); if (!S.length || el.dataset.ok) return; el.dataset.ok = 1;
    S.forEach(s => (s.imgs || []).forEach(k => { const im = new Image(); delete im.dataset.ok; delete im.dataset.listo; im.src = UI.cacheFondo.get(k.img) || k.img; }));
    el.innerHTML = '<div class="slides">' + S.map(s => '<div class="slide"><div class="slide-txt"><h2>' + esc(s.titulo) + "</h2><p>" + esc(s.sub || "") + "</p>" +
      (s.cat ? '<a class="btn" href="#' + esc(s.cat) + '"><span>Ver en el menú</span></a>' : "") + '</div><img class="slide-img limpia" alt=""></div>').join("") +
      '</div><div class="puntos">' + S.map((_, i) => '<button aria-label="Diapositiva ' + (i + 1) + '"></button>').join("") + "</div>";
    const slides = [...el.querySelectorAll(".slide")], dots = [...el.querySelectorAll(".puntos button")];
    const poner = (i) => { // cada vez que vuelve a salir esta diapositiva muestra OTRA foto con OTRO color de fondo
      const s = S[i], sl = slides[i], im = sl.querySelector(".slide-img"), L = s.imgs || []; if (!L.length) return;
      s.n = s.n || 0; let intentos = 0;
      const siguiente = () => { const k = L[s.n++ % L.length]; sl.style.setProperty("--c", k.color || "#0d3b66"); im.classList.remove("ent"); void im.offsetWidth; im.style.visibility = "visible"; im.src = k.img; im.classList.add("ent"); };
      im.onerror = () => { if (++intentos < L.length) siguiente(); else im.style.visibility = "hidden"; };
      siguiente();
    };
    const ir = (n) => { slideI = (n + S.length) % S.length; slides.forEach((x, i) => x.classList.toggle("on", i === slideI)); dots.forEach((x, i) => x.classList.toggle("on", i === slideI)); poner(slideI); };
    const play = () => { clearInterval(slideTimer); slideTimer = setInterval(() => ir(slideI + 1), 5500); };
    el.querySelector(".puntos").onclick = e => { const b = e.target.closest("button"); if (b) { ir(dots.indexOf(b)); play(); } };
    el.onmouseenter = () => clearInterval(slideTimer); el.onmouseleave = play; ir(0); play();
  }
  const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("ver"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -30px 0px" }) : null;
  function reveal() { document.querySelectorAll(".prod").forEach(p => { p.classList.add("rev"); if (io) io.observe(p); else p.classList.add("ver"); }); }
  const marca = () => { let m = null; try { m = localStorage.getItem("tft_modo"); } catch (e) {} document.querySelectorAll(".seg").forEach(x => x.classList.toggle("on", x.dataset.m === m)); };
  document.querySelectorAll(".seg").forEach(b => b.onclick = () => { try { localStorage.setItem("tft_modo", b.dataset.m); } catch (e) {} marca(); });
  marca();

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
    $("#info").innerHTML = (c.horario ? '<span class="chip">' + UI.i("reloj") + ' ' + esc(c.horario) + (c.dias_servicio ? " · " + esc(c.dias_servicio) : "") + "</span>" : "") +
      (c.entrega ? '<span class="chip">' + UI.i("moto") + ' ' + esc(c.entrega) + "</span>" : "") +
      (c.direccion ? '<a class="chip" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(c.direccion) + '">' + UI.i("pin") + ' ' + esc(c.direccion) + "</a>" : "") +
      (w0 ? '<a class="chip wa" href="https://wa.me/' + esc(w0) + '">' + UI.i("wa") + ' WhatsApp ' + esc(w0.replace(/^52/, "")) + "</a>" : "");

    const pro = d.promociones || [];
    const promoHtml = pro.length ? '<section class="bloque negro" id="promos" data-t="Promociones"><div class="wrap"><header class="bloque-cab"><div><h2>Promociones</h2><p>Combos y paquetes por tiempo limitado.</p></div></header><div class="rejilla">' +
      pro.map(x => '<article class="prod"><div class="fotow">' + (x.imagen_url ? '<img class="foto limpia" loading="lazy" src="' + esc(x.imagen_url) + '" alt="' + esc(x.nombre) + '" onerror="TFTimg(this)">' : '<div class="foto vacia"><img src="assets/img/logo.png" alt=""></div>') +
        '<div class="precio">' + money(x.precio) + '</div><button class="add" data-id="' + esc(x.id) + '" aria-label="Agregar ' + esc(x.nombre) + '">+</button></div><div class="cuerpo"><h3>' + esc(x.nombre) + "</h3>" +
        (x.descripcion ? "<p>" + esc(x.descripcion) + "</p>" : "") + '<div class="chips">' + x.items.map(i => "<span>" + i.cant + "× " + esc(i.nombre) + "</span>").join("") + "</div></div></article>").join("") + "</div></div></section>" : "";
    $("#menu").innerHTML = promoHtml + d.categorias.map((k, i) => {
      const prods = d.productos.filter(p => p.categoria_id === k.id);
      if (!prods.length) return "";
      const slug = k.id.replace(/^cat_/, "");
      return '<section class="bloque ' + COLORES[i % COLORES.length] + '" id="' + esc(k.id) + '" data-t="' + esc(k.nombre) + '"><div class="wrap">' +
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

    window.TFT_DATA = { productos: d.productos, config: c, promos: d.promociones || [] };
    const wa = c.whatsapp_pedidos ? String(c.whatsapp_pedidos) : "";
    $("#pie").innerHTML = (wa ? '<p class="pedido">¡Haz tu pedido!</p><p><a href="https://wa.me/' + esc(wa) + '">' + esc(wa.replace(/^52/, "")) + "</a></p>" : "") +
      (c.horario ? "<p>Horario: " + esc(c.horario) + (c.dias_servicio ? " · " + esc(c.dias_servicio) : "") + "</p>" : "") +
      (c.direccion ? "<p>" + esc(c.direccion) + "</p>" : "");
    tiles(d); carrusel(); reveal();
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
