const SALT = "muro-amigos-2026";
const LS = { notas: "muro.notas", sesion: "muro.sesion", fallos: "muro.fallos", visitas: "muro.visitas" };
const ROL = { visitor: "Invitación activa", featured: "Amiga destacada", moderator: "Moderación" };
const SUB = { visitor: "Círculo de amigos", featured: "Amiga destacada", moderator: "Moderación" };
const $ = id => document.getElementById(id);
const SUPABASE_URL = "https://zmkkwqlydfvskujowntd.supabase.co";
const SUPABASE_KEY = "sb_publishable_rJeYcadV9h25TTPEyBHxyg_oAw86M75";
const db = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY);

async function sha256(t) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}
const hashDni = d => sha256(`${SALT}:${d}`);
const hashPin = p => sha256(`${SALT}:pin:${p.trim()}`);
const deB64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
async function abrirEspecial(dni) {
  try {
    const E = window.ESPECIAL; if (!E) return null;
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(dni), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: deB64(E.salt), iterations: 600000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    const plano = await crypto.subtle.decrypt({ name: "AES-GCM", iv: deB64(E.iv) }, key, deB64(E.data));
    return JSON.parse(new TextDecoder().decode(plano));
  } catch { return null; }
}
const normalizar = v => v.replace(/[\s.-]/g, "");
const dniValido = v => /^\d{8}$/.test(normalizar(v));
const leer = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const guardar = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const esc = s => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const iniciales = n => n.split(" ").slice(0, 2).map(p => p[0]).join("").toUpperCase();
const fecha = f => new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short" }).format(new Date(f));
const icons = () => window.lucide && lucide.createIcons();

const DEMO = [
  { id: "d1", autor: "Valeria", texto: "Que nunca falten las conversaciones que empiezan con un “¿te acuerdas?” y terminan en carcajadas.", fecha: "2026-12-14T17:30:00", estado: "approved" },
  { id: "d2", autor: "Mateo", texto: "Gracias por estar en los días ruidosos y también en los silenciosos. Eso también es amistad.", fecha: "2026-12-12T11:10:00", estado: "approved" },
  { id: "d3", autor: "Lucía", texto: "Dejo aquí una pequeña prueba de que los momentos bonitos merecen una casa.", fecha: "2026-12-10T20:45:00", estado: "approved" },
];
let notas = leer(LS.notas, null) ?? DEMO;
let sesion = leer(LS.sesion, null);
let esperandoPin = false, verModeracion = false;
let busqueda = "", filtroMensajes = "all", totalRemoto = 0;

function combinarNotas(remotas) {
  const locales = notas.filter(n => String(n.id).startsWith("u") || n.privada);
  const ids = new Set(remotas.map(n => n.id));
  return [...remotas, ...locales.filter(n => !ids.has(n.id)), ...DEMO.filter(n => !ids.has(n.id))]
    .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
}

async function cargarNotasCompartidas() {
  if (!db) return;
  const { data, error } = await db.from("notas").select("id, autor, texto, fecha, estado, privada").eq("estado", "approved").eq("privada", false).order("fecha", { ascending: false });
  if (!error && data) { const habia = totalRemoto; totalRemoto = data.length; notas = combinarNotas(data); guardar(LS.notas, notas); pintar(); if (habia && data.length > habia && window.Notification?.permission === "granted") new Notification("Nuevo mensaje en el muro"); }
}

// Las notas de la amiga destacada no se publican en el muro: solo ella las ve.
const esDestacada = n => !!n.privada;
function pintarMuro() {
  const yo = sesion?.rol === "featured" ? sesion.nombre : null;
  let lista = notas.filter(n => n.estado === "approved" && (!esDestacada(n) || n.autor === yo));
  if (busqueda) { const q = busqueda.toLowerCase(); lista = lista.filter(n => `${n.autor} ${n.texto}`.toLowerCase().includes(q)); }
  if (filtroMensajes === "recent") lista.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  if (filtroMensajes === "oldest") lista.sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
  $("messages-list").innerHTML = lista.map((n, i) => `
    <article class="message-card card-${i % 3}" style="animation:rise .6s ease ${i * .08}s both">
      <div class="message-accent"></div>
      <div class="message-head"><div class="avatar avatar-${i % 3}">${esc(iniciales(n.autor))}</div><div><strong>${esc(n.autor)}</strong><span>${fecha(n.fecha)}${esDestacada(n) ? " · solo tú la ves" : ""}</span></div><i data-lucide="heart" class="heart-quiet" width="17" height="17"></i></div>
      <p>${esc(n.texto)}</p>
      <div class="message-foot"><span>para el recuerdo</span><i data-lucide="arrow-up-right" width="15" height="15"></i></div>
    </article>`).join("");
  $("total").textContent = String(lista.length).padStart(2, "0");
  $("visitas").textContent = leer(LS.visitas, []).length;
}

