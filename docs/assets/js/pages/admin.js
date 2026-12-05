(function () {
  const ses = API.requireRole(["admin"]); if (!ses) return;
  const { $, $$, esc, money, toast, busy } = UI;
  $("#quien").textContent = ses.usuario.nombre;
  $("#salir").onclick = () => API.logout();
  const st = { cats: [], prods: [] };
  const ETQ = { disponible: "Disponible", limitado: "Pocas piezas", agotado: "Faltante" };
  const catNombre = (id) => (st.cats.find(c => c.id === id) || {}).nombre || "—";
  const fail = (e) => toast(e.message, "err");

  async function cargarCatalogo() {
    [st.cats, st.prods] = await Promise.all([API.call("categorias.listar"), API.call("productos.listar")]);
  }

  // ---------- PRODUCTOS ----------
  async function vProductos() {
    await cargarCatalogo();
    $("#vista").innerHTML = '<div class="panel"><div class="fila"><input id="buscar" placeholder="Buscar producto…"><select id="fcat"><option value="">Todas las categorías</option>' +
      st.cats.map(c => '<option value="' + esc(c.id) + '">' + esc(c.nombre) + "</option>").join("") +
      '</select><button class="btn am" id="nuevo"><span>Nuevo producto</span></button></div></div><div class="panel tabla-wrap"><table><thead><tr><th>Producto</th><th>Categoría</th><th>Precio base</th><th>Disponibilidad</th><th>Visible</th><th></th></tr></thead><tbody id="tb"></tbody></table></div><div id="form"></div>';
    const pintar = () => {
      const q = $("#buscar").value.toLowerCase(), fc = $("#fcat").value;
      $("#tb").innerHTML = st.prods.filter(p => (!fc || p.categoria_id === fc) && p.nombre.toLowerCase().includes(q)).map(p =>
        '<tr data-id="' + esc(p.id) + '"><td>' + esc(p.nombre) + "</td><td>" + esc(catNombre(p.categoria_id)) + "</td><td>" + money(p.precio) +
        '</td><td><select class="disp" aria-label="Disponibilidad">' + Object.keys(ETQ).map(k => '<option value="' + k + '"' + (p.disponibilidad === k ? " selected" : "") + ">" + ETQ[k] + "</option>").join("") +
        "</select></td><td>" + (p.visible ? "Sí" : "No") + '</td><td><button class="btn sec chico ed"><span>Editar</span></button></td></tr>').join("");
    };
    pintar();
    $("#buscar").oninput = pintar; $("#fcat").onchange = pintar;
    $("#nuevo").onclick = () => formProducto(null);
    $("#tb").onclick = (e) => { const b = e.target.closest(".ed"); if (b) formProducto(st.prods.find(p => p.id === b.closest("tr").dataset.id)); };
    $("#tb").onchange = async (e) => {
      if (!e.target.classList.contains("disp")) return;
      try { await API.call("disponibilidad.set", { producto_id: e.target.closest("tr").dataset.id, estado: e.target.value }); toast("Disponibilidad actualizada", "ok"); }
      catch (err) { fail(err); }
    };
  }
  function formProducto(p) {
    p = p || { nombre: "", descripcion: "", precio: 0, categoria_id: st.cats[0] && st.cats[0].id, imagen_url: "", visible: true, orden: st.prods.length + 1, variantes: [], complementos: [] };
    $("#form").innerHTML = '<div class="panel"><h2 style="font-size:1.5rem">' + (p.id ? "Editar" : "Nuevo") + ' producto</h2>' +
      '<label>Nombre</label><input id="f_nombre" value="' + esc(p.nombre) + '">' +
      '<label>Descripción</label><textarea id="f_desc">' + esc(p.descripcion) + "</textarea>" +
      '<div class="fila"><div><label>Precio base</label><input id="f_precio" type="number" min="0" step="0.5" value="' + p.precio + '"></div>' +
      '<div><label>Categoría</label><select id="f_cat">' + st.cats.map(c => '<option value="' + esc(c.id) + '"' + (c.id === p.categoria_id ? " selected" : "") + ">" + esc(c.nombre) + "</option>").join("") + "</select></div>" +
      '<div><label>Orden</label><input id="f_orden" type="number" value="' + p.orden + '"></div></div>' +
      '<label>Foto del producto (PNG o JPG; se optimiza sola)</label><input id="f_file" type="file" accept="image/*"><label>URL de la imagen</label><input id="f_img" value="' + esc(p.imagen_url) + '">' +
      '<label>Variantes (JSON — el editor visual llega en la Fase 4)</label><textarea id="f_var" style="min-height:140px;font-family:monospace">' + esc(JSON.stringify(p.variantes, null, 1)) + "</textarea>" +
      '<label>Extras con costo (JSON)</label><textarea id="f_comp" style="font-family:monospace">' + esc(JSON.stringify(p.complementos, null, 1)) + "</textarea>" +
      '<label>Ingredientes que lleva (JSON, el cliente puede quitarlos)</label><textarea id="f_ing" style="font-family:monospace">' + esc(JSON.stringify(p.ingredientes || [])) + "</textarea>" +
      '<label><input type="checkbox" id="f_vis" style="width:auto;min-height:0"' + (p.visible ? " checked" : "") + "> Visible en el menú</label>" +
      '<div class="fila" style="margin-top:14px"><button class="btn" id="f_ok"><span>Guardar</span></button><button class="btn sec" id="f_no"><span>Cancelar</span></button></div></div>';
    $("#form").scrollIntoView({ behavior: "smooth" });
    $("#f_no").onclick = () => $("#form").innerHTML = "";
    $("#f_file").onchange = async (e) => { const f = e.target.files[0]; if (!f) return; if (!p.id) { e.target.value = ""; return toast("Guarda el producto primero y luego sube la foto.", "err"); }
      try { toast("Subiendo foto…"); const r = await subir(f, "producto", p.id); $("#f_img").value = r.url; toast("Foto subida y asignada", "ok"); } catch (er) { fail(er); } };
    $("#f_ok").onclick = (ev) => busy(ev.currentTarget, async () => {
      let variantes, complementos, ingredientes;
      try { variantes = JSON.parse($("#f_var").value || "[]"); complementos = JSON.parse($("#f_comp").value || "[]"); ingredientes = JSON.parse($("#f_ing").value || "[]"); }
      catch (e) { return toast("El JSON de variantes/complementos tiene un error de formato.", "err"); }
      try {
        await API.call("productos.guardar", { id: p.id, nombre: $("#f_nombre").value, descripcion: $("#f_desc").value, precio: $("#f_precio").value,
          categoria_id: $("#f_cat").value, orden: $("#f_orden").value, imagen_url: $("#f_img").value, visible: $("#f_vis").checked, variantes, complementos, ingredientes });
        toast("Producto guardado", "ok"); vProductos();
      } catch (e) { fail(e); }
    });
  }

  // ---------- CATEGORÍAS ----------
  async function vCategorias() {
    await cargarCatalogo();
    $("#vista").innerHTML = '<div class="panel tabla-wrap"><table><thead><tr><th>Orden</th><th>Nombre</th><th>Descripción</th><th>Visible</th><th></th></tr></thead><tbody>' +
      st.cats.map(c => '<tr data-id="' + esc(c.id) + '"><td><input class="o" type="number" value="' + c.orden + '" style="width:80px"></td><td><input class="n" value="' + esc(c.nombre) + '"></td><td><input class="d" value="' + esc(c.descripcion) + '"></td><td><input class="v" type="checkbox" style="width:auto;min-height:0"' + (c.visible ? " checked" : "") + '></td><td><button class="btn chico gu"><span>Guardar</span></button></td></tr>').join("") +
      '</tbody></table></div><div class="panel"><h2 style="font-size:1.3rem">Nueva categoría</h2><div class="fila"><input id="nc_n" placeholder="Nombre"><input id="nc_d" placeholder="Descripción"><button class="btn am" id="nc_ok"><span>Agregar</span></button></div></div>';
    $("tbody").onclick = (e) => { const b = e.target.closest(".gu"); if (!b) return; const tr = b.closest("tr");
      busy(b, async () => { try { await API.call("categorias.guardar", { id: tr.dataset.id, nombre: $(".n", tr).value, descripcion: $(".d", tr).value, orden: $(".o", tr).value, visible: $(".v", tr).checked }); toast("Categoría guardada", "ok"); } catch (er) { fail(er); } }); };
    $("#nc_ok").onclick = (ev) => busy(ev.currentTarget, async () => { try { await API.call("categorias.guardar", { nombre: $("#nc_n").value, descripcion: $("#nc_d").value, orden: st.cats.length + 1 }); toast("Categoría creada", "ok"); vCategorias(); } catch (e) { fail(e); } });
  }

  // ---------- USUARIOS ----------
  async function vUsuarios() {
    const us = await API.call("usuarios.listar");
    $("#vista").innerHTML = '<div class="panel tabla-wrap"><table><thead><tr><th>Usuario</th><th>Nombre</th><th>Rol</th><th>Estado</th><th></th></tr></thead><tbody>' +
      us.map(u => '<tr data-id="' + esc(u.id) + '" data-u="' + esc(u.usuario) + '" data-n="' + esc(u.nombre) + '" data-r="' + esc(u.rol) + '" data-e="' + esc(u.estado) + '"><td>' + esc(u.usuario) + "</td><td>" + esc(u.nombre) + "</td><td>" + esc(u.rol) + "</td><td>" + esc(u.estado) +
        '</td><td><button class="btn sec chico tg"><span>' + (u.estado === "activo" ? "Desactivar" : "Activar") + '</span></button> <button class="btn sec chico rp"><span>Nueva contraseña</span></button></td></tr>').join("") +
      '</tbody></table></div><div class="panel"><h2 style="font-size:1.3rem">Nuevo usuario</h2><div class="fila"><input id="nu_u" placeholder="usuario (sin espacios)"><input id="nu_n" placeholder="Nombre"><select id="nu_r"><option value="empleado">Empleado</option><option value="admin">Administrador</option></select><input id="nu_p" type="text" placeholder="Contraseña temporal (8+)"></div><button class="btn am" id="nu_ok" style="margin-top:12px"><span>Crear usuario</span></button></div>';
    $("tbody").onclick = (e) => { const tr = e.target.closest("tr"); if (!tr) return; const d = tr.dataset;
      const base = { id: d.id, usuario: d.u, nombre: d.n, rol: d.r, estado: d.e };
      if (e.target.closest(".tg")) busy(e.target.closest(".tg"), async () => { try { await API.call("usuarios.guardar", { ...base, estado: d.e === "activo" ? "inactivo" : "activo" }); vUsuarios(); } catch (er) { fail(er); } });
      if (e.target.closest(".rp")) { const np = prompt("Nueva contraseña temporal para " + d.u + " (mínimo 8 caracteres):"); if (np) busy(e.target.closest(".rp"), async () => { try { await API.call("usuarios.guardar", { ...base, password: np }); toast("Contraseña actualizada. Deberá cambiarla al entrar.", "ok"); } catch (er) { fail(er); } }); } };
    $("#nu_ok").onclick = (ev) => busy(ev.currentTarget, async () => { try { await API.call("usuarios.guardar", { usuario: $("#nu_u").value, nombre: $("#nu_n").value, rol: $("#nu_r").value, password: $("#nu_p").value }); toast("Usuario creado", "ok"); vUsuarios(); } catch (e) { fail(e); } });
  }

  // ---------- CONFIGURACIÓN ----------
  async function vConfig() {
    const c = await API.call("config.get");
    const claves = Object.keys(c);
    $("#vista").innerHTML = '<div class="panel"><p style="margin-top:0;color:var(--tft-texto-suave)">Los datos bancarios y de Wi-Fi son privados: no salen en el menú público.</p>' +
      claves.map(k => '<label for="c_' + esc(k) + '">' + esc(k) + '</label><input id="c_' + esc(k) + '" data-k="' + esc(k) + '" value="' + esc(c[k]) + '">').join("") +
      '<button class="btn" id="c_ok" style="margin-top:16px"><span>Guardar configuración</span></button></div>';
    $("#c_ok").onclick = (ev) => busy(ev.currentTarget, async () => {
      const valores = {}; $$("input[data-k]").forEach(i => { if (String(c[i.dataset.k]) !== i.value) valores[i.dataset.k] = i.value; });
      if (!Object.keys(valores).length) return toast("No hay cambios.");
      try { await API.call("config.set", { valores }); toast("Configuración guardada", "ok"); } catch (e) { fail(e); }
    });
  }

  // ---------- ACTIVIDAD ----------
  async function vActividad() {
    const a = await API.call("auditoria.listar");
    $("#vista").innerHTML = '<div class="panel tabla-wrap"><table><thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Detalle</th></tr></thead><tbody>' +
      a.map(r => "<tr><td>" + esc(new Date(r.fecha).toLocaleString("es-MX")) + "</td><td>" + esc(r.usuario) + "</td><td>" + esc(r.accion) + "</td><td>" + esc(r.detalle) + "</td></tr>").join("") + "</tbody></table></div>";
  }

  // ---------- FOTOS (se optimizan en el navegador y se guardan en tu Google Drive) ----------
  async function reducir(file, max) {
    const url = URL.createObjectURL(file), img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d", { willReadFrequently: true }).drawImage(img, 0, 0, c.width, c.height); UI.quitarNegro(c); URL.revokeObjectURL(url); return c.toDataURL("image/png").split(",")[1];
  }
  async function subir(file, tipo, id) { let b = await reducir(file, 900); if (b.length > 3.5e6) b = await reducir(file, 640); return API.call("imagen.subir", { tipo, id, mime: "image/png", base64: b }); }

  // ---------- PROMOCIONES ----------
  const toYmd = (s) => s ? Number(s.replace(/-/g, "")) : "", fromYmd = (n) => n ? String(n).replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3") : "";
  const toMin = (s) => s ? Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5)) : "", fromMin = (n) => n === "" || n == null ? "" : String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
  async function vPromos() {
    await cargarCatalogo(); const L = await API.call("promos.listar");
    $("#vista").innerHTML = '<div class="panel"><button class="btn am" id="np"><span>Nueva promoción</span></button> <span class="suave">Las promociones usan tus productos y no cambian sus precios.</span></div><div class="panel tabla-wrap"><table><thead><tr><th>Orden</th><th>Promoción</th><th>Precio</th><th>Estado</th><th>Vigencia</th><th></th></tr></thead><tbody>' +
      L.map(x => '<tr data-id="' + esc(x.id) + '"><td>' + x.orden + "</td><td>" + esc(x.nombre) + (x.destacada ? " ★" : "") + "</td><td>" + money(x.precio) + '</td><td><span class="tag">' + esc(x.estado_efectivo) + "</span></td><td>" + (fromYmd(x.inicio) || "—") + " → " + (fromYmd(x.fin) || "—") + '</td><td><button class="btn sec chico ed"><span>Editar</span></button></td></tr>').join("") + '</tbody></table></div><div id="form"></div>';
    $("#np").onclick = () => formPromo(null);
    $("tbody").onclick = (e) => { const b = e.target.closest(".ed"); if (b) formPromo(L.find(x => x.id === b.closest("tr").dataset.id)); };
  }
  function formPromo(x) {
    x = x || { nombre: "", descripcion: "", precio: 0, estado: "borrador", inicio: "", fin: "", dias: "1,2,3,4,5,6,7", hora_inicio: "", hora_fin: "", destacada: false, orden: 1, items: [], imagen_url: "" };
    const items = x.items.map(i => ({ pid: i.pid, cant: i.cant, nombre: i.nombre })), dias = String(x.dias || "").split(","), DN = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
    $("#form").innerHTML = '<div class="panel"><h2 style="font-size:1.5rem">' + (x.id ? "Editar" : "Nueva") + ' promoción</h2><label>Nombre</label><input id="p_n" value="' + esc(x.nombre) + '"><label>Descripción</label><input id="p_d" value="' + esc(x.descripcion) + '">' +
      '<div class="fila"><div><label>Precio promocional</label><input id="p_p" type="number" min="0" step="0.5" value="' + x.precio + '"></div><div><label>Estado</label><select id="p_e">' + ["borrador", "activa", "programada", "pausada", "finalizada", "archivada"].map(s => '<option' + (s === x.estado ? " selected" : "") + ">" + s + "</option>").join("") + '</select></div><div><label>Orden</label><input id="p_o" type="number" value="' + x.orden + '"></div></div>' +
      '<div class="fila"><div><label>Desde (fecha)</label><input id="p_i" type="date" value="' + fromYmd(x.inicio) + '"></div><div><label>Hasta (fecha)</label><input id="p_f" type="date" value="' + fromYmd(x.fin) + '"></div><div><label>Hora inicio</label><input id="p_hi" type="time" value="' + fromMin(x.hora_inicio) + '"></div><div><label>Hora fin</label><input id="p_hf" type="time" value="' + fromMin(x.hora_fin) + '"></div></div>' +
      "<label>Días</label><div class=\"fila\" style=\"gap:6px\">" + DN.map((n, i) => '<label class="op" style="flex:0 0 auto"><input type="checkbox" class="dia" value="' + (i + 1) + '"' + (dias.includes(String(i + 1)) ? " checked" : "") + "> " + n + "</label>").join("") + "</div>" +
      '<label class="op"><input type="checkbox" id="p_dest"' + (x.destacada ? " checked" : "") + '> Destacar arriba de las demás</label><label>Productos incluidos</label><div id="pi"></div><div class="fila" style="align-items:end"><select id="pi_p">' + st.prods.map(p => '<option value="' + esc(p.id) + '">' + esc(p.nombre) + "</option>").join("") + '</select><input id="pi_c" type="number" min="1" value="1" style="flex:0 0 90px"><button class="btn sec" id="pi_a"><span>Agregar</span></button></div>' +
      '<label>Foto de la promoción</label><input id="p_file" type="file" accept="image/*"><input id="p_img" type="hidden" value="' + esc(x.imagen_url) + '"><div class="fila" style="margin-top:14px"><button class="btn" id="p_ok"><span>Guardar</span></button><button class="btn sec" id="p_no"><span>Cancelar</span></button></div></div>';
    const pintaI = () => { $("#pi").innerHTML = items.length ? items.map((i, n) => '<div class="linea"><span>' + i.cant + "× " + esc(i.nombre) + '</span><button class="btn sec chico q" data-n="' + n + '"><span>Quitar</span></button></div>').join("") : '<p class="suave">Aún sin productos.</p>'; };
    pintaI(); $("#form").scrollIntoView({ behavior: "smooth" });
    $("#pi").onclick = (e) => { const q = e.target.closest(".q"); if (q) { items.splice(+q.dataset.n, 1); pintaI(); } };
    $("#pi_a").onclick = () => { const id = $("#pi_p").value; items.push({ pid: id, cant: Math.max(1, Number($("#pi_c").value) || 1), nombre: (st.prods.find(p => p.id === id) || {}).nombre }); pintaI(); };
    $("#p_no").onclick = () => $("#form").innerHTML = "";
    $("#p_file").onchange = async (e) => { const f = e.target.files[0]; if (!f) return; if (!x.id) { e.target.value = ""; return toast("Guarda la promoción primero y luego sube la foto.", "err"); }
      try { toast("Subiendo foto…"); const r = await subir(f, "promo", x.id); $("#p_img").value = r.url; toast("Foto subida", "ok"); } catch (er) { fail(er); } };
    $("#p_ok").onclick = (ev) => busy(ev.currentTarget, async () => { try {
      await API.call("promos.guardar", { id: x.id, nombre: $("#p_n").value, descripcion: $("#p_d").value, precio: $("#p_p").value, estado: $("#p_e").value, orden: $("#p_o").value, inicio: toYmd($("#p_i").value), fin: toYmd($("#p_f").value),
        hora_inicio: toMin($("#p_hi").value), hora_fin: toMin($("#p_hf").value), dias: $$(".dia:checked").map(c => c.value).join(","), destacada: $("#p_dest").checked, imagen_url: $("#p_img").value, items: items.map(i => ({ pid: i.pid, cant: i.cant })) });
      toast("Promoción guardada", "ok"); vPromos(); } catch (e) { fail(e); } });
  }

  // ---------- REPORTES ----------
  const ymdLocal = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  async function vReportes() {
    const hoy = new Date(), lun = new Date(hoy); lun.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7)), mes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    $("#vista").innerHTML = '<div class="panel"><div class="fila"><select id="r_p"><option value="hoy">Hoy</option><option value="sem">Esta semana</option><option value="mes">Este mes</option><option value="otro">Personalizado</option></select><input id="r_d" type="date" value="' + ymdLocal(hoy) + '"><input id="r_h" type="date" value="' + ymdLocal(hoy) + '"><button class="btn" id="r_ok"><span>Ver reporte</span></button></div></div><div id="rep"></div>';
    $("#r_p").onchange = () => { const v = $("#r_p").value; if (v === "hoy") { $("#r_d").value = $("#r_h").value = ymdLocal(hoy); } if (v === "sem") { $("#r_d").value = ymdLocal(lun); $("#r_h").value = ymdLocal(hoy); } if (v === "mes") { $("#r_d").value = ymdLocal(mes); $("#r_h").value = ymdLocal(hoy); } };
    const cargar = async () => { try { const r = await API.call("reportes.resumen", { desde: $("#r_d").value, hasta: $("#r_h").value }); pintaR(r); } catch (e) { fail(e); } };
    $("#r_ok").onclick = (ev) => busy(ev.currentTarget, cargar); cargar();
  }
  function pintaR(r) {
    const dif = r.anterior.total ? Math.round((r.total - r.anterior.total) / r.anterior.total * 100) + "% vs periodo anterior (" + money(r.anterior.total) + ")" : "Sin ventas en el periodo anterior";
    const max = Math.max(1, ...r.porDia.map(d => d.total)), met = Object.keys(r.porMetodo);
    $("#rep").innerHTML = '<div class="kpis"><div class="kpi"><small>Total vendido</small><b>' + money(r.total) + "</b><small>" + esc(dif) + '</small></div><div class="kpi"><small>Ventas</small><b>' + r.ventas + '</b></div><div class="kpi"><small>Promedio por venta</small><b>' + money(r.promedio) + '</b></div><div class="kpi"><small>Pedidos en línea entregados</small><b>' + r.pedidosLinea.n + "</b><small>" + money(r.pedidosLinea.total) + " (aparte)</small></div></div>" +
      '<p class="suave">Estas son <b>ventas</b>, no ganancias netas: para calcular utilidad hay que registrar costos y gastos.</p>' +
      '<div class="panel"><h3>Ventas por día</h3>' + (r.porDia.map(d => '<div class="barra"><span>' + d.dia + '</span><i style="width:' + Math.round(d.total / max * 100) + '%"></i><b>' + money(d.total) + "</b></div>").join("") || '<p class="suave">Sin ventas.</p>') + "</div>" +
      '<div class="fila"><div class="panel"><h3>Métodos de pago</h3>' + (met.map(m => "<div class='linea'><span>" + esc(m) + "</span><b>" + money(r.porMetodo[m]) + "</b></div>").join("") || "—") + '</div><div class="panel"><h3>Por categoría</h3>' + (r.categorias.map(c => "<div class='linea'><span>" + esc(c.nombre) + "</span><b>" + money(c.monto) + "</b></div>").join("") || "—") + "</div></div>" +
      '<div class="fila"><div class="panel"><h3>Más vendidos</h3>' + (r.top.map(p => "<div class='linea'><span>" + esc(p.nombre) + "</span><b>" + p.cant + " · " + money(p.monto) + "</b></div>").join("") || "—") + '</div><div class="panel"><h3>Menos vendidos</h3>' + (r.menos.map(p => "<div class='linea'><span>" + esc(p.nombre) + "</span><b>" + p.cant + "</b></div>").join("") || "—") + "</div></div>" +
      '<button class="btn sec" id="csv"><span>Exportar CSV</span></button>';
    $("#csv").onclick = () => { const f = [["Producto", "Cantidad", "Monto"]].concat(r.top.map(p => [p.nombre, p.cant, p.monto])).concat([[], ["Dia", "Total"]], r.porDia.map(d => [d.dia, d.total]), [[], ["Total", r.total], ["Ventas", r.ventas]]);
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + f.map(l => l.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(",")).join("\n")], { type: "text/csv" })); a.download = "reporte-" + r.desde + "_" + r.hasta + ".csv"; a.click(); };
  }

  // ---------- CÓDIGOS QR ----------
  const cargarScript = (u) => new Promise((ok, no) => { if (window.QRCode) return ok(); const s = document.createElement("script"); s.src = u; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  async function vQR() {
    const c = await API.call("config.get"); await cargarScript("https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js");
    const esq = (s) => String(s).replace(/([\\;,:"])/g, "\\$1");
    const menuUrl = c.url_menu || location.href.replace(/admin\/.*$/, ""), wifi = c.wifi_ssid ? "WIFI:T:" + (c.wifi_seguridad || "WPA") + ";S:" + esq(c.wifi_ssid) + ";P:" + esq(c.wifi_password || "") + ";;" : "";
    const L = [["Menú digital", "Lleva al menú. La dirección no cambia aunque cambies precios.", menuUrl, ""], ["Reseñas de Google", "Para que tus clientes te califiquen.", c.resenas_url || "", "Falta poner resenas_url en Configuración."], ["Wi-Fi", "Conecta al instante con tu red.", wifi, "Falta poner wifi_ssid y wifi_password en Configuración."]];
    $("#vista").innerHTML = '<div class="rejilla">' + L.map((q, i) => '<div class="panel"><h3>' + q[0] + '</h3><p class="suave">' + q[1] + '</p><div class="qr" id="qr' + i + '">' + (q[2] ? "" : "<p>" + q[3] + "</p>") + '</div><p class="suave" style="word-break:break-all;font-size:.75rem">' + (i === 2 ? "" : esc(q[2])) + '</p>' + (q[2] ? '<button class="btn sec chico dl" data-i="' + i + '"><span>Descargar PNG</span></button>' : "") + "</div>").join("") + "</div>";
    L.forEach((q, i) => { if (q[2]) new QRCode(document.getElementById("qr" + i), { text: q[2], width: 220, height: 220, correctLevel: QRCode.CorrectLevel.M }); });
    $(".rejilla").onclick = (e) => { const b = e.target.closest(".dl"); if (!b) return; const cv = document.querySelector("#qr" + b.dataset.i + " canvas"), a = document.createElement("a"); a.href = cv.toDataURL("image/png"); a.download = "qr-" + L[b.dataset.i][0].toLowerCase().replace(/\W+/g, "-") + ".png"; a.click(); };
  }

  const VISTAS = { productos: vProductos, categorias: vCategorias, promos: vPromos, reportes: vReportes, qr: vQR, usuarios: vUsuarios, config: vConfig, actividad: vActividad };
  async function ir(t) {
    $$("#tabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.t === t));
    $("#vista").innerHTML = "<p>Cargando…</p>";
    try { await VISTAS[t](); } catch (e) { $("#vista").innerHTML = '<div class="panel">' + esc(e.message) + "</div>"; }
  }
  $("#tabs").onclick = (e) => { const b = e.target.closest("button"); if (b) ir(b.dataset.t); };
  ir("productos");
})();
