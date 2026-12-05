(async function () {
  const ses = API.requireRole(["admin", "empleado"]); if (!ses) return;
  const { $, $$, esc, money, toast } = UI;
  $("#quien").textContent = ses.usuario.nombre; $("#salir").onclick = () => API.logout();
  if (ses.usuario.rol === "admin") $("#irAdmin").classList.remove("oculto");
  const ETQ = { disponible: "Disponible", limitado: "Pocas piezas", agotado: "Faltante" };
  let cats = [], prods = [], promos = [], venta = [], metodo = "efectivo", recibido = "", verificado = false, uid = nuevo();
  function nuevo() { return Math.random().toString(36).slice(2) + Date.now().toString(36); }
  try { [cats, prods, promos] = await Promise.all([API.call("categorias.listar"), API.call("productos.listar"), API.call("promos.vigentes").catch(() => [])]); }
  catch (e) { $("#vista").innerHTML = '<div class="panel">' + esc(e.message) + "</div>"; return; }
  prods = prods.filter(p => p.visible);
  const src = (p) => p.imagen_url || "../assets/img/productos/" + p.id.replace(/^prod_/, "") + ".png";
  const total = () => venta.reduce((s, l) => s + l.precio * l.cant, 0);

  // ---------- VENTA ----------
  function vVenta() {
    $("#vista").innerHTML = '<div class="pos"><section><div class="panel"><div class="fila"><input id="buscar" placeholder="Buscar producto…"><select id="fcat"><option value="">Todo</option>' +
      (promos.length ? '<option value="__promos">Promociones</option>' : "") + cats.map(c => '<option value="' + esc(c.id) + '">' + esc(c.nombre) + "</option>").join("") +
      '</select></div></div><div id="grid" class="pos-grid"></div></section><aside class="ticket"><h3>Venta actual</h3><div id="lineas"></div><div class="linea tot"><b>Total</b><b id="tot">$0</b></div>' +
      '<div class="modo-btns" id="metodos"><button class="seg" data-m="efectivo">Efectivo</button><button class="seg" data-m="transferencia">Transferencia</button><button class="seg" data-m="otro">Otro</button></div>' +
      '<div id="pago"></div><button class="btn" id="cobrar" style="width:100%;margin-top:12px;min-height:56px;font-size:1.2rem"><span>Cobrar</span></button><button class="btn sec chico" id="limpiar" style="margin-top:8px"><span>Vaciar venta</span></button></aside></div>';
    const grid = () => { const q = $("#buscar").value.toLowerCase(), fc = $("#fcat").value;
      const tarj = (id, n, precio, im, falt) => '<button class="pcard' + (falt ? " falt" : "") + '" data-id="' + esc(id) + '">' + (im ? '<img class="limpia" src="' + esc(im) + '" alt="" onerror="this.style.visibility=\'hidden\'">' : '<div class="ph">%</div>') + "<b>" + esc(n) + "</b><span>" + money(precio) + (falt ? " · Faltante" : "") + "</span></button>";
      const ps = (fc === "__promos") ? "" : prods.filter(p => (!fc || p.categoria_id === fc) && p.nombre.toLowerCase().includes(q)).map(p => tarj(p.id, p.nombre, p.precio, src(p), p.disponibilidad === "agotado")).join("");
      const pm = (!fc || fc === "__promos") ? promos.filter(x => x.nombre.toLowerCase().includes(q)).map(x => tarj(x.id, x.nombre, x.precio, x.imagen_url, false)).join("") : "";
      $("#grid").innerHTML = pm + ps; };
    grid(); $("#buscar").oninput = grid; $("#fcat").onchange = grid;
    $("#grid").onclick = (e) => { const b = e.target.closest(".pcard"); if (!b || b.classList.contains("falt")) return; const id = b.dataset.id;
      const x = promos.find(y => y.id === id); if (x) return agrega({ pid: x.id, nombre: x.nombre, cant: 1, precio: x.precio, opciones: [], comps: [], sin: [], nota: "" });
      const p = prods.find(y => y.id === id); if ((p.variantes || []).length || (p.ingredientes || []).length) opciones(p); else agrega({ pid: p.id, nombre: p.nombre, cant: 1, precio: p.precio, opciones: [], comps: [], sin: [], nota: "" }); };
    $("#metodos").onclick = (e) => { const b = e.target.closest("button"); if (b) { metodo = b.dataset.m; pinta(); } };
    $("#limpiar").onclick = () => { venta = []; recibido = ""; verificado = false; pinta(); };
    $("#cobrar").onclick = (ev) => UI.busy(ev.currentTarget, cobrar);
    pinta();
  }
  function agrega(l) { const k = JSON.stringify([l.pid, l.opciones, l.sin, l.nota]), ex = venta.find(x => JSON.stringify([x.pid, x.opciones, x.sin, x.nota]) === k); if (ex) ex.cant++; else venta.push(l); pinta(); }
  function pinta() {
    $("#lineas").innerHTML = venta.length ? venta.map((l, i) => '<div class="linea"><div><b>' + esc(l.nombre) + "</b><br><small>" + esc(l.opciones.join(" · ")) + (l.sin.length ? " · SIN " + esc(l.sin.join(", ")) : "") + (l.nota ? " · " + esc(l.nota) : "") +
      '</small></div><div class="der"><div class="cant"><button class="btn sec chico m" data-i="' + i + '"><span>−</span></button><b>' + l.cant + '</b><button class="btn sec chico mas" data-i="' + i + '"><span>+</span></button></div><b>' + money(l.precio * l.cant) + "</b></div></div>").join("") : '<p class="suave">Toca un producto para agregarlo.</p>';
    $("#lineas").onclick = (e) => { const m = e.target.closest(".m"), s = e.target.closest(".mas"); if (m) { const l = venta[+m.dataset.i]; if (--l.cant < 1) venta.splice(+m.dataset.i, 1); pinta(); } if (s) { venta[+s.dataset.i].cant++; pinta(); } };
    const t = total(); $("#tot").textContent = money(t);
    $$("#metodos .seg").forEach(b => b.classList.toggle("on", b.dataset.m === metodo));
    if (metodo === "efectivo") { const cambio = recibido === "" ? 0 : Number(recibido) - t;
      $("#pago").innerHTML = '<label for="rec">Efectivo recibido</label><input id="rec" type="number" inputmode="decimal" min="0" value="' + esc(recibido) + '"><div class="modo-btns" style="margin-top:8px"><button class="seg ex">Exacto</button>' + [50, 100, 200, 500].map(n => '<button class="seg bi" data-n="' + n + '">$' + n + "</button>").join("") +
        '</div><div class="linea tot"><b>Cambio</b><b>' + (recibido !== "" && cambio >= 0 ? money(cambio) : "—") + "</b></div>";
      $("#rec").oninput = (e) => { recibido = e.target.value; const c = Number(recibido) - total(); $("#pago .tot b:last-child").textContent = recibido !== "" && c >= 0 ? money(c) : "—"; };
      $("#pago").onclick = (e) => { if (e.target.closest(".ex")) { recibido = String(total()); pinta(); } const b = e.target.closest(".bi"); if (b) { recibido = b.dataset.n; pinta(); } };
    } else if (metodo === "transferencia") { $("#pago").innerHTML = '<label class="op"><input type="checkbox" id="ver"' + (verificado ? " checked" : "") + '> Verifiqué que el pago ya llegó</label>'; $("#pago").onclick = null; $("#ver").onchange = (e) => verificado = e.target.checked; }
    else { $("#pago").innerHTML = '<p class="suave">Registra el pago con otro método.</p>'; $("#pago").onclick = null; }
  }
  async function cobrar() {
    if (!venta.length) return toast("Agrega productos primero", "err");
    try {
      const r = await API.call("ventas.crear", { uid, metodo, recibido, verificado, items: venta.map(l => ({ pid: l.pid, cant: l.cant, opciones: l.opciones, comps: l.comps, sin: l.sin, nota: l.nota })) });
      const o = document.createElement("div"); o.className = "hoja"; o.innerHTML = '<div class="hoja-in" style="text-align:center"><h3>Venta registrada</h3><p class="folio">' + money(r.total) + "</p>" + (metodo === "efectivo" ? '<p style="font-size:1.4rem">Cambio: <b>' + money(r.cambio) + "</b></p>" : "") + '<button class="btn" id="nv" style="width:100%"><span>Nueva venta</span></button></div>';
      document.body.appendChild(o); o.querySelector("#nv").onclick = () => o.remove();
      venta = []; recibido = ""; verificado = false; uid = nuevo(); pinta();
    } catch (e) { toast(e.message, "err"); } // si falló la conexión, se puede reintentar: el mismo identificador evita duplicar
  }
  function opciones(p) {
    const o = document.createElement("div"); o.className = "hoja";
    o.innerHTML = '<div class="hoja-in"><h3>' + esc(p.nombre) + "</h3>" + (p.variantes || []).map((g, gi) => "<fieldset><legend>" + esc(g.nombre) + (g.obligatorio ? " *" : "") + "</legend>" +
      g.opciones.map((x, oi) => '<label class="op"><input type="radio" name="g' + gi + '" value="' + oi + '"> ' + esc(x.nombre) + (g.opciones.some(z => z.extra > 0) ? " — <b>" + money(p.precio + (x.extra || 0)) + "</b>" : "") + "</label>").join("") + "</fieldset>").join("") +
      ((p.ingredientes || []).length ? "<fieldset><legend>Ingredientes (desmarca los que NO lleva)</legend>" + p.ingredientes.map((n, i) => '<label class="op"><input type="checkbox" name="ing" value="' + i + '" checked> ' + esc(n) + "</label>").join("") + "</fieldset>" : "") +
      '<label for="pn">Nota</label><input id="pn" maxlength="120"><div class="fila" style="margin-top:12px"><button class="btn sec" id="no"><span>Cancelar</span></button><button class="btn am" id="ok" style="flex:2"><span>Agregar</span></button></div></div>';
    document.body.appendChild(o); o.querySelector("#no").onclick = () => o.remove();
    o.querySelector("#ok").onclick = () => { let u = p.precio; const ops = [];
      for (let gi = 0; gi < (p.variantes || []).length; gi++) { const g = p.variantes[gi], r = o.querySelector('input[name="g' + gi + '"]:checked'); if (!r && g.obligatorio) return toast("Elige: " + g.nombre, "err"); if (r) { u += g.opciones[r.value].extra || 0; ops.push(g.nombre + ": " + g.opciones[r.value].nombre); } }
      const sin = [...o.querySelectorAll('input[name="ing"]:not(:checked)')].map(c => p.ingredientes[c.value]);
      o.remove(); agrega({ pid: p.id, nombre: p.nombre, cant: 1, precio: u, opciones: ops, comps: [], sin, nota: o.querySelector("#pn").value.trim() }); };
  }

  // ---------- DISPONIBILIDAD ----------
  function vDisp() {
    $("#vista").innerHTML = '<div class="wrap"><div class="panel"><div class="fila"><input id="buscar" placeholder="Buscar producto…"><select id="fcat"><option value="">Todas las categorías</option>' + cats.map(c => '<option value="' + esc(c.id) + '">' + esc(c.nombre) + "</option>").join("") + '</select></div></div><div class="rejilla" id="lista"></div></div>';
    const pintar = () => { const q = $("#buscar").value.toLowerCase(), fc = $("#fcat").value;
      $("#lista").innerHTML = prods.filter(p => (!fc || p.categoria_id === fc) && p.nombre.toLowerCase().includes(q)).map(p => '<article class="prod ' + (p.disponibilidad === "agotado" ? "agotado" : "") + '" data-id="' + esc(p.id) + '"><div class="cuerpo"><h3>' + esc(p.nombre) + '</h3><div class="fila" style="gap:6px">' +
        Object.keys(ETQ).map(k => '<button class="btn chico ' + (p.disponibilidad === k ? "am" : "sec") + '" data-e="' + k + '"><span>' + ETQ[k] + "</span></button>").join("") + "</div></div></article>").join(""); };
    pintar(); $("#buscar").oninput = pintar; $("#fcat").onchange = pintar;
    $("#lista").onclick = async (e) => { const b = e.target.closest("button[data-e]"); if (!b || b.disabled) return; const id = b.closest("article").dataset.id; b.disabled = true;
      try { await API.call("disponibilidad.set", { producto_id: id, estado: b.dataset.e }); prods.find(p => p.id === id).disponibilidad = b.dataset.e; toast("Actualizado", "ok"); pintar(); } catch (er) { toast(er.message, "err"); b.disabled = false; } };
  }
  const V = { venta: vVenta, disp: vDisp };
  const ir = (v) => { $$("#tabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.v === v)); V[v](); };
  $("#tabs").onclick = (e) => { const b = e.target.closest("button"); if (b) ir(b.dataset.v); };
  ir("venta");
})();
