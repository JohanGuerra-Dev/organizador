// Organizador, widgets para Scriptable.
// En el widget, escribe en Parámetro: clases, calendario o presupuesto.
// La primera vez, abre este script dentro de Scriptable y pega tu código de conexión.
const LLAVE = "organizador-conexion";
const MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIA = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const C = { bg: "#0e0d12", ink: "#f4f2fb", mute: "#aaa6ba", line: "#34313f", lav: "#9b86ff", lime: "#b9f227", cor: "#ff5f6d", wa: "#ffab1a", cy: "#2ec8ff", ro: "#ff62c4" };
const col = (h, a = 1) => new Color(h, a);
const two = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const pd = s => { const [a, b, c] = s.split("-").map(Number); return new Date(a, b - 1, c); };
const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const wd = d => (d.getDay() + 6) % 7;
const cap = s => s[0].toUpperCase() + s.slice(1);
const hora = t => t.replace(/^0/, "");
const mins = t => +t.slice(0, 2) * 60 + +t.slice(3);
const pesos = n => (n < 0 ? "−" : "") + "$" + String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+$)/g, ".");
const dist = s => Math.round((pd(s) - pd(iso(new Date()))) / 864e5);
const cuando = s => { const n = dist(s); return n === 0 ? "Hoy" : n === 1 ? "Mañana" : n < 7 ? DIA[wd(pd(s))] : `${DIA[wd(pd(s))].slice(0, 3)} ${pd(s).getDate()} ${MES[pd(s).getMonth()].slice(0, 3)}`; };

// ---------- datos ----------
const fm = FileManager.local(), dir = fm.documentsDirectory();
const fDatos = fm.joinPath(dir, "organizador-datos.json");
function conexion() {
  if (!Keychain.contains(LLAVE)) return null;
  const m = /ORG1\.([\w-]+)/.exec(Keychain.get(LLAVE));
  if (!m) return null;
  let b = m[1].replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "=";
  const [r, t] = Data.fromBase64String(b).toRawString().split("|");
  return r && t ? { r, t } : null;
}
async function leer() {
  const n = conexion();
  if (!n) return { falta: true };
  try {
    const q = new Request(`https://api.github.com/repos/${n.r}/contents/organizador.json`);
    q.headers = { Authorization: "Bearer " + n.t, Accept: "application/vnd.github.raw+json" };
    q.timeoutInterval = 12;
    const j = await q.loadJSON(), st = q.response.statusCode;
    if (st === 401) return { mal: "La clave venció. Crea otra en GitHub y vuelve a conectar." };
    if (j && j.w) { fm.writeString(fDatos, JSON.stringify(j.w)); return j.w; }
  } catch (e) {}
  if (fm.fileExists(fDatos)) return JSON.parse(fm.readString(fDatos));
  return { mal: "No pude leer tus datos. Abre el organizador y sincroniza." };
}
async function fondo(w, d, cual) {
  const f = fm.joinPath(dir, `organizador-${cual}.jpg`);
  try {
    if (!fm.fileExists(f) && d.url) { const q = new Request(d.url.replace(/[^/]*$/, "") + `fondo-${cual}.jpg`); q.timeoutInterval = 8; const i = await q.loadImage(); if (i && q.response.statusCode === 200) fm.writeImage(f, i); }
    if (fm.fileExists(f)) { w.backgroundImage = fm.readImage(f); return; }
  } catch (e) {}
  const g = new LinearGradient(); g.colors = [col({ clases: "#2a2470", calendario: "#4a1a58", presupuesto: "#12505a" }[cual]), col(C.bg)]; g.locations = [0, 0.75]; g.startPoint = new Point(1, 0); g.endPoint = new Point(0.2, 1); w.backgroundGradient = g;
}

