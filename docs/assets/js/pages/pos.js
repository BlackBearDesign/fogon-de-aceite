(async function () {
  const ses = API.requireRole(["admin", "empleado"]); if (!ses) return;
  const { $, esc, money, toast } = UI;
  $("#quien").textContent = ses.usuario.nombre;
  $("#salir").onclick = () => API.logout();
  if (ses.usuario.rol === "admin") $("#irAdmin").classList.remove("oculto");
  const ETQ = { disponible: "Disponible", limitado: "Pocas piezas", agotado: "Faltante" };
  let cats = [], prods = [];
  try { [cats, prods] = await Promise.all([API.call("categorias.listar"), API.call("productos.listar")]); }
  catch (e) { $("#lista").innerHTML = '<div class="panel">' + esc(e.message) + "</div>"; return; }
  prods = prods.filter(p => p.visible);
  $("#fcat").innerHTML = '<option value="">Todas las categorías</option>' + cats.map(c => '<option value="' + esc(c.id) + '">' + esc(c.nombre) + "</option>").join("");

  function pintar() {
    const q = $("#buscar").value.toLowerCase(), fc = $("#fcat").value;
    $("#lista").innerHTML = prods.filter(p => (!fc || p.categoria_id === fc) && p.nombre.toLowerCase().includes(q)).map(p =>
      '<article class="prod ' + (p.disponibilidad === "agotado" ? "agotado" : "") + '" data-id="' + esc(p.id) + '"><div class="cuerpo"><h3>' + esc(p.nombre) + '</h3><div class="precio">' + money(p.precio) + "</div>" +
      '<div class="fila" style="gap:6px">' + Object.keys(ETQ).map(k => '<button class="btn chico ' + (p.disponibilidad === k ? "am" : "sec") + '" data-e="' + k + '"><span>' + ETQ[k] + "</span></button>").join("") + "</div></div></article>").join("");
  }
  pintar(); $("#buscar").oninput = pintar; $("#fcat").onchange = pintar;
  $("#lista").onclick = async (e) => {
    const b = e.target.closest("button[data-e]"); if (!b || b.disabled) return;
    const id = b.closest("article").dataset.id; b.disabled = true;
    try { await API.call("disponibilidad.set", { producto_id: id, estado: b.dataset.e }); prods.find(p => p.id === id).disponibilidad = b.dataset.e; toast("Actualizado", "ok"); pintar(); }
    catch (er) { toast(er.message, "err"); b.disabled = false; }
  };
})();
