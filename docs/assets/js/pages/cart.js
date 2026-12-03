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
  function barra() { barraEl.classList.toggle("oculto", !cuenta()); barraEl.innerHTML = "<span>Ver mi pedido (" + cuenta() + ")</span><strong>" + money(total()) + "</strong>"; }
  barra();

  function hoja(html) {
    cerrar(); const o = document.createElement("div"); o.className = "hoja"; o.id = "hoja";
    o.innerHTML = '<div class="hoja-in" role="dialog" aria-modal="true">' + html + "</div>";
    o.addEventListener("click", e => { if (e.target === o) cerrar(); }); document.body.appendChild(o); document.body.style.overflow = "hidden"; return o;
  }
  function cerrar() { const o = document.getElementById("hoja"); if (o) o.remove(); document.body.style.overflow = ""; }

  // ---- Elegir producto ----
  document.addEventListener("click", e => { const b = e.target.closest(".add"); if (b) abrirProducto(prod(b.dataset.id)); });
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
  function abrirCarrito() {
    if (!cuenta()) return;
    const ent = D().config.entrega_activa !== "false" && D().config.entrega_activa !== false;
    const o = hoja("<h3>Mi pedido</h3><div id='lista'></div>" +
      '<label for="c_nom">Tu nombre</label><input id="c_nom" autocomplete="name"><label for="c_tel">Tu celular</label><input id="c_tel" type="tel" inputmode="tel" autocomplete="tel">' +
      '<fieldset><legend>¿Cómo lo quieres?</legend><label class="op"><input type="radio" name="tipo" value="Recoger en el local" checked> Recoger en el local</label>' +
      (ent ? '<label class="op"><input type="radio" name="tipo" value="Entrega a domicilio"> Entrega a domicilio</label>' : "") + "</fieldset>" +
      '<div id="dir" class="oculto"><label for="c_dir">Dirección y referencias</label><textarea id="c_dir"></textarea><button type="button" class="btn sec chico" id="ubi" style="margin-top:8px"><span>📍 Usar mi ubicación</span></button> <small id="ubi_t" class="suave"></small></div>' +
      '<label for="c_nota">Indicaciones generales</label><textarea id="c_nota" maxlength="300"></textarea>' +
      '<p class="suave">Total estimado. Se confirma por WhatsApp.</p><div class="fila"><button class="btn sec" id="vaciar"><span>Vaciar</span></button><button class="btn" id="enviar" style="flex:2"><span>Enviar por WhatsApp</span></button></div>');
    const pinta = () => { if (!cart.length) return cerrar();
      o.querySelector("#lista").innerHTML = cart.map((i, n) => '<div class="linea"><div><b>' + i.cant + "× " + esc(i.nombre) + "</b><br><small>" + esc(i.opciones.concat(i.comps).join(" · ")) + "</small>" + (i.sin && i.sin.length ? "<br><small>🚫 Sin: " + esc(i.sin.join(", ")) + "</small>" : "") +
        (i.nota ? "<br><small>📝 " + esc(i.nota) + "</small>" : "") + '</div><div class="der"><b>' + money(i.precio * i.cant) + '</b><br><button class="btn sec chico q" data-n="' + n + '"><span>Quitar</span></button></div></div>').join("") +
        '<div class="linea tot"><b>Total estimado</b><b>' + money(total()) + "</b></div>"; };
    pinta();
    o.addEventListener("click", e => { const q = e.target.closest(".q"); if (q) { cart.splice(+q.dataset.n, 1); save(); pinta(); } });
    o.addEventListener("change", () => o.querySelector("#dir").classList.toggle("oculto", o.querySelector('input[name="tipo"]:checked').value !== "Entrega a domicilio"));
    o.querySelector("#vaciar").onclick = () => { cart = []; save(); cerrar(); };
    let ubic = "";
    o.querySelector("#ubi").onclick = () => { const t = o.querySelector("#ubi_t"); if (!navigator.geolocation) return (t.textContent = "Tu navegador no permite ubicación.");
      t.textContent = "Buscando…"; navigator.geolocation.getCurrentPosition(pos => { ubic = "https://maps.google.com/?q=" + pos.coords.latitude.toFixed(6) + "," + pos.coords.longitude.toFixed(6); t.textContent = "✅ Ubicación agregada"; }, () => (t.textContent = "No se pudo obtener. Escribe tu dirección."), { enableHighAccuracy: true, timeout: 10000 }); };
    o.querySelector("#enviar").onclick = () => {
      const nom = o.querySelector("#c_nom").value.trim(), tipo = o.querySelector('input[name="tipo"]:checked').value, dir = o.querySelector("#c_dir").value.trim();
      if (!nom) return toast("Escribe tu nombre", "err");
      const tel = o.querySelector("#c_tel").value.replace(/\D/g, ""); if (tel.length < 10) return toast("Escribe tu celular a 10 dígitos", "err");
      if (tipo === "Entrega a domicilio" && !dir && !ubic) return toast("Escribe tu dirección", "err");
      const agot = cart.filter(i => { const p = prod(i.pid); return !p || p.disponibilidad === "agotado"; });
      if (agot.length) return toast("Ya se agotó: " + agot.map(i => i.nombre).join(", ") + ". Quítalo del pedido.", "err");
      const wa = String(D().config.whatsapp_pedidos || ""); if (!wa) return toast("El negocio aún no tiene WhatsApp configurado.", "err");
      const folio = Math.random().toString(36).slice(2, 6).toUpperCase();
      const txt = "*Pedido " + (D().config.nombre_negocio || "") + "* (#" + folio + ")\nCliente: " + nom + "\nCel: " + tel + "\n" + tipo + (dir ? "\nDirección: " + dir : "") + (ubic ? "\nUbicación: " + ubic : "") + "\n\n" +
        cart.map(i => i.cant + "× " + i.nombre + (i.opciones.length ? " (" + i.opciones.join(", ") + ")" : "") + (i.comps.length ? " + " + i.comps.join(", ") : "") + (i.sin && i.sin.length ? "\n   SIN: " + i.sin.join(", ") : "") + (i.nota ? "\n   Nota: " + i.nota : "") + " — " + money(i.precio * i.cant)).join("\n") +
        "\n\n*Total estimado: " + money(total()) + "*" + (o.querySelector("#c_nota").value.trim() ? "\nIndicaciones: " + o.querySelector("#c_nota").value.trim() : "");
      window.open("https://wa.me/" + wa + "?text=" + encodeURIComponent(txt), "_blank");
      toast("Confirma el envío en WhatsApp", "ok");
    };
  }
})();
