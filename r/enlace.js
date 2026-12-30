/* Une dos teléfonos por internet, cada uno con su propia conexión (MQTT 3.1.1 sobre WebSocket).
   El código del enlace cifra todo: los servidores solo reenvían datos que no pueden leer. */
window.enlace = (() => {
  const SRV = window.ENLACE_SRV || ["wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt"];
  const E = new TextEncoder(), D = new TextDecoder();
  const txt = s => { const b = E.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const paq = (tipo, c) => { const L = []; let n = c.length; do { const d = n % 128; n >>= 7; L.push(n ? d | 128 : d); } while (n); return Uint8Array.from([tipo, ...L, ...c]); };

  /* Una conexión que se repone sola. */
  const linea = (url, tema, llega, cambia) => {
    let ws, fin = false, lista = false, oido = 0, espera = 1500, t, buf = [];
    const pon = v => { if (v !== lista) { lista = v; cambia(); } };
    const lee = () => {
      for (;;) {
        let n = 0, k = 1, i = 1;
        do { if (i >= buf.length) return; n += (buf[i] & 127) * k; k *= 128; } while (buf[i++] & 128);
        if (buf.length < i + n) return;
        const tipo = buf[0] >> 4, c = buf.slice(i, i + n); buf = buf.slice(i + n);
        if (tipo === 2) c[1] ? ws.close() : ws.send(paq(0x82, [0, 1, ...txt(tema), 0]));
        else if (tipo === 9) { espera = 1500; pon(true); }
        else if (tipo === 3) llega(Uint8Array.from(c.slice(2 + c[0] * 256 + c[1])));
      }
    };
    const abre = () => {
      if (fin) return;
      clearTimeout(t); buf = []; oido = Date.now();
      try { ws = new WebSocket(url, "mqtt"); } catch (_) { return; }
      ws.binaryType = "arraybuffer";
      ws.onopen = () => ws.send(paq(0x10, [...txt("MQTT"), 4, 2, 0, 45, ...txt("ut" + Math.random().toString(36).slice(2, 14))]));
      ws.onmessage = e => { oido = Date.now(); buf.push(...new Uint8Array(e.data)); lee(); };
      ws.onclose = () => { pon(false); if (!fin) { t = setTimeout(abre, espera); espera = Math.min(espera * 2, 15000); } };
    };
    const late = setInterval(() => { if (!ws || ws.readyState > 1) return; if (Date.now() - oido > 40000) ws.close(); else if (ws.readyState === 1) ws.send(Uint8Array.of(0xC0, 0)); }, 15000);
    const ya = () => { if (ws && ws.readyState > 1) { espera = 1500; abre(); } };
    addEventListener("online", ya); abre();
    return { get lista() { return lista; }, manda(a, b) { lista && ws.send(paq(0x30, [...txt(a), ...b])); }, cierra() { fin = true; clearInterval(late); clearTimeout(t); removeEventListener("online", ya); ws && ws.close(); } };
  };

  /* lado: "e" = teléfono de la estación, "a" = asistente. dato(obj) recibe; estado(bool) dice si hay conexión. */
  return async (codigo, lado, { dato, estado }) => {
    const h = async s => new Uint8Array(await crypto.subtle.digest("SHA-256", E.encode(s + codigo)));
    const base = "utmt/" + [...await h("tema")].slice(0, 16).map(b => b.toString(16).padStart(2, "0")).join("") + "/";
    const k = await crypto.subtle.importKey("raw", await h("clave"), "AES-GCM", false, ["encrypt", "decrypt"]);
    const yo = Math.random().toString(36).slice(2, 10), vistos = {}; let n = 0;
    const llega = async b => {
      try {
        const m = JSON.parse(D.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, k, b.slice(12))));
        if (m.l === lado || !(m.i > (vistos[m.q] || 0))) return; /* repetido por el otro servidor, o viejo */
        vistos[m.q] = m.i; dato(m);
      } catch (_) { /* no es de este enlace */ }
    };
    const L = SRV.map(u => linea(u, base + (lado === "e" ? "a" : "e"), llega, () => estado(L.some(x => x.lista))));
    return {
      async manda(o) {
        n = Math.max(n + 1, Date.now());
        const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, E.encode(JSON.stringify({ ...o, q: yo, l: lado, i: n }))));
        L.forEach(x => x.manda(base + lado, [...iv, ...c]));
      },
      cierra() { L.forEach(x => x.cierra()); }
    };
  };
})();