// ---------- piezas ----------
function tx(p, s, size, { c = C.ink, w = "semibold", o = 1, lines = 1, min = 0.75 } = {}) {
  const t = p.addText(String(s));
  t.font = { black: Font.blackSystemFont, heavy: Font.heavySystemFont, bold: Font.boldSystemFont, semibold: Font.semiboldSystemFont, medium: Font.mediumSystemFont }[w](size);
  t.textColor = col(c, o); t.lineLimit = lines; t.minimumScaleFactor = min; return t;
}
const fila = (p, sp = 0) => { const s = p.addStack(); s.layoutHorizontally(); s.centerAlignContent(); s.spacing = sp; return s; };
const caja = (p, sp = 0) => { const s = p.addStack(); s.layoutVertically(); s.spacing = sp; return s; };
function barra(p, h, c, w = 4) { const b = p.addStack(); b.size = new Size(w, h); b.backgroundColor = col(c); b.cornerRadius = w / 2; return b; }

// ---------- clases ----------
function clasesDe(d, dia) { const k = iso(dia); return (d.sems || []).filter(s => k >= s.a && k <= s.b).flatMap(s => s.cls.filter(c => c.d === wd(dia))).sort((a, b) => a.f < b.f ? -1 : 1); }
function proximo(d) {
  const now = new Date(), m = now.getHours() * 60 + now.getMinutes();
  for (let i = 0; i < 200; i++) { const q = add(now, i), L = clasesDe(d, q).filter(c => i || mins(c.t) > m); if (L.length) return { dia: q, L, i }; }
  return null;
}
function filaClase(p, c, ancha) {
  const f = fila(p, 7); barra(f, 27, c.x);
  const b = caja(f); tx(b, c.n, 13, { w: "bold" });
  tx(b, `${hora(c.f)} a ${hora(c.t)}${c.r ? `, ${c.r}` : ""}${c.p ? `, P${c.p}` : ""}${ancha && c.k !== "Cátedra" ? `, ${c.k.toLowerCase()}` : ""}`, 11, { c: C.mute, w: "medium" });
  f.addSpacer(); return f;
}
function verClases(w, d, fam) {
  const P = proximo(d);
  if (!P) { tx(w, "Clases", 15, { w: "heavy" }); w.addSpacer(); tx(w, "No hay clases a la vista", 17, { w: "heavy", lines: 2 }); tx(w, "Agrega tu horario en el organizador.", 12, { c: C.mute, w: "medium", lines: 2 }); return; }
  const c = P.L[0], now = new Date(), m = now.getHours() * 60 + now.getMinutes(), ya = P.i === 0 && mins(c.f) <= m, t = cuando(iso(P.dia));
  const falta = P.i > 6 && fam !== "small" ? `En ${P.i} días` : ya ? "Ahora" : t;
  const izq = p => { tx(p, falta, 13, { c: ya ? C.lime : C.ink, w: "bold" }); p.addSpacer(2); tx(p, hora(c.f), fam === "small" ? 38 : 40, { w: "black", c: C.lime }); p.addSpacer(); tx(p, c.n, 15, { w: "heavy", lines: 2 }); tx(p, [c.r, c.p ? `P${c.p}` : c.b && `bloque ${c.b}`].filter(Boolean).join(", ") || c.k, 12, { c: C.mute, w: "medium" }); };
  if (fam === "small") return izq(w);
  const F = fila(w, 14); F.topAlignContent(); const a = caja(F); a.size = new Size(116, fam === "large" ? 320 : 127); izq(a);
  const b = caja(F, 7), n = fam === "large" ? 9 : 4;
  if (fam === "large") tx(b, P.i > 1 ? cuando(iso(P.dia)) : t, 13, { w: "bold", c: C.mute });
  const L = P.L.slice(fam === "large" ? 0 : 1, n); L.forEach(q => filaClase(b, q, true));
  if (!L.length) { const z = add(P.dia, 1); let k = 0, s; while (k < 7 && !(s = clasesDe(d, add(z, k))).length) k++; if (s && s.length) { tx(b, cuando(iso(add(z, k))), 12, { c: C.mute, w: "bold" }); s.slice(0, 3).forEach(q => filaClase(b, q, true)); } else tx(b, "Es tu última clase del día.", 13, { c: C.mute, w: "medium", lines: 2 }); }
  else if (fam === "large") { let z = add(P.dia, 1), k = 0, s; while (k < 7 && !(s = clasesDe(d, add(z, k))).length) k++; const cab = 6 - L.length; if (s && s.length && cab > 0) { b.addSpacer(2); tx(b, cuando(iso(add(z, k))), 13, { w: "bold", c: C.mute }); s.slice(0, cab).forEach(q => filaClase(b, q, true)); } }
  F.addSpacer();
}

