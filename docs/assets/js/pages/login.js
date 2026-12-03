(function () {
  const { $ } = UI;
  let actual = "";
  const ir = (u) => location.href = u.rol === "admin" ? "admin/" : "pos/";
  const s = API.getSession(); if (s && !s.cambiar_password) ir(s.usuario);

  $("#entrar").onclick = (ev) => UI.busy(ev.currentTarget, async () => {
    $("#err").textContent = "";
    try {
      const d = await API.login($("#u").value, $("#p").value);
      actual = $("#p").value;
      if (d.cambiar_password) { $("#paso1").classList.add("oculto"); $("#paso2").classList.remove("oculto"); }
      else ir(d.usuario);
    } catch (e) { $("#err").textContent = e.message; }
  });
  $("#p").addEventListener("keydown", e => { if (e.key === "Enter") $("#entrar").click(); });

  $("#guardar").onclick = (ev) => UI.busy(ev.currentTarget, async () => {
    $("#err2").textContent = "";
    if ($("#n1").value !== $("#n2").value) { $("#err2").textContent = "Las contraseñas no coinciden."; return; }
    try {
      await API.call("auth.cambiarPassword", { actual: actual, nueva: $("#n1").value });
      const ses = API.getSession(); ses.cambiar_password = false; API.setSession(ses); ir(ses.usuario);
    } catch (e) { $("#err2").textContent = e.message; }
  });
})();
