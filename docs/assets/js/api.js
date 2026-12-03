/* Cliente de la API. El token de sesión vive en sessionStorage (se borra al cerrar la pestaña). */
window.API = (() => {
  const KEY = "tft_session";
  const getSession = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return null; } };
  const setSession = (s) => sessionStorage.setItem(KEY, JSON.stringify(s));
  const clear = () => sessionStorage.removeItem(KEY);

  async function call(action, params = {}, opts = {}) {
    const url = window.TFT_CONFIG.API_URL;
    if (!url || url.startsWith("PEGA_AQUI")) throw new Error("Falta configurar API_URL en assets/js/config.js");
    const s = getSession();
    let res;
    try {
      res = await fetch(url, {
        method: "POST",
        // text/plain evita el preflight CORS (Apps Script no responde OPTIONS)
        body: JSON.stringify({ action, params, token: opts.sinToken ? undefined : s && s.token })
      });
    } catch (e) { throw new Error("Sin conexión con el servidor. Revisa tu internet."); }
    const json = await res.json().catch(() => null);
    if (!json) throw new Error("Respuesta inválida del servidor.");
    if (!json.ok) {
      if (json.status === 401 && s) { clear(); location.href = rootPath() + "login.html"; }
      throw new Error(json.error || "Error desconocido");
    }
    return json.data;
  }
  const rootPath = () => document.documentElement.dataset.root || "./";

  async function login(usuario, password) {
    const d = await call("auth.login", { usuario, password }, { sinToken: true });
    setSession({ token: d.token, usuario: d.usuario, expira: d.expira, cambiar_password: d.cambiar_password });
    return d;
  }
  async function logout() { try { await call("auth.logout"); } catch (e) {} clear(); location.href = rootPath() + "login.html"; }

  /** Protege una página interna. roles: ["admin"] o ["admin","empleado"] */
  function requireRole(roles) {
    const s = getSession();
    if (!s) { location.href = rootPath() + "login.html"; return null; }
    if (roles.indexOf(s.usuario.rol) < 0) { location.href = s.usuario.rol === "admin" ? rootPath() + "admin/" : rootPath() + "pos/"; return null; }
    return s;
  }
  return { call, login, logout, getSession, setSession, requireRole };
})();