// ---------- calendario ----------
function mesImg(d, W, H) {
  const g = new DrawContext(); g.size = new Size(W, H); g.opaque = false; g.respectScreenScale = true;
  const now = new Date(), f = new Date(now.getFullYear(), now.getMonth(), 1), off = wd(f), n = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(), rows = Math.ceil((off + n) / 7), cw = W / 7, ch = H / (rows + 1);
  g.setTextAlignedCenter();
  ["L", "M", "M", "J", "V", "S", "D"].forEach((q, i) => { g.setFont(Font.boldSystemFont(9)); g.setTextColor(col(C.mute)); g.drawTextInRect(q, new Rect(i * cw, 1, cw, ch)); });
  for (let i = 1; i <= n; i++) {
    const p = off + i - 1, x = (p % 7) * cw, y = (Math.floor(p / 7) + 1) * ch, k = iso(new Date(now.getFullYear(), now.getMonth(), i)), hoy = i === now.getDate(), E = (d.ev || []).filter(e => e.d === k), r = Math.min(cw, ch) - 1;
    if (hoy) { g.setFillColor(col(C.lime)); g.fillEllipse(new Rect(x + (cw - r) / 2, y + (ch - r) / 2 - 1, r, r)); }
    g.setFont(hoy ? Font.heavySystemFont(11) : Font.semiboldSystemFont(11)); g.setTextColor(hoy ? col("#141a00") : col(C.ink, i < now.getDate() ? 0.45 : 1)); g.drawTextInRect(String(i), new Rect(x, y + ch / 2 - 8, cw, 14));
    if (E.length && !hoy) { g.setFillColor(col(E[0].x)); g.fillEllipse(new Rect(x + cw / 2 - 2, y + ch / 2 + 6, 4, 4)); }
  }
  return g.getImage();
}
function filaEv(p, e) { const f = fila(p, 7); barra(f, 27, e.x); const b = caja(f); tx(b, e.t, 13, { w: "bold" }); tx(b, `${cuando(e.d)}${e.h ? ` ${hora(e.h)}` : ""}${e.s ? `, ${e.s}` : ""}`, 11, { c: dist(e.d) <= 3 ? C.wa : C.mute, w: "medium" }); f.addSpacer(); }
function verCal(w, d, fam) {
  const h = iso(new Date()), E = (d.ev || []).filter(e => e.d >= h), now = new Date();
  const vacio = p => tx(p, "Sin pruebas ni entregas por ahora", 13, { c: C.mute, w: "medium", lines: 3 });
  if (fam === "small") { const f = fila(w); tx(f, cap(MES[now.getMonth()]), 13, { w: "bold", c: C.cor }); f.addSpacer(); w.addSpacer(2); tx(w, now.getDate(), 38, { w: "black" }); w.addSpacer(); if (!E.length) vacio(w); E.slice(0, 2).forEach((e, i) => { if (i) w.addSpacer(4); filaEv(w, e); }); return; }
  const mes = (p, W, H) => { tx(p, `${cap(MES[now.getMonth()])}`, 15, { w: "heavy" }); p.addSpacer(3); const i = p.addImage(mesImg(d, W, H)); i.imageSize = new Size(W, H); };
  if (fam === "large") { mes(w, 306, 178); w.addSpacer(8); if (!E.length) vacio(w); E.slice(0, 3).forEach((e, i) => { if (i) w.addSpacer(6); filaEv(w, e); }); w.addSpacer(); return; }
  const F = fila(w, 14); F.topAlignContent(); const a = caja(F); a.size = new Size(140, 127); mes(a, 140, 106);
  const b = caja(F, 7); if (!E.length) { b.addSpacer(); vacio(b); b.addSpacer(); } E.slice(0, 4).forEach(e => filaEv(b, e)); F.addSpacer();
}