function pintarModeracion() {
  const mod = sesion?.rol === "moderator" && verModeracion;
  $("mod-card").hidden = !mod;
  if (!mod) return;
  $("mod-list").innerHTML = notas.slice(0, 8).map(n => `
    <div class="mod-row"><div><strong>${esc(n.autor)}${n.estado !== "approved" ? " · oculta" : ""}</strong><span>${esc(n.texto)}</span></div>
    <div class="mod-actions">
      ${n.estado !== "approved" ? `<button data-a="approved" data-id="${n.id}" aria-label="Aprobar"><i data-lucide="check" width="14" height="14"></i></button>` : ""}
      ${n.estado === "approved" ? `<button data-a="hidden" data-id="${n.id}" aria-label="Ocultar"><i data-lucide="x" width="14" height="14"></i></button>` : ""}
      <button class="danger" data-a="deleted" data-id="${n.id}" aria-label="Eliminar"><i data-lucide="trash-2" width="14" height="14"></i></button>
    </div></div>`).join("");
  $("mod-total").textContent = leer(LS.visitas, []).length;
}

function pintar() {
  pintarMuro();
  $("btn-salir").hidden = !sesion;
  $("entry-card").hidden = !!sesion;
  $("welcome-card").hidden = !sesion;
  $("form-nota").hidden = !sesion || (sesion.rol === "moderator" && verModeracion);
  if (sesion) {
    $("welcome-card").className = `welcome-card role-${sesion.rol}`;
    $("rol").textContent = ROL[sesion.rol];
    $("bv-titulo").textContent = sesion.titulo;
    $("bv-mensaje").textContent = sesion.mensaje;
    $("bv-ini").textContent = iniciales(sesion.nombre);
    $("bv-nombre").textContent = sesion.nombre;
    $("bv-sub").textContent = SUB[sesion.rol];
    $("btn-moderar").hidden = sesion.rol !== "moderator";
    $("nota-privada").hidden = sesion.rol !== "featured";
    $("btn-moderar").textContent = verModeracion ? "Cerrar panel" : "Moderar";
  }
  pintarEspecial();
  pintarModeracion();
  icons();
}

function pintarEspecial() {
  const body = $("special-body"), simple = $("special-simple");
  if (sesion?.especial) {
    $("special-title").textContent = "Esto es para ti.";
    body.innerHTML = sesion.especial.split(/\n\s*\n/).map(p => `<p>${esc(p)}</p>`).join("");
    body.hidden = false; simple.hidden = true;
  } else {
    $("special-title").textContent = "¡Feliz Navidad!";
    body.hidden = true; simple.hidden = false;
  }
}

function error(msg) { $("error").textContent = msg; $("error").hidden = !msg; }
function actualizarBoton() { $("btn-entrar").disabled = !(dniValido($("dni").value) && $("consent").checked && (!esperandoPin || $("pin").value)); }

function minutosBloqueo() {
  const f = leer(LS.fallos, { n: 0, hasta: 0 });
  return f.hasta > Date.now() ? Math.ceil((f.hasta - Date.now()) / 60000) : 0;
}
function fallo() {
  const f = leer(LS.fallos, { n: 0, hasta: 0 });
  const n = (f.hasta && f.hasta < Date.now() ? 0 : f.n) + 1;
  guardar(LS.fallos, n >= 5 ? { n: 0, hasta: Date.now() + 5 * 60000 } : { n, hasta: 0 });
}
function bienvenida(a) {
  const p = a.nombre.split(" ")[0];
  if (a.rol === "featured") return [`${p}, esta Navidad es especialmente para ti`, "Gracias por ser esa amiga que convierte los días normales en recuerdos que sí vale la pena guardar. Que nunca te falten luz, cariño y motivos para sonreír."];
  if (a.rol === "moderator") return ["Panel de moderación listo", "Puedes cuidar el tono del muro y mantener solo las palabras que merecen quedarse."];
  return [`Qué alegría tenerte aquí, ${p}`, "Este espacio es para dejar una palabra bonita y hacerla durar un poquito más."];
}

$("dni").addEventListener("input", e => { e.target.value = e.target.value.replace(/[^\d\s.-]/g, ""); actualizarBoton(); });
$("pin").addEventListener("input", actualizarBoton);
$("consent").addEventListener("change", actualizarBoton);
$("btn-privacidad").addEventListener("click", () => { $("privacy-box").hidden = !$("privacy-box").hidden; });
$("buscar-mensajes").addEventListener("input", e => { busqueda = e.target.value.trim(); pintarMuro(); icons(); });
$("filtro-mensajes").addEventListener("change", e => { filtroMensajes = e.target.value; pintarMuro(); icons(); });
$("btn-compartir").addEventListener("click", async () => { const texto = "Mira este muro de amigos"; try { await navigator.share({ title: document.title, text: texto, url: location.href }); } catch { await navigator.clipboard?.writeText(location.href); error("Enlace copiado al portapapeles."); setTimeout(() => error(""), 2500); } });
$("btn-avisos").addEventListener("click", async () => { if (!window.Notification) return error("Este navegador no admite avisos."); const p = await Notification.requestPermission(); $("btn-avisos").textContent = p === "granted" ? "Avisos activos" : "Avisos bloqueados"; });

