/* Carrito y pedido por WhatsApp. El pedido NO se marca como pagado: el cliente lo confirma en WhatsApp. */
(function () {
  const { esc, money, toast } = UI;
  const K = "tft_carrito_v1";
  let cart = []; try { cart = JSON.parse(localStorage.getItem(K)) || []; } catch (e) {}
  const D = () => window.TFT_DATA || { productos: [], config: {} };
  const prod = (id) => D().productos.find(p => p.id === id);
  const total = () => cart.reduce((s, i) => s + i.precio * i.cant, 0);
  const cuenta = () => cart.reduce((s, i) => s + i.cant, 0);
  const save = () => { try { localStorage.setItem(K, JSON.stringify(cart)); } catch (e) {} barra(); };

  const barraEl = document.createElement("button"); barraEl.id = "barra-pedido"; barraEl.className = "oculto";
  document.body.appendChild(barraEl); barraEl.onclick = abrirCarrito;
  function barra() { barraEl.classList.toggle("oculto", !cuenta()); barraEl.innerHTML = "<span>Ver mi pedido (" + cuenta() + ")</span><strong>" + money(total()) + "</strong>"; const nc = document.getElementById("n-carrito"); if (nc) nc.textContent = cuenta(); }
  barra();

  function hoja(html) {
    cerrar(); const o = document.createElement("div"); o.className = "hoja"; o.id = "hoja";
    o.innerHTML = '<div class="hoja-in" role="dialog" aria-modal="true">' + html + "</div>";
    o.addEventListener("click", e => { if (e.target === o) cerrar(); }); document.body.appendChild(o); document.body.style.overflow = "hidden"; return o;
  }
  function cerrar() { const o = document.getElementById("hoja"); if (o) o.remove(); document.body.style.overflow = ""; }

  // ---- Elegir producto ----
  document.addEventListener("click", e => { const b = e.target.closest(".add"); if (!b) return;
    if (b.dataset.id.indexOf("promo_") === 0) { const x = (D().promos || []).find(y => y.id === b.dataset.id);
      if (x) { cart.push({ pid: x.id, nombre: x.nombre, cant: 1, precio: x.precio, opciones: [], comps: [], sin: [], nota: "" }); save(); toast("Agregado al pedido", "ok"); } return; }
    abrirProducto(prod(b.dataset.id)); });
  function abrirProducto(p) {
    if (!p || p.disponibilidad === "agotado") return;
    const gr = (p.variantes || []).map((g, gi) => '<fieldset><legend>' + esc(g.nombre) + (g.obligatorio ? " *" : "") + "</legend>" +
      g.opciones.map((o, oi) => '<label class="op"><input type="radio" name="g' + gi + '" value="' + oi + '"> ' + esc(o.nombre) + (g.opciones.some(x => x.extra > 0) ? " — <b>" + money(p.precio + (o.extra || 0)) + "</b>" : "") + "</label>").join("") + "</fieldset>").join("");
    const EXT = (p.complementos || []).filter(x => x.extra > 0); // solo extras con precio
    const cp = EXT.length ? "<fieldset><legend>Extras (se cobran aparte)</legend>" + EXT.map((o, oi) =>
      '<label class="op"><input type="checkbox" name="c" value="' + oi + '"> ' + esc(o.nombre) + (o.extra ? " <b>+" + money(o.extra) + "</b>" : "") + "</label>").join("") + "</fieldset>" : "";
    const ig = (p.ingredientes || []).length ? "<fieldset><legend>Ingredientes — desmarca los que NO quieres</legend>" + p.ingredientes.map((n, i) => '<label class="op"><input type="checkbox" name="ing" value="' + i + '" checked> ' + esc(n) + "</label>").join("") + "</fieldset>" : "";
    const o = hoja("<h3>" + esc(p.nombre) + "</h3>" + (p.descripcion ? '<p class="suave">' + esc(p.descripcion) + "</p>" : "") + gr + ig + cp +
      '<label for="h_nota">Indicaciones extra</label><textarea id="h_nota" maxlength="200"></textarea>' +
      '<div class="fila" style="align-items:center;margin-top:12px"><div class="cant"><button type="button" id="mn" class="btn sec chico"><span>−</span></button><b id="cn">1</b><button type="button" id="mx" class="btn sec chico"><span>+</span></button></div>' +
      '<button class="btn am" id="h_ok" style="flex:2"><span></span></button></div>');
    let cant = 1;
    const calc = () => { let u = p.precio; (p.variantes || []).forEach((g, gi) => { const r = o.querySelector('input[name="g' + gi + '"]:checked'); if (r) u += g.opciones[r.value].extra || 0; });
      o.querySelectorAll('input[name="c"]:checked').forEach(c => u += EXT[c.value].extra || 0); return u; };
    const pinta = () => { o.querySelector("#cn").textContent = cant; o.querySelector("#h_ok span").textContent = "Agregar · " + money(calc() * cant); };
    o.addEventListener("change", pinta); pinta();
    o.querySelector("#mn").onclick = () => { cant = Math.max(1, cant - 1); pinta(); };
    o.querySelector("#mx").onclick = () => { cant = Math.min(50, cant + 1); pinta(); };
    o.querySelector("#h_ok").onclick = () => {
      const ops = [];
      for (let gi = 0; gi < (p.variantes || []).length; gi++) { const g = p.variantes[gi], r = o.querySelector('input[name="g' + gi + '"]:checked');
        if (!r && g.obligatorio) return toast("Elige: " + g.nombre, "err"); if (r) ops.push(g.nombre + ": " + g.opciones[r.value].nombre); }
      const comps = [...o.querySelectorAll('input[name="c"]:checked')].map(c => EXT[c.value].nombre);
      cart.push({ pid: p.id, nombre: p.nombre, cant, precio: calc(), opciones: ops, comps, sin: [...o.querySelectorAll('input[name="ing"]:not(:checked)')].map(c => p.ingredientes[c.value]), nota: o.querySelector("#h_nota").value.trim() });
      save(); cerrar(); toast("Agregado al pedido", "ok");
    };
  }

  // ---- Carrito ----
  const hb = document.getElementById("btn-carrito"); if (hb) hb.onclick = () => cuenta() ? abrirCarrito() : toast("Tu pedido está vacío");
  const LF = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/";
  function cargarMapa(cb) {
    if (window.L) return cb();
    const c = document.createElement("link"); c.rel = "stylesheet"; c.href = LF + "leaflet.min.css"; document.head.appendChild(c);
    const s = document.createElement("script"); s.src = LF + "leaflet.min.js"; s.onload = cb;
    s.onerror = () => toast("No se pudo cargar el mapa. Llena tu dirección.", "err"); document.head.appendChild(s);
  }
  function abrirCarrito() {
    if (!cuenta()) return;
    const ent = D().config.entrega_activa !== "false" && D().config.entrega_activa !== false;
    const o = hoja("<h3>Mi pedido</h3><div id='lista'></div>" +
      '<label for="c_nom">Tu nombre</label><input id="c_nom" autocomplete="name">' +
      '<label for="c_tel">Tu celular</label><input id="c_tel" type="tel" inputmode="tel" autocomplete="tel">' +
      '<fieldset><legend>¿Cómo lo quieres?</legend><label class="op"><input type="radio" name="tipo" value="Recoger en el local" checked> Recoger en el local</label>' +
      (ent ? '<label class="op"><input type="radio" name="tipo" value="Entrega a domicilio"> Entrega a domicilio</label>' : "") + "</fieldset>" +
      '<div id="dir" class="oculto"><div class="fila"><div style="flex:3 1 200px"><label for="d_calle">Calle</label><input id="d_calle" autocomplete="address-line1"></div>' +
      '<div><label for="d_num">Número ext.</label><input id="d_num" inputmode="numeric"></div><div><label for="d_int">Núm. int. (opcional)</label><input id="d_int"></div></div>' +
      '<label for="d_col">Colonia o localidad</label><input id="d_col">' +
      '<label for="d_ref">Referencias (color de casa, entre qué calles…)</label><input id="d_ref">' +
      '<label>Marca tu casa en el mapa (toca o arrastra el pin)</label><div id="mapa"></div>' +
      '<div class="fila" style="align-items:center"><button type="button" class="btn sec chico" id="ubi" style="flex:0 0 auto"><span>' + UI.i("nav") + ' Usar mi ubicación</span></button><small id="ubi_t" class="suave"></small></div></div>' +
      '<label for="c_nota">Indicaciones generales</label><textarea id="c_nota" maxlength="300"></textarea>' +
      '<p class="suave">Total estimado. Se confirma por WhatsApp.</p><div class="fila"><button class="btn sec" id="vaciar"><span>Vaciar</span></button><button class="btn" id="enviar" style="flex:2"><span>Enviar por WhatsApp</span></button></div>');
    const pinta = () => { if (!cart.length) return cerrar();
      o.querySelector("#lista").innerHTML = cart.map((i, n) => '<div class="linea"><div><b>' + i.cant + "× " + esc(i.nombre) + "</b><br><small>" + esc(i.opciones.concat(i.comps).join(" · ")) + "</small>" +
        (i.sin && i.sin.length ? "<br><small>" + UI.i("slash") + " Sin: " + esc(i.sin.join(", ")) + "</small>" : "") +
        (i.nota ? "<br><small>" + UI.i("nota") + " " + esc(i.nota) + "</small>" : "") + '</div><div class="der"><b>' + money(i.precio * i.cant) + '</b><br><button class="btn sec chico q" data-n="' + n + '"><span>Quitar</span></button></div></div>').join("") +
        '<div class="linea tot"><b>Subtotal</b><b>' + money(total()) + "</b></div>"; };
    pinta();
    o.addEventListener("click", e => { const q = e.target.closest(".q"); if (q) { cart.splice(+q.dataset.n, 1); save(); pinta(); } });

    // ---- Mapa con pin ----
    let ubic = "", mapa = null, pin = null;
    const poner = (lat, lng, centrar) => {
      ubic = "https://maps.google.com/?q=" + lat.toFixed(6) + "," + lng.toFixed(6); const R = window.TFT_CONFIG.RESTAURANTE; let aviso = "Pin colocado";
      if (R && R.zonaKm > 0) { const rad = x => x * Math.PI / 180, a = Math.sin(rad(lat - R.lat) / 2) ** 2 + Math.cos(rad(R.lat)) * Math.cos(rad(lat)) * Math.sin(rad(lng - R.lng) / 2) ** 2;
        if (12742 * Math.asin(Math.sqrt(a)) > R.zonaKm) aviso = "Queda fuera de la zona de entrega gratis; el restaurante te confirmará."; }
      o.querySelector("#ubi_t").textContent = aviso;
      if (pin) pin.setLatLng([lat, lng]);
      else { pin = L.marker([lat, lng], { draggable: true }).addTo(mapa); pin.on("dragend", () => { const q = pin.getLatLng(); poner(q.lat, q.lng); }); }
      if (centrar) mapa.setView([lat, lng], 17);
    };
    const iniciaMapa = (cb) => cargarMapa(() => {
      if (!mapa) {
        L.Icon.Default.mergeOptions({ iconUrl: LF + "images/marker-icon.png", iconRetinaUrl: LF + "images/marker-icon-2x.png", shadowUrl: LF + "images/marker-shadow.png" });
        const R = window.TFT_CONFIG.RESTAURANTE || { lat: 18.9428, lng: -98.1561, zonaKm: 0 };
        mapa = L.map(o.querySelector("#mapa")).setView([R.lat, R.lng], R.zonaKm > 0 ? 14 : 15);
        L.marker([R.lat, R.lng], { icon: L.divIcon({ className: "pin-rest", html: "<span>Fogón de Aceite</span>", iconSize: [120, 26], iconAnchor: [60, 26] }), interactive: false }).addTo(mapa);
        if (R.zonaKm > 0) L.circle([R.lat, R.lng], { radius: R.zonaKm * 1000, color: "#e3100d", weight: 2, fillOpacity: .08 }).addTo(mapa);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(mapa);
        mapa.on("click", e => poner(e.latlng.lat, e.latlng.lng));
      }
      setTimeout(() => { mapa.invalidateSize(); if (cb) cb(); }, 120);
    });
    o.addEventListener("change", () => { const dom = o.querySelector('input[name="tipo"]:checked').value === "Entrega a domicilio";
      o.querySelector("#dir").classList.toggle("oculto", !dom); if (dom) iniciaMapa(); });
    let m0 = null; try { m0 = localStorage.getItem("tft_modo"); } catch (e) {}
    const r0 = [...o.querySelectorAll('input[name="tipo"]')].find(x => x.value === m0); if (r0) { r0.checked = true; o.dispatchEvent(new Event("change")); }
    o.querySelector("#ubi").onclick = () => { const t = o.querySelector("#ubi_t");
      if (!navigator.geolocation) return (t.textContent = "Tu navegador no permite ubicación."); t.textContent = "Buscando…";
      navigator.geolocation.getCurrentPosition(pos => iniciaMapa(() => poner(pos.coords.latitude, pos.coords.longitude, true)), () => (t.textContent = "No se pudo. Toca el mapa para poner el pin."), { enableHighAccuracy: true, timeout: 10000 }); };
    o.querySelector("#vaciar").onclick = () => { cart = []; save(); cerrar(); };

    o.querySelector("#enviar").onclick = (ev) => UI.busy(ev.currentTarget, async () => {
      const v = (id) => o.querySelector(id).value.trim();
      const nom = v("#c_nom"), tel = v("#c_tel").replace(/\D/g, "").slice(-10), tipo = o.querySelector('input[name="tipo"]:checked').value, dom = tipo === "Entrega a domicilio";
      if (!nom) return toast("Escribe tu nombre", "err");
      if (tel.length < 10) return toast("Escribe tu celular a 10 dígitos", "err");
      if (dom && (!v("#d_calle") || !v("#d_num") || !v("#d_col"))) return toast("Llena calle, número y colonia", "err");
      const agot = cart.filter(i => i.pid.indexOf("promo_") !== 0 && (!prod(i.pid) || prod(i.pid).disponibilidad === "agotado"));
      if (agot.length) return toast("Ya se agotó: " + agot.map(i => i.nombre).join(", ") + ". Quítalo del pedido.", "err");
      const wa = String(D().config.whatsapp_pedidos || "");
      const dir = dom ? v("#d_calle") + " #" + v("#d_num") + (v("#d_int") ? " Int. " + v("#d_int") : "") + ", Col. " + v("#d_col") + (v("#d_ref") ? ". Ref: " + v("#d_ref") : "") : "";
      const uid = o.dataset.uid || (o.dataset.uid = Math.random().toString(36).slice(2) + Date.now().toString(36));
      let folio = "", tot = total(), guardado = false;
      try { // 1) Se guarda en el sistema: la cocina lo ve al instante y el servidor recalcula los precios
        const r = await API.call("pedido.crear", { uid, nombre: nom, telefono: tel, tipo, direccion: dir, ubicacion: ubic, notas: v("#c_nota"),
          items: cart.map(i => ({ pid: i.pid, cant: i.cant, opciones: i.opciones, comps: i.comps, sin: i.sin || [], nota: i.nota })) }, { sinToken: true });
        folio = r.folio; tot = r.total; guardado = true;
      } catch (e) {
        if (!/Sin conexión|Acción no válida|Sesión requerida|Sesión vencida/.test(e.message)) return toast(e.message, "err"); // errores de validación: se muestran
        if (!wa) return toast("No se pudo enviar el pedido. Intenta de nuevo.", "err");
        folio = Math.random().toString(36).slice(2, 6).toUpperCase(); // respaldo: solo por WhatsApp
      }
      const txt = "*Pedido " + (D().config.nombre_negocio || "") + "* (#" + folio + ")\nCliente: " + nom + "\nCel: " + tel + "\n" + tipo + (dir ? "\nDirección: " + dir : "") + (ubic ? "\nUbicación: " + ubic : "") + "\n\n" +
        cart.map(i => i.cant + "× " + i.nombre + (i.opciones.length ? " (" + i.opciones.join(", ") + ")" : "") + (i.comps.length ? " + " + i.comps.join(", ") : "") + (i.sin && i.sin.length ? "\n   SIN: " + i.sin.join(", ") : "") + (i.nota ? "\n   Nota: " + i.nota : "") + "\n   " + i.cant + " × " + money(i.precio) + " = " + money(i.precio * i.cant)).join("\n") +
        "\n\n*Total estimado: " + money(tot) + "*" + (v("#c_nota") ? "\nIndicaciones: " + v("#c_nota") : "");
      const enlace = wa ? "https://wa.me/" + wa + "?text=" + encodeURIComponent(txt) : "";
      cart = []; save();
      const volver = '<button class="btn sec" id="volver" style="width:100%;margin-top:10px"><span>Volver al menú</span></button>';
      const bl = 'style="display:block;text-align:center;text-decoration:none;margin-top:10px"';
      if (guardado) {
        try { localStorage.setItem("tft_pedido", JSON.stringify({ folio, tel })); } catch (e) {}
        o.querySelector(".hoja-in").innerHTML = '<h3>¡Pedido recibido!</h3><p class="folio">#' + folio + "</p><p>La cocina ya lo tiene. Aquí ves en qué va, desde que lo preparan hasta que llega.</p>" +
          '<a class="btn am" href="seguimiento.html?f=' + folio + "&t=" + tel + '" ' + bl + "><span>Seguir mi pedido</span></a>" +
          (enlace ? '<a class="btn sec" href="' + enlace + '" target="_blank" rel="noopener" ' + bl + "><span>Enviar copia por WhatsApp</span></a>" : "") + volver;
      } else {
        window.open(enlace, "_blank");
        o.querySelector(".hoja-in").innerHTML = '<h3>Pedido listo para enviar</h3><p class="folio">#' + folio + "</p><p>Presiona <b>Enviar</b> en WhatsApp. Queda <b>confirmado cuando el restaurante te responda</b>; no se cobra nada antes.</p>" +
          '<a class="btn" href="' + enlace + '" target="_blank" rel="noopener" ' + bl + "><span>Abrir WhatsApp de nuevo</span></a>" + volver;
      }
      o.querySelector("#volver").onclick = cerrar;
    });
  }
})();