// ---------- presupuesto ----------
function barraImg(r, W, H) {
  const L = [[r.fix, C.lav], [r.vr, C.cy], [r.buy, C.ro], [r.sav, C.wa], [Math.max(0, r.rest), "#4a4659"]].filter(x => x[0] > 0), T = L.reduce((a, x) => a + x[0], 0) || 1, g = new DrawContext();
  g.size = new Size(W, H); g.opaque = false; g.respectScreenScale = true; let x = 0; const util = W - 2 * (L.length - 1);
  L.forEach(([v, c]) => { const a = util * v / T, p = new Path(); p.addRoundedRect(new Rect(x, 0, Math.max(3, a), H), 3, 3); g.addPath(p); g.setFillColor(col(c)); g.fillPath(); x += a + 2; });
  return g.getImage();
}
// Ahorro: la meta dividida en 10 tramos. Lo claro es lo que se suma este mes.
function metaImg(ya, mas, t, W, H) {
  const g = new DrawContext(), n = 10, sep = 3, a = (W - sep * (n - 1)) / n; g.size = new Size(W, H); g.opaque = false; g.respectScreenScale = true;
  const pinta = (x, an, c, o) => { if (an <= 0) return; const p = new Path(), q = Math.min(4, an / 2); p.addRoundedRect(new Rect(x, 0, an, H), q, q); g.addPath(p); g.setFillColor(col(c, o)); g.fillPath(); };
  for (let i = 0; i < n; i++) { const x = i * (a + sep), en = v => Math.max(0, Math.min(1, v / t * n - i)) * a; pinta(x, a, "#4a4659", 0.75); pinta(x, en(ya + mas), C.wa, 0.45); pinta(x, en(ya), C.wa, 1); }
  return g.getImage();
}
function verAhorro(p, d, r, chico) {
  const q = (d.meta || [])[0]; if (!q) { tx(p, "Agrega una meta de ahorro en el organizador", 12, { c: C.mute, w: "bold", lines: 2 }); return; }
  const [ya, mas] = (r.ah || [])[0] || [0, 0], f = fila(p, 6); f.bottomAlignContent();
  tx(f, chico ? q.n : pesos(ya), chico ? 13 : 28, { w: chico ? "bold" : "black", c: chico ? C.ink : C.wa, min: 0.6 }); if (!chico) tx(f, "ahorrados", 13, { w: "bold" });
  f.addSpacer(); tx(f, chico ? `${pesos(ya)}${q.t ? ` de ${pesos(q.t)}` : ""}` : q.t ? `Meta ${pesos(q.t)}` : q.n, chico ? 13 : 12, { w: "bold", c: chico ? C.wa : C.mute, min: 0.6 });
  if (!q.t) return;
  p.addSpacer(6); const H = chico ? 12 : 16, i = p.addImage(metaImg(Math.max(0, ya), Math.max(0, mas), q.t, 306, H)); i.imageSize = new Size(306, H); p.addSpacer(6);
  const paso = q.t / 10, sig = Math.min(q.t, (Math.floor(Math.max(0, ya) / paso) + 1) * paso);
  tx(p, ya >= q.t ? "Llegaste a tu meta" : `Te faltan ${pesos(sig - ya)} para ${sig >= q.t ? "la meta" : `los ${pesos(sig)}`}${mas > 0 ? `. Este mes van ${pesos(mas)}` : ""}`, 12, { c: C.mute, w: "medium", min: 0.7 });
}
function verPlata(w, d, fam) {
  const k = iso(new Date()).slice(0, 7), B = d.bud || [], i0 = Math.max(0, B.findIndex(x => x.m === k)), r = B[i0], s = B[i0 + 1];
  if (!r) { tx(w, "Presupuesto", 15, { w: "heavy" }); w.addSpacer(); tx(w, "Todavía no lo armas", 17, { w: "heavy", lines: 2 }); tx(w, "Agrega tus ingresos en el organizador.", 12, { c: C.mute, w: "medium", lines: 2 }); return; }
  const nm = x => cap(MES[+x.m.slice(5) - 1]), neg = x => x.rest < 0, txt = x => neg(x) ? "te faltan" : x.oc ? "para ocio" : "libres", monto = x => pesos(Math.abs(x.rest));
  const num = (p, x, z, c) => { tx(p, nm(x), 13, { w: "bold" }); p.addSpacer(2); tx(p, monto(x), z, { w: "black", c: neg(x) ? C.cor : c, min: 0.5 }); tx(p, txt(x), 13, { w: "bold" }); };
  const lin = (p, c, n, v, mal) => { const f = fila(p, 7); if (c) barra(f, 13, c, 5); const z = fam === "medium" ? 12 : 13; tx(f, n, z, { w: "semibold", min: 0.7 }); f.addSpacer(); tx(f, v, z, { min: 0.7, w: "heavy", c: mal ? C.cor : C.ink }); };
  const topes = (p, n) => r.vs.slice(0, n).forEach(([q, t, g]) => lin(p, C.cy, q, pesos(t - g), g > t));
  const prox = p => { if (s) lin(p, "", nm(s), (neg(s) ? "faltan " : "") + monto(s), neg(s)); };
  if (fam === "small") { num(w, r, 28, C.lime); w.addSpacer(); prox(w); return; }
  if (fam === "large") {
    const F = fila(w, 12); F.topAlignContent();
    [r, s].filter(Boolean).forEach((x, i) => { const a = caja(F); a.size = new Size(147, 74); num(a, x, 31, i ? C.ink : C.lime); a.addSpacer(); });
    w.addSpacer(14);
    const cab = (a, b, c, n, sm) => { const f = fila(w, 0), q = f.addStack(); q.size = new Size(122, 17); q.centerAlignContent(); q.spacing = 7; if (c) barra(q, 13, c, 5); tx(q, n, 13, { w: "semibold" }); q.addSpacer(); [a, b].forEach(v => { const e = f.addStack(); e.size = new Size(92, 17); e.centerAlignContent(); e.addSpacer(); tx(e, v, sm ? 12 : 13, { w: sm ? "bold" : "heavy", c: sm ? C.mute : C.ink }); }); w.addSpacer(5); };
    cab(nm(r), s ? nm(s) : "", "", "", 1);
    [["Entra", "inc", C.lime], ["Fijos", "fix", C.lav], ["Variables", "vr", C.cy], ["Compras", "buy", C.ro], ["Ahorro", "sav", C.wa]].forEach(([n, q, c]) => cab(pesos(r[q]), s ? pesos(s[q]) : "", c, n));
    const hay = r.vs.length > 0;
    if (hay) { w.addSpacer(3); const f = fila(w, 12); r.vs.slice(0, 2).forEach(([q, t, g]) => { const e = f.addStack(); e.size = new Size(147, 17); e.centerAlignContent(); e.spacing = 5; barra(e, 13, C.cy, 5); tx(e, q, 11, { c: C.mute, min: 0.7 }); e.addSpacer(); tx(e, pesos(t - g), 11, { w: "bold", min: 0.7, c: g > t ? C.cor : C.ink }); }); }
    w.addSpacer(); verAhorro(w, d, r, hay);
    return;
  }
  const F = fila(w, 16); F.topAlignContent(); const a = caja(F); a.size = new Size(124, 127); num(a, r, 27, C.lime); a.addSpacer(); if (r.fix + r.vr + r.buy + r.sav + Math.max(0, r.rest) > 0) { const im = a.addImage(barraImg(r, 124, 12)); im.imageSize = new Size(124, 12); }
  const b = caja(F, 6); b.size = new Size(166, 0); if (s) { tx(b, "El próximo mes", 12, { c: C.mute, w: "bold" }); prox(b); }
  if (r.vs.length) { tx(b, "Te queda para", 12, { c: C.mute, w: "bold" }); topes(b, 3); } else [["Fijos", "fix", C.lav], ["Compras", "buy", C.ro], ["Ahorro", "sav", C.wa]].forEach(([n, q, c]) => lin(b, c, n, pesos(r[q])));
}

