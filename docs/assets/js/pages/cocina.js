(function () {
  const ses = API.requireRole(["admin", "empleado"]); if (!ses) return;
  const { $, esc, money, toast } = UI;
  $("#quien").textContent = ses.usuario.nombre; $("#salir").onclick = () => API.logout();
  let audio = null, vistos = null, titulo = document.title;
  $("#sonido").onclick = () => { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); pita(); $("#sonido").classList.add("oculto"); };
  function pita() { if (!audio) return; [0, .28, .56].forEach(d => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 880; o.connect(g); g.connect(audio.destination);
    g.gain.setValueAtTime(.35, audio.currentTime + d); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + d + .22); o.start(audio.currentTime + d); o.stop(audio.currentTime + d + .24); }); }
  const SIG = { recibido: ["en_proceso", "Aceptar y preparar"], en_proceso: ["enviado", null], enviado: ["entregado", "Marcar entregado"] };
  const mins = (iso) => Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
  function tarjeta(p) {
    const sig = SIG[p.estado], lbl = sig && (sig[1] || (p.tipo === "Entrega a domicilio" ? "Salió a entregar" : "Listo para recoger")), m = mins(p.creado);
    const dom = p.tipo === "Entrega a domicilio";
    return '<article class="orden ' + p.estado + '" data-f="' + esc(p.folio) + '"><header><b>#' + esc(p.folio) + '</b><span class="tag">' + esc(p.estado.replace("_", " ")) + '</span><span class="min' + (m > 15 ? " tarde" : "") + '">' + m + " min</span></header>" +
      "<p><b>" + esc(p.nombre) + "</b> · " + esc(p.telefono) + "<br>" + esc(p.tipo) + (dom ? "<br>" + esc(p.direccion || "") + (p.ubicacion ? ' <a href="' + esc(p.ubicacion) + '" target="_blank" rel="noopener">Ver mapa</a>' : "") : "") + "</p>" +
      '<ul class="its">' + p.items.map(i => "<li><b>" + i.cant + "× " + esc(i.nombre) + "</b>" + (i.opciones.length ? "<br><small>" + esc(i.opciones.join(" · ")) + "</small>" : "") +
        (i.comps.length ? "<br><small>Extra: " + esc(i.comps.join(", ")) + "</small>" : "") + (i.sin.length ? '<br><strong class="sin">SIN: ' + esc(i.sin.join(", ")) + "</strong>" : "") + (i.nota ? '<br><em>Nota: ' + esc(i.nota) + "</em>" : "") + "</li>").join("") + "</ul>" +
      (p.notas ? '<p class="nota-g">Indicaciones: ' + esc(p.notas) + "</p>" : "") + '<footer><b>' + money(p.total) + "</b>" +
      (sig ? '<button class="btn" data-e="' + sig[0] + '"><span>' + lbl + "</span></button>" : "") + (sig ? '<button class="btn sec chico" data-e="cancelado"><span>Cancelar</span></button>' : "") + "</footer></article>";
  }
  async function cargar() {
    let l; try { l = await API.call("pedidos.activos"); } catch (e) { return toast(e.message, "err"); }
    const act = l.filter(p => p.estado !== "entregado" && p.estado !== "cancelado"), fin = l.filter(p => p.estado === "entregado" || p.estado === "cancelado").slice(-15).reverse();
    const nuevos = act.filter(p => p.estado === "recibido" && vistos && !vistos.has(p.folio));
    if (nuevos.length) { pita(); toast("Pedido nuevo #" + nuevos[0].folio, "ok"); document.title = "(" + nuevos.length + ") Pedido nuevo"; setTimeout(() => document.title = titulo, 6000); }
    vistos = new Set(l.map(p => p.folio));
    $("#cuenta").textContent = act.length;
    $("#ordenes").innerHTML = act.length ? act.map(tarjeta).join("") : '<div class="panel">No hay pedidos activos. Cuando llegue uno suena aquí.</div>';
    $("#terminados").innerHTML = fin.length ? fin.map(p => "<div class='linea'><span>#" + esc(p.folio) + " · " + esc(p.nombre) + "</span><span>" + esc(p.estado) + " · " + money(p.total) + "</span></div>").join("") : "<p class='suave'>Nada todavía.</p>";
  }
  $("#ordenes").onclick = async (e) => {
    const b = e.target.closest("button[data-e]"); if (!b || b.disabled) return;
    if (b.dataset.e === "cancelado" && !confirm("¿Cancelar este pedido?")) return;
    b.disabled = true; try { await API.call("pedido.cambiarEstado", { folio: b.closest("article").dataset.f, estado: b.dataset.e }); await cargar(); } catch (er) { toast(er.message, "err"); b.disabled = false; }
  };
  cargar(); setInterval(cargar, 7000);
})();