$("form-entrada").addEventListener("submit", async e => {
  e.preventDefault(); error("");
  const espera = minutosBloqueo();
  if (espera) return error(`Demasiados intentos. Vuelve a probar en ${espera} min.`);
  const h = await hashDni(normalizar($("dni").value));
  let amigo = window.AMIGOS.find(x => x.hash === h);
  if (!amigo) {
    const esp = await abrirEspecial(normalizar($("dni").value));
    if (esp) amigo = { hash: h, nombre: esp.nombre, rol: "featured", mensajeEspecial: esp.mensaje };
  }
  if (!amigo) {
    const nombre = $("nombre").value.trim();
    if (nombre.length < 2) return error("Escribe tu nombre o apodo para entrar.");
    amigo = { hash: h, nombre, rol: "visitor" };
  }
  if (amigo.rol === "moderator") {
    if (!esperandoPin) { esperandoPin = true; $("fila-pin").hidden = false; $("pin").focus(); $("btn-entrar-txt").textContent = "Entrar como anfitrión"; actualizarBoton(); return error("Tu DNI es de anfitrión: escribe tu PIN."); }
	    if (!window.PIN_HASH) return error("Falta configurar PIN_HASH en amigos.js.");
	    if ((await hashPin($("pin").value)) !== window.PIN_HASH.trim()) { fallo(); return error("PIN incorrecto."); }
  }
  const [t, m] = bienvenida(amigo);
  sesion = { nombre: amigo.nombre, rol: amigo.rol, titulo: amigo.titulo || t, mensaje: amigo.mensaje || m, especial: amigo.mensajeEspecial || "" };
  if (sesion.rol === "featured") { notas.forEach(n => { if (n.autor === sesion.nombre) n.privada = true; }); guardar(LS.notas, notas); }
  guardar(LS.sesion, sesion);
  const v = leer(LS.visitas, []); if (!v.includes(amigo.hash)) { v.push(amigo.hash); guardar(LS.visitas, v); }
  guardar(LS.fallos, { n: 0, hasta: 0 });
  $("dni").value = ""; $("nombre").value = ""; $("pin").value = ""; $("consent").checked = false; $("fila-pin").hidden = true; esperandoPin = false;
  $("btn-entrar-txt").textContent = "Confirmar mi identidad";
  pintar();
});

function salir() { sesion = null; verModeracion = false; localStorage.removeItem(LS.sesion); actualizarBoton(); pintar(); }
$("btn-salir").addEventListener("click", salir);
$("btn-cambiar").addEventListener("click", salir);
$("btn-moderar").addEventListener("click", () => { verModeracion = !verModeracion; pintar(); });

$("nota").addEventListener("input", e => { $("chars").textContent = `${e.target.value.length}/280`; $("btn-publicar").disabled = e.target.value.trim().length < 3; });
$("form-nota").addEventListener("submit", e => {
  e.preventDefault();
  const texto = $("nota").value.trim();
  if (!sesion || texto.length < 3) return;
  const nueva = { id: "u" + Date.now(), autor: sesion.nombre, texto, fecha: new Date().toISOString(), estado: "approved", privada: sesion.rol === "featured" };
  notas.unshift(nueva);
  guardar(LS.notas, notas);
  $("nota").value = ""; $("chars").textContent = "0/280"; $("btn-publicar").disabled = true;
  pintar();
  if (db && !nueva.privada) db.from("notas").insert({ autor: nueva.autor, texto: nueva.texto, estado: "approved", privada: false }).select().single().then(({ data, error }) => { if (!error && data) { notas = notas.filter(n => n.id !== nueva.id); notas.unshift(data); guardar(LS.notas, notas); pintar(); cargarNotasCompartidas(); } });
});

$("mod-list").addEventListener("click", e => {
  const b = e.target.closest("button[data-a]");
  if (!b) return;
  const id = b.dataset.id, accion = b.dataset.a;
  if (accion === "deleted") { notas = notas.filter(n => n.id !== id); if (db && !String(id).startsWith("u")) db.from("notas").delete().eq("id", id).then(() => cargarNotasCompartidas()); }
  else { const n = notas.find(x => x.id === id); if (n) n.estado = accion; if (db && !String(id).startsWith("u")) db.from("notas").update({ estado: accion }).eq("id", id).then(() => cargarNotasCompartidas()); }
  guardar(LS.notas, notas);
  pintar();
});

pintar();
cargarNotasCompartidas();
if (db) setInterval(cargarNotasCompartidas, 15000);