// ---------- pantalla de bloqueo ----------
function verBloqueo(w, d, cual, fam) {
  const T = (s, z, o) => { const t = w.addText(s); t.font = z; t.lineLimit = 1; t.minimumScaleFactor = 0.7; if (o) t.textOpacity = o; };
  let a = "Organizador", b = "", c = "";
  if (cual === "presupuesto") { const k = iso(new Date()).slice(0, 7), r = (d.bud || []).find(x => x.m >= k); if (r) { a = pesos(Math.abs(r.rest)); b = r.rest < 0 ? "te faltan" : r.oc ? "para ocio" : "te quedan libres"; c = cap(MES[+r.m.slice(5) - 1]); } }
  else if (cual === "calendario") { const e = (d.ev || []).find(x => x.d >= iso(new Date())); if (e) { a = e.t; b = cuando(e.d) + (e.h ? `, ${hora(e.h)}` : ""); c = e.s; } else a = "Sin pruebas"; }
  else { const P = proximo(d); if (P) { const q = P.L[0]; a = q.n; b = `${cuando(iso(P.dia))}, ${hora(q.f)}`; c = q.r; } else a = "Sin clases"; }
  if (fam === "accessoryInline") return T([a, b].filter(Boolean).join(", "), Font.systemFont(13));
  T(a, Font.boldSystemFont(15)); if (b) T(b, Font.semiboldSystemFont(13)); if (c) T(c, Font.systemFont(13), 0.7);
}

