// Funciones compartidas por la credencial y el verificador. No hace falta editar este archivo.
(function () {
  const CFG = window.AMU_CONFIG || {};
  const TIPOS = { T: "Titular", A: "Adherente" };
  const CLAVE_BAJAS = "amu_bajas_v1";

  function b64uBytes(s) {
    s = s.replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    return Uint8Array.from(atob(s), c => c.charCodeAt(0));
  }

  let claveCache = null;
  async function clave() {
    if (!CFG.clavePublica) throw new Error("sin_clave");
    if (!claveCache) {
      claveCache = await crypto.subtle.importKey(
        "jwk", Object.assign({ ext: true }, CFG.clavePublica),
        { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    }
    return claveCache;
  }

  // Devuelve {valida:true, datos} o {valida:false, motivo}
  async function verificarToken(texto) {
    texto = (texto || "").trim();
    const partes = texto.split(".");
    if (partes.length !== 3 || partes[0] !== "AMU2") return { valida: false, motivo: "formato" };
    try {
      const ok = await crypto.subtle.verify(
        { name: "RSASSA-PKCS1-v1_5" }, await clave(),
        b64uBytes(partes[2]), new TextEncoder().encode(partes[1]));
      if (!ok) return { valida: false, motivo: "firma" };
      const datos = JSON.parse(new TextDecoder().decode(b64uBytes(partes[1])));
      return { valida: true, datos };
    } catch (e) {
      if (e && e.message === "sin_clave") return { valida: false, motivo: "sin_clave" };
      return { valida: false, motivo: "firma" };
    }
  }

  function leerBajas() {
    try { return JSON.parse(localStorage.getItem(CLAVE_BAJAS)) || null; } catch (e) { return null; }
  }

  // Descarga la lista de bajas si hay conexión; si no, usa la última guardada.
  async function actualizarBajas() {
    const guardada = leerBajas();
    if (!CFG.urlBajas) return guardada;
    try {
      const r = await fetch(CFG.urlBajas, { cache: "no-store" });
      if (!r.ok) throw new Error("http");
      const j = await r.json();
      const lista = { bajas: Array.isArray(j.bajas) ? j.bajas : [], actualizado: Date.now() };
      try { localStorage.setItem(CLAVE_BAJAS, JSON.stringify(lista)); } catch (e) {}
      return lista;
    } catch (e) {
      return guardada;
    }
  }

  function fmtFechaHora(ms) {
    const d = new Date(ms);
    const p = n => String(n).padStart(2, "0");
    return p(d.getDate()) + "/" + p(d.getMonth() + 1) + "/" + d.getFullYear() + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }

  function registrarSW() {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  window.AMU = { TIPOS, verificarToken, actualizarBajas, leerBajas, fmtFechaHora, registrarSW };
})();
