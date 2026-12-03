(async function () {
  const { esc, money, $ } = UI;
  const ETQ = { disponible: "Disponible", limitado: "Pocas piezas", agotado: "Agotado" };
  try {
    const d = await API.call("menu.publico", {}, { sinToken: true });
    const c = Object.assign({}, d.config || {}, window.TFT_CONFIG.NEGOCIO || {});
    if (c.nombre_negocio) { document.title = c.nombre_negocio + " — Menú"; const w = c.nombre_negocio.split(" "); const ult = w.pop(); $("#nombre").innerHTML = esc(w.join(" ")) + " <span>" + esc(ult) + "</span>"; }
    if (c.eslogan) $("#eslogan").textContent = c.eslogan;

    $("#catsList").innerHTML = d.categorias.map(k => '<a href="#cat-' + esc(k.id) + '">' + esc(k.nombre) + "</a>").join("");
    $("#menu").innerHTML = d.categorias.map(k => {
      const prods = d.productos.filter(p => p.categoria_id === k.id);
      if (!prods.length) return "";
      return '<section class="seccion" id="cat-' + esc(k.id) + '"><h2>' + esc(k.nombre) + "</h2>" +
        (k.descripcion ? '<p class="nota">' + esc(k.descripcion) + "</p>" : "") +
        '<div class="rejilla">' + prods.map(p => {
          const desde = (p.variantes && p.variantes.length) ? "<small>desde </small>" : "";
          const foto = p.imagen_url ? 'style="background-image:url(\'' + esc(p.imagen_url) + '\')"' : "";
          const opts = (p.variantes || []).map(v => esc(v.nombre) + ": " + v.opciones.map(o => esc(o.nombre)).join(", ")).join(" · ");
          return '<article class="prod ' + (p.disponibilidad === "agotado" ? "agotado" : "") + '">' +
            '<div class="foto" ' + foto + ">" + (p.imagen_url ? "" : "FT") + "</div>" +
            '<div class="cuerpo"><h3>' + esc(p.nombre) + "</h3>" +
            (p.descripcion ? "<p>" + esc(p.descripcion) + "</p>" : "") +
            (opts ? "<p>" + opts + "</p>" : "") +
            '<div class="precio">' + desde + money(p.precio) + "</div>" +
            '<span class="tag ' + esc(p.disponibilidad) + '">' + (ETQ[p.disponibilidad] || "") + "</span></div></article>";
        }).join("") + "</div></section>";
    }).join("");

    const wa = c.whatsapp_pedidos ? '<p class="pedido">¡Haz tu pedido!</p><p><a href="https://wa.me/' + esc(c.whatsapp_pedidos) + '">' + esc(c.whatsapp_pedidos.replace(/^52/, "")) + "</a></p>" : "";
    $("#pie").innerHTML = wa +
      (c.horario ? "<p>Horario: " + esc(c.horario) + (c.dias_servicio ? " · " + esc(c.dias_servicio) : "") + "</p>" : "") +
      (c.direccion ? "<p>" + esc(c.direccion) + "</p>" : "") +
      (c.entrega ? "<p>" + esc(c.entrega) + "</p>" : "");
  } catch (e) {
    $("#menu").innerHTML = '<div class="panel">No se pudo cargar el menú. ' + esc(e.message) + "</div>";
  }
})();