async function armar(cual, fam) {
  const w = new ListWidget(), d = await leer(), bloqueo = String(fam).startsWith("accessory");
  if (!bloqueo) { w.backgroundColor = col(C.bg); w.setPadding(15, 16, 15, 16); await fondo(w, d, cual); }
  if (d.falta || d.mal) { tx(w, d.falta ? "Falta conectar" : "Revisa la conexión", 15, { w: "heavy", lines: 2 }); if (!bloqueo) { w.addSpacer(4); tx(w, d.mal || "Abre Scriptable, toca este script y pega tu código.", 12, { c: C.mute, w: "medium", lines: 5 }); } return w; }
  if (bloqueo) verBloqueo(w, d, cual, fam); else ({ clases: verClases, calendario: verCal, presupuesto: verPlata })[cual](w, d, fam);
  if (d.url) w.url = d.url + { clases: "#horario", calendario: "#inicio", presupuesto: "#plata" }[cual];
  w.refreshAfterDate = new Date(Date.now() + 15 * 60e3);
  return w;
}
const pide = String(args.widgetParameter || "clases").toLowerCase().trim(), cual = /^(pre|pla|din)/.test(pide) ? "presupuesto" : /^cal/.test(pide) ? "calendario" : "clases";
if (config.runsInWidget || config.runsInAccessoryWidget) Script.setWidget(await armar(cual, config.widgetFamily));
else {
  if (!conexion()) {
    const a = new Alert(); a.title = "Conectar el organizador"; a.message = "Pega el código de conexión que copiaste en Ajustes. Empieza con ORG1."; a.addSecureTextField("ORG1.…", /ORG1\./.test(Pasteboard.paste() || "") ? Pasteboard.paste() : ""); a.addAction("Conectar"); a.addCancelAction("Cancelar");
    if (await a.present() === 0) { Keychain.set(LLAVE, a.textFieldValue(0).trim()); if (!conexion()) { Keychain.remove(LLAVE); const e = new Alert(); e.title = "Ese código no sirve"; e.message = "Cópialo de nuevo desde Ajustes, Copiar código de conexión."; e.addAction("Entendido"); await e.present(); } }
  }
  if (conexion()) {
    const a = new Alert(); a.title = "Organizador"; a.message = "Elige qué ver. Para tenerlo en la pantalla de inicio, agrega un widget de Scriptable y escribe ese nombre en Parámetro."; ["Clases", "Calendario", "Presupuesto"].forEach(x => a.addAction(x)); a.addDestructiveAction("Cambiar código de conexión"); a.addCancelAction("Cerrar");
    const i = await a.presentSheet();
    if (i >= 0 && i < 3) await (await armar(["clases", "calendario", "presupuesto"][i], "large")).presentLarge();
    if (i === 3) { Keychain.remove(LLAVE); const e = new Alert(); e.title = "Código borrado"; e.message = "Ejecuta el script otra vez para pegar el nuevo."; e.addAction("Listo"); await e.present(); }
  }
}
Script.complete();
