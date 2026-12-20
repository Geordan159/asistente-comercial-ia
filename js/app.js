/* FríoGestor · Prototipo de automatización comercial (A/C Perú)
   Todo corre en el navegador. Datos 100 % ficticios en localStorage.
   Nada se envía a WhatsApp ni a ningún servicio externo. */
(function () {
  'use strict';
  const C = window.Calc;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => C.todayISO();
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const FAST = /[?&]fast\b/.test(location.search); // sin demoras de "escribiendo…" (pruebas)

  /* =====================  ESTADO + PERSISTENCIA  ===================== */
  const KEY = 'friogestor_demo_v1';
  let S = load();

  function load() {
    try {
      const j = localStorage.getItem(KEY);
      if (j) { const o = JSON.parse(j); if (o && o.v === 1 && Array.isArray(o.clients)) return o; }
    } catch (e) { /* sin almacenamiento: se usa memoria */ }
    return seed();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignorar */ } }
  function nid(kind) { S.seq[kind] = (S.seq[kind] || 0) + 1; return kind + S.seq[kind]; }
  function qNumber() { S.seq.qn = (S.seq.qn || 0) + 1; return 'COT-' + today().slice(0, 4) + '-' + String(S.seq.qn).padStart(4, '0'); }

  function seed() {
    const t = today(), d = (n) => C.addDays(t, n);
    const o = {
      v: 1,
      seq: { c: 8, r: 8, q: 7, a: 5, s: 8, qn: 7 },
      settings: { empresa: 'Climatización Demo S.A.C. (ficticia)', igv: 18, tecnicos: ['Técnico A', 'Técnico B', 'Técnico C'] },
      services: [
        { id: 's1', nombre: 'Instalación split 9 000–12 000 BTU', precio: 450, unidad: 'equipo', activo: true },
        { id: 's2', nombre: 'Instalación split 18 000–24 000 BTU', precio: 650, unidad: 'equipo', activo: true },
        { id: 's3', nombre: 'Mantenimiento preventivo split', precio: 120, unidad: 'equipo', activo: true },
        { id: 's4', nombre: 'Visita técnica y diagnóstico', precio: 90, unidad: 'visita', activo: true },
        { id: 's5', nombre: 'Recarga de gas R410A', precio: 220, unidad: 'equipo', activo: true },
        { id: 's6', nombre: 'Limpieza profunda (lavado químico)', precio: 180, unidad: 'equipo', activo: true },
        { id: 's7', nombre: 'Reparación de tarjeta electrónica', precio: 280, unidad: 'equipo', activo: true },
        { id: 's8', nombre: 'Desinstalación y reinstalación', precio: 300, unidad: 'equipo', activo: true },
      ],
      clients: [
        { id: 'c1', nombre: 'Ana Torres Ruiz', telefono: '900000101', distrito: 'Miraflores', notas: 'Departamento, 2 equipos split.' },
        { id: 'c2', nombre: 'Carlos Mendoza Díaz', telefono: '900000102', distrito: 'San Isidro', notas: '' },
        { id: 'c3', nombre: 'Restaurante La Brisa (ficticio)', telefono: '900000103', distrito: 'Santiago de Surco', notas: 'Contacto: Lucía. Atender antes de las 11:00.' },
        { id: 'c4', nombre: 'Clínica Dental Sonrisa (ficticia)', telefono: '900000104', distrito: 'San Borja', notas: 'Requiere factura.' },
        { id: 'c5', nombre: 'Jorge Salazar Peña', telefono: '900000105', distrito: 'La Molina', notas: '' },
        { id: 'c6', nombre: 'Rosa Quispe Huamán', telefono: '900000106', distrito: 'Jesús María', notas: '' },
        { id: 'c7', nombre: 'Oficinas Andina S.A.C. (ficticia)', telefono: '900000107', distrito: 'Lince', notas: '6 equipos de piso-techo.' },
        { id: 'c8', nombre: 'Mario Vega Rojas', telefono: '900000108', distrito: 'Barranco', notas: '' },
      ],
      requests: [
        { id: 'r1', clientId: 'c1', servicio: 'Instalación split 9 000–12 000 BTU', estado: 'cotizada', fecha: d(-5), origen: 'WhatsApp (simulado)', detalle: '2 equipos · Miraflores' },
        { id: 'r2', clientId: 'c3', servicio: 'Limpieza profunda (lavado químico)', estado: 'cotizada', fecha: d(-2), origen: 'Llamada', detalle: '4 equipos en salón' },
        { id: 'r3', clientId: 'c4', servicio: 'Recarga de gas R410A', estado: 'cotizada', fecha: d(-8), origen: 'WhatsApp (simulado)', detalle: 'Equipo de 24 000 BTU' },
        { id: 'r4', clientId: 'c2', servicio: 'Mantenimiento preventivo split', estado: 'agendada', fecha: d(-12), origen: 'Referido', detalle: '3 equipos' },
        { id: 'r5', clientId: 'c5', servicio: 'Instalación split 9 000–12 000 BTU', estado: 'agendada', fecha: d(-4), origen: 'WhatsApp (simulado)', detalle: '1 equipo' },
        { id: 'r6', clientId: 'c6', servicio: 'Visita técnica y diagnóstico', estado: 'nueva', fecha: d(0), origen: 'WhatsApp (simulado)', detalle: 'No enfría bien' },
        { id: 'r7', clientId: 'c8', servicio: 'Reparación de tarjeta electrónica', estado: 'nueva', fecha: d(-1), origen: 'Instagram', detalle: 'Display apagado' },
        { id: 'r8', clientId: 'c7', servicio: 'Desinstalación y reinstalación', estado: 'cerrada', fecha: d(-6), origen: 'Llamada', detalle: 'Mudanza de oficina' },
      ],
      quotes: [
        { id: 'q1', numero: 'COT-' + t.slice(0, 4) + '-0001', clientId: 'c1', items: [{ svcId: 's1', nombre: 'Instalación split 9 000–12 000 BTU', precio: 450, qty: 2 }], desc: 0, igv: true, igvPct: 18, validez: 7, notas: '', estado: 'enviada', creada: d(-5), enviadaEl: d(-5), decididaEl: null, seguimientos: [] },
        { id: 'q2', numero: 'COT-' + t.slice(0, 4) + '-0002', clientId: 'c3', items: [{ svcId: 's6', nombre: 'Limpieza profunda (lavado químico)', precio: 180, qty: 4 }, { svcId: 's3', nombre: 'Mantenimiento preventivo split', precio: 120, qty: 4 }], desc: 5, igv: true, igvPct: 18, validez: 10, notas: 'Trabajo fuera de horario de atención.', estado: 'enviada', creada: d(-2), enviadaEl: d(-2), decididaEl: null, seguimientos: [] },
        { id: 'q3', numero: 'COT-' + t.slice(0, 4) + '-0003', clientId: 'c4', items: [{ svcId: 's5', nombre: 'Recarga de gas R410A', precio: 220, qty: 1 }, { svcId: 's4', nombre: 'Visita técnica y diagnóstico', precio: 90, qty: 1 }], desc: 0, igv: true, igvPct: 18, validez: 7, notas: '', estado: 'enviada', creada: d(-8), enviadaEl: d(-8), decididaEl: null, seguimientos: [{ fecha: d(-5), tipo: 'Recordatorio por WhatsApp (simulado)' }] },
        { id: 'q4', numero: 'COT-' + t.slice(0, 4) + '-0004', clientId: 'c2', items: [{ svcId: 's3', nombre: 'Mantenimiento preventivo split', precio: 120, qty: 3 }], desc: 0, igv: false, igvPct: 18, validez: 7, notas: '', estado: 'aprobada', creada: d(-12), enviadaEl: d(-12), decididaEl: d(-9), seguimientos: [] },
        { id: 'q5', numero: 'COT-' + t.slice(0, 4) + '-0005', clientId: 'c5', items: [{ svcId: 's1', nombre: 'Instalación split 9 000–12 000 BTU', precio: 450, qty: 1 }], desc: 0, igv: true, igvPct: 18, validez: 7, notas: '', estado: 'aprobada', creada: d(-4), enviadaEl: d(-4), decididaEl: d(-2), seguimientos: [] },
        { id: 'q6', numero: 'COT-' + t.slice(0, 4) + '-0006', clientId: 'c7', items: [{ svcId: 's8', nombre: 'Desinstalación y reinstalación', precio: 300, qty: 6 }], desc: 10, igv: true, igvPct: 18, validez: 15, notas: '', estado: 'rechazada', creada: d(-6), enviadaEl: d(-6), decididaEl: d(-3), seguimientos: [] },
        { id: 'q7', numero: 'COT-' + t.slice(0, 4) + '-0007', clientId: 'c6', items: [{ svcId: 's4', nombre: 'Visita técnica y diagnóstico', precio: 90, qty: 1 }], desc: 0, igv: true, igvPct: 18, validez: 7, notas: '', estado: 'borrador', creada: d(0), enviadaEl: null, decididaEl: null, seguimientos: [] },
      ],
      appointments: [
        { id: 'a1', clientId: 'c2', servicio: 'Mantenimiento preventivo split', fecha: d(0), hora: '09:00', tecnico: 'Técnico A', notas: '3 equipos', estado: 'programado' },
        { id: 'a2', clientId: 'c5', servicio: 'Instalación split 9 000–12 000 BTU', fecha: d(0), hora: '14:00', tecnico: 'Técnico B', notas: 'Llevar soporte y tubería de cobre.', estado: 'programado' },
        { id: 'a3', clientId: 'c3', servicio: 'Limpieza profunda (lavado químico)', fecha: d(1), hora: '08:00', tecnico: 'Técnico A', notas: 'Antes de las 11:00', estado: 'programado' },
        { id: 'a4', clientId: 'c6', servicio: 'Visita técnica y diagnóstico', fecha: d(2), hora: '10:00', tecnico: 'Técnico C', notas: '', estado: 'programado' },
        { id: 'a5', clientId: 'c7', servicio: 'Desinstalación y reinstalación', fecha: d(-1), hora: '15:00', tecnico: 'Técnico B', notas: '', estado: 'completado' },
      ],
    };
    return o;
  }

  /* =====================  UTILIDADES DE DATOS  ===================== */
  const client = (id) => S.clients.find((c) => c.id === id);
  const service = (id) => S.services.find((s) => s.id === id);
  const quote = (id) => S.quotes.find((q) => q.id === id);
  const igvOf = (q) => (q.igvPct != null ? q.igvPct : S.settings.igv);
  const qTot = (q) => C.totals(q.items, q.desc, q.igv, igvOf(q));
  const cname = (id) => (client(id) ? client(id).nombre : '(cliente eliminado)');
  const lastContact = (q) => (q.seguimientos.length ? q.seguimientos[q.seguimientos.length - 1].fecha : q.enviadaEl);
  const daysWaiting = (q) => (q.enviadaEl ? C.daysBetween(lastContact(q), today()) : 0);
  const needsFollow = (q) => q.estado === 'enviada' && daysWaiting(q) >= 3;
  const expired = (q) => q.estado === 'enviada' && q.enviadaEl && C.daysBetween(q.enviadaEl, today()) > q.validez;
  const followList = () => S.quotes.filter(needsFollow).sort((a, b) => daysWaiting(b) - daysWaiting(a));
  const activeServices = () => S.services.filter((s) => s.activo);
  const sum = (a) => C.r2(a.reduce((x, y) => x + y, 0));

  function upsertClient({ nombre, telefono, distrito, notas }) {
    let c = S.clients.find((x) => x.telefono === telefono);
    if (c) { if (distrito) c.distrito = distrito; return c; }
    c = { id: nid('c'), nombre, telefono, distrito: distrito || '', notas: notas || '' };
    S.clients.push(c);
    return c;
  }
  function techFree(fecha, hora, ignoreId) {
    const busy = S.appointments.filter((a) => a.fecha === fecha && a.hora === hora && a.estado !== 'cancelado' && a.id !== ignoreId).map((a) => a.tecnico);
    return S.settings.tecnicos.find((t) => !busy.includes(t)) || null;
  }

  /* =====================  UI BASE  ===================== */
  const ui = { view: 'panel', cTab: 'clientes', cQ: '', qFilter: 'pendientes', aFilter: 'proximas' };
  const TITLES = { panel: 'Panel', chat: 'Simulador WhatsApp', clientes: 'Clientes y solicitudes', cotizaciones: 'Cotizaciones', agenda: 'Agenda técnica', ajustes: 'Servicios y precios' };
  const ICONS = {
    panel: '<path d="M4 13h7V4H4zM13 20h7v-9h-7zM13 9h7V4h-7zM4 20h7v-5H4z"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    clientes: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14a6 6 0 0 1 3.5 5.5"/>',
    cotizaciones: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
    agenda: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    ajustes: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  };
  const TAB_LABEL = { panel: 'Panel', chat: 'WhatsApp', clientes: 'Clientes', cotizaciones: 'Cotizar', agenda: 'Agenda', ajustes: 'Precios' };

  function renderTabbar() {
    const n = followList().length;
    $('#tabbar').innerHTML = Object.keys(TAB_LABEL).map((v) =>
      `<button class="tab" data-act="nav" data-view="${v}" ${ui.view === v ? 'aria-current="page"' : ''}>
        <svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[v]}</svg><span>${TAB_LABEL[v]}</span>
        ${v === 'cotizaciones' && n ? `<span class="dot" aria-label="${n} por seguir">${n}</span>` : ''}
      </button>`).join('');
  }

  function go(view) {
    ui.view = view;
    render();
    window.scrollTo(0, 0);
  }

  function render() {
    $('#vista-titulo').textContent = TITLES[ui.view];
    renderTabbar();
    const app = $('#app');
    const v = { panel: vPanel, chat: vChat, clientes: vClientes, cotizaciones: vCotizaciones, agenda: vAgenda, ajustes: vAjustes }[ui.view];
    app.innerHTML = v();
    if (ui.view === 'chat') chatMount();
  }

  function toast(msg, bad) {
    const t = $('#toast');
    t.textContent = msg; t.className = 'toast' + (bad ? ' bad' : ''); t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 2600);
  }
  let sheetClose = null;
  function openSheet(title, html, onClose) {
    $('#sheet-title').textContent = title;
    $('#sheet-body').innerHTML = html;
    $('#sheet').hidden = false;
    sheetClose = onClose || null;
    $('#sheet-body').scrollTop = 0;
  }
  function closeSheet() { $('#sheet').hidden = true; $('#sheet-body').innerHTML = ''; const f = sheetClose; sheetClose = null; if (f) f(); }
  const sheetOpen = () => !$('#sheet').hidden;
  const refresh = () => { save(); render(); };

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); toast('Texto copiado. Pégalo donde quieras (no se envió nada).'); return; } catch (e) { /* fallback */ }
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta);
    ta.select(); ta.setSelectionRange(0, 99999);
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* nada */ }
    ta.remove();
    toast(ok ? 'Texto copiado. Pégalo donde quieras (no se envió nada).' : 'No se pudo copiar automáticamente.', !ok);
  }

  const chipEstadoReq = { nueva: ['Nueva', 'teal'], cotizada: ['Cotizada', ''], agendada: ['Agendada', 'ok'], cerrada: ['Cerrada', ''] };
  const chipEstadoQ = { borrador: ['Borrador', ''], enviada: ['Pendiente', 'warn'], aprobada: ['Aprobada', 'ok'], rechazada: ['Rechazada', 'bad'] };
  const chip = (map, k) => `<span class="chip ${map[k][1]}">${map[k][0]}</span>`;
  const simTag = '<span class="sim-tag">SIMULADO</span>';

  /* =====================  PANEL  ===================== */
  function vPanel() {
    const t = today(), month = t.slice(0, 7);
    const reqMes = S.requests.filter((r) => r.fecha.startsWith(month)).length;
    const pend = S.quotes.filter((q) => q.estado === 'enviada');
    const pendMonto = sum(pend.map((q) => qTot(q).total));
    const aprMes = S.quotes.filter((q) => q.estado === 'aprobada' && (q.decididaEl || '').startsWith(month));
    const aprMonto = sum(aprMes.map((q) => qTot(q).total));
    const decididas = S.quotes.filter((q) => q.estado === 'aprobada' || q.estado === 'rechazada');
    const tasa = decididas.length ? Math.round((decididas.filter((q) => q.estado === 'aprobada').length / decididas.length) * 100) : 0;
    const proximas = S.appointments.filter((a) => a.estado === 'programado' && a.fecha >= t).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
    const hoy = proximas.filter((a) => a.fecha === t).length;

    const days = [];
    for (let i = 6; i >= 0; i--) days.push(C.addDays(t, -i));
    const counts = days.map((d) => S.requests.filter((r) => r.fecha === d).length);
    const max = Math.max(1, ...counts);
    const seguir = followList();

    return `<div class="stack">
      <div class="kpis">
        <div class="kpi accent"><div class="v">${reqMes}</div><div class="l">Solicitudes este mes</div><div class="sub">${S.requests.filter((r) => r.estado === 'nueva').length} sin atender</div></div>
        <div class="kpi"><div class="v">${pend.length}</div><div class="l">Cotizaciones pendientes</div><div class="sub">${C.money(pendMonto)}</div></div>
        <div class="kpi"><div class="v">${C.money(aprMonto)}</div><div class="l">Aprobado este mes</div><div class="sub">${aprMes.length} cotización(es)</div></div>
        <div class="kpi"><div class="v">${tasa}%</div><div class="l">Tasa de cierre</div><div class="sub">${hoy} servicio(s) hoy</div></div>
      </div>

      <div class="btn-row">
        <button class="btn teal" data-act="quote-new">＋ Nueva cotización</button>
        <button class="btn" data-act="nav" data-view="chat">💬 Probar simulador</button>
        <button class="btn ghost" data-act="appt-new">📅 Agendar servicio</button>
      </div>

      <div class="card"><h3>Solicitudes de los últimos 7 días</h3>
        <div class="bars" role="img" aria-label="Gráfico de solicitudes por día">${days.map((d, i) =>
          `<div class="bar ${i === 6 ? 'today' : ''}"><b>${counts[i]}</b><i style="height:${Math.round((counts[i] / max) * 70) + 3}px"></i><span>${C.fmtDate(d).split(' ')[0]}</span></div>`).join('')}</div>
      </div>

      <div class="section-title"><h2>Requieren seguimiento</h2><button class="btn small ghost" data-act="nav" data-view="cotizaciones">Ver todas</button></div>
      ${seguir.length ? `<div class="list">${seguir.slice(0, 3).map(quoteItem).join('')}</div>` : '<div class="card empty">Todo al día: ninguna cotización lleva 3 días o más sin respuesta.</div>'}

      <div class="section-title"><h2>Próximos servicios</h2><button class="btn small ghost" data-act="nav" data-view="agenda">Ver agenda</button></div>
      ${proximas.length ? `<div class="list">${proximas.slice(0, 3).map(apptItem).join('')}</div>` : '<div class="card empty">No hay servicios programados.</div>'}
    </div>`;
  }

  /* =====================  SIMULADOR WHATSAPP  ===================== */
  const chat = { msgs: [], quick: [], step: 'menu', d: {}, chain: Promise.resolve(), typing: false, started: false };
  const hhmm = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

  function vChat() {
    return `<div class="stack">
      <div class="sim-banner" role="note"><span>⚠️</span><span><b>Simulación.</b> Este chat no está conectado a WhatsApp ni a ninguna API: las respuestas las genera un guion local y los registros se guardan solo en este navegador. ${simTag}</span></div>
      <div class="chat">
        <div class="chat-head"><div class="av">❄</div><div><b>Asistente de Climatización Demo</b><small>respuesta automática · simulado</small></div>
          <span class="grow"></span><button class="btn small ghost" data-act="chat-reset" aria-label="Reiniciar conversación">Reiniciar</button></div>
        <div class="msgs" id="msgs" aria-live="polite"></div>
        <div class="quick" id="quick"></div>
        <form class="chat-input" data-form="chat" autocomplete="off">
          <input type="text" id="chat-text" placeholder="Escribe un mensaje…" aria-label="Mensaje" enterkeyhint="send">
          <button class="btn teal" type="submit">Enviar</button>
        </form>
      </div></div>`;
  }
  function chatMount() {
    const box = $('#msgs');
    box.innerHTML = chat.msgs.map(msgHtml).join('');
    if (chat.typing) box.insertAdjacentHTML('beforeend', '<div class="msg bot typing" id="typing">● ● ●</div>');
    box.scrollTop = box.scrollHeight;
    drawQuick();
    if (!chat.started) { chat.started = true; showMenu(true); }
  }
  const msgHtml = (m) => `<div class="msg ${m.who}">${esc(m.text)}<time>${esc(m.time)}</time></div>`;
  function drawQuick() {
    const q = $('#quick'); if (!q) return;
    q.innerHTML = chat.quick.map((b) => `<button type="button" data-act="chat-quick" data-value="${esc(b.value)}" data-label="${esc(b.label)}">${esc(b.label)}</button>`).join('');
    q.hidden = !chat.quick.length;
  }
  function pushMsg(who, text) {
    const m = { who, text, time: hhmm() }; chat.msgs.push(m);
    const box = $('#msgs');
    if (box && ui.view === 'chat') { const ty = $('#typing'); if (ty) ty.remove(); box.insertAdjacentHTML('beforeend', msgHtml(m)); box.scrollTop = box.scrollHeight; }
  }
  /** El bot responde con 1+ mensajes, simulando que "escribe". */
  function say(texts, quick) {
    chat.quick = []; drawQuick();
    chat.chain = chat.chain.then(async () => {
      for (const t of [].concat(texts)) {
        chat.typing = true;
        const box = $('#msgs');
        if (box && ui.view === 'chat' && !$('#typing')) { box.insertAdjacentHTML('beforeend', '<div class="msg bot typing" id="typing">● ● ●</div>'); box.scrollTop = box.scrollHeight; }
        if (!FAST) await wait(550);
        chat.typing = false;
        pushMsg('bot', t);
      }
      chat.quick = quick || []; drawQuick();
    });
    return chat.chain;
  }
  const menuQuick = () => [
    { label: '💲 Cotizar un servicio', value: 'cotizar' }, { label: '📅 Agendar visita técnica', value: 'visita' },
    { label: '📋 Ver precios', value: 'precios' }, { label: '🙋 Hablar con un asesor', value: 'asesor' },
  ];
  function showMenu(first) {
    chat.step = 'menu'; chat.d = {};
    say(first ? ['¡Hola! 👋 Soy el asistente virtual de Climatización Demo. Instalamos, mantenemos y reparamos aire acondicionado en Lima.\n(Conversación simulada: no es un WhatsApp real.)', '¿En qué te puedo ayudar?'] : ['¿En qué más te puedo ayudar?'], menuQuick());
  }
  function svcQuick() { return activeServices().map((s) => ({ label: s.nombre, value: 'svc:' + s.id })).concat([{ label: '↩ Menú', value: 'menu' }]); }
  function userSend(text, value) {
    const t = String(text).trim(); if (!t) return;
    pushMsg('me', t);
    chat.quick = []; drawQuick();
    chat.chain.then(() => handle(t, value)); // handle() encola sus respuestas con say()
  }

  function previewLines() {
    const d = chat.d, s = service(d.svc);
    const items = [{ nombre: s.nombre, precio: s.precio, qty: d.qty }];
    return { s, items, tot: C.totals(items, 0, true, S.settings.igv) };
  }

  async function handle(text, value) {
    const t = C.norm(text);
    if (value === 'menu' || /^(menu|inicio|cancelar|salir|volver)$/.test(t)) { chat.d = {}; return showMenu(false); }
    const d = chat.d;
    switch (chat.step) {
      case 'menu': {
        if (value === 'cotizar' || /cotiz|presupuest/.test(t)) { chat.d = { mode: 'cotizar' }; chat.step = 'servicio'; return say('Perfecto. ¿Qué servicio necesitas?', svcQuick()); }
        if (value === 'precios' || /precio|tarifa|cuanto|costo/.test(t)) {
          return say(['Estos son nuestros precios referenciales (no incluyen IGV):\n' + activeServices().map((s) => '• ' + s.nombre + ': ' + C.money(s.precio) + ' / ' + s.unidad).join('\n')], menuQuick());
        }
        if (value === 'visita' || /agend|visita|cita|reserv/.test(t)) {
          const s = activeServices().find((x) => /diagn/i.test(x.nombre)) || activeServices()[0];
          if (!s) return say('Por ahora no hay servicios disponibles. Un asesor te contactará.', menuQuick());
          chat.d = { mode: 'visita', svc: s.id, qty: 1 }; chat.step = 'distrito';
          return say(['Con gusto agendamos una visita técnica de diagnóstico (' + C.money(s.precio) + ').', '¿En qué distrito está el equipo?'], distQuick());
        }
        if (value === 'asesor' || /asesor|persona|humano|llamar|hablar/.test(t)) {
          chat.step = 'asesor-nombre'; chat.d = { mode: 'asesor' };
          return say('Claro, un asesor te contactará. ¿Cuál es tu nombre?');
        }
        const m = C.matchService(text, S.services);
        if (m) { chat.d = { mode: 'cotizar', svc: m.id }; return askQty(); }
        return say('No estoy seguro de haber entendido 🤔. Elige una opción:', menuQuick());
      }
      case 'servicio': {
        const m = value && value.startsWith('svc:') ? service(value.slice(4)) : C.matchService(text, S.services);
        if (!m || !m.activo) return say('No encontré ese servicio. Elige uno de la lista:', svcQuick());
        d.svc = m.id; return askQty();
      }
      case 'cantidad': {
        const n = value && value.startsWith('q:') ? parseInt(value.slice(2), 10) : C.parseQty(text);
        if (!n) return say('Dime un número de equipos (por ejemplo: 2).', qtyQuick());
        d.qty = n; chat.step = 'distrito';
        return say('¿En qué distrito está el servicio?', distQuick());
      }
      case 'distrito': {
        const v = value && value.startsWith('d:') ? value.slice(2) : text.trim();
        if (v.length < 3) return say('Escribe el nombre del distrito, por favor.', distQuick());
        d.distrito = v; chat.step = 'nombre';
        return say('Anotado: ' + v + '. ¿Cuál es tu nombre?');
      }
      case 'nombre': case 'asesor-nombre': {
        if (text.trim().length < 2) return say('¿Me indicas tu nombre?');
        d.nombre = text.trim().slice(0, 60);
        chat.step = chat.step === 'nombre' ? 'telefono' : 'asesor-tel';
        return say('Gracias, ' + d.nombre.split(' ')[0] + '. ¿A qué número de celular te escribimos? (9 dígitos)');
      }
      case 'telefono': case 'asesor-tel': {
        const p = C.normPhone(text);
        if (!p) return say('Ese número no parece válido. Debe tener 9 dígitos y empezar con 9 (ej.: 987 654 321).');
        d.telefono = p;
        if (chat.step === 'asesor-tel') return finishAsesor();
        chat.step = 'confirmar';
        const { s, tot } = previewLines();
        return say(['Resumen de tu solicitud:\n• Servicio: ' + s.nombre + '\n• Cantidad: ' + d.qty + '\n• Distrito: ' + d.distrito + '\n• Cliente: ' + d.nombre + ' (' + C.fmtPhone(p) + ')\n' +
          (d.mode === 'cotizar' ? '• Total estimado: ' + C.money(tot.total) + ' (IGV incluido)' : '• Costo de la visita: ' + C.money(tot.total) + ' (IGV incluido)'), '¿Confirmas?'],
        [{ label: '✅ Sí, confirmar', value: 'ok' }, { label: '✖ Cancelar', value: 'menu' }]);
      }
      case 'confirmar': {
        if (value === 'ok' || /^(si|sí|ok|confirm|claro|dale)/.test(t)) return confirmRequest();
        return say('¿Confirmas la solicitud?', [{ label: '✅ Sí, confirmar', value: 'ok' }, { label: '✖ Cancelar', value: 'menu' }]);
      }
      case 'post': {
        if (value === 'agendar' || /agend|si|sí|visita/.test(t)) return askDay();
        return showMenu(false);
      }
      case 'dia': {
        if (value && value.startsWith('day:')) { d.dia = value.slice(4); return askHour(); }
        return askDay('Elige uno de los días disponibles:');
      }
      case 'hora': {
        if (value && value.startsWith('hr:')) return bookAppointment(value.slice(3));
        return askHour('Elige uno de los horarios:');
      }
      default: return showMenu(false);
    }
  }
  const qtyQuick = () => [1, 2, 3, 4].map((n) => ({ label: String(n), value: 'q:' + n })).concat([{ label: '↩ Menú', value: 'menu' }]);
  const distQuick = () => ['Miraflores', 'San Isidro', 'Santiago de Surco', 'La Molina', 'San Borja'].map((x) => ({ label: x, value: 'd:' + x })).concat([{ label: '↩ Menú', value: 'menu' }]);
  function askQty() { chat.step = 'cantidad'; return say('¿Cuántos equipos son?', qtyQuick()); }
  function askDay(prefix) {
    chat.step = 'dia';
    const days = [1, 2, 3, 4, 5].map((n) => C.addDays(today(), n)).filter((iso) => new Date(iso + 'T12:00:00').getDay() !== 0);
    return say(prefix || '¿Qué día prefieres para la visita?', days.map((iso) => ({ label: C.fmtDate(iso), value: 'day:' + iso })).concat([{ label: '↩ Menú', value: 'menu' }]));
  }
  const HOURS = ['08:00', '10:00', '12:00', '14:00', '16:00'];
  function askHour(prefix) {
    chat.step = 'hora';
    const libres = HOURS.filter((h) => techFree(chat.d.dia, h));
    if (!libres.length) { chat.step = 'dia'; return say('Ese día ya no tiene horarios libres. Elige otro día:', [1, 2, 3, 4, 5, 6].map((n) => C.addDays(today(), n)).filter((i) => i !== chat.d.dia).map((iso) => ({ label: C.fmtDate(iso), value: 'day:' + iso }))); }
    return say(prefix || 'Horarios disponibles para el ' + C.fmtDate(chat.d.dia) + ':', libres.map((h) => ({ label: h, value: 'hr:' + h })).concat([{ label: '↩ Menú', value: 'menu' }]));
  }
  function confirmRequest() {
    const d = chat.d, { s, items } = previewLines();
    const cl = upsertClient({ nombre: d.nombre, telefono: d.telefono, distrito: d.distrito });
    d.clientId = cl.id;
    const req = { id: nid('r'), clientId: cl.id, servicio: s.nombre, estado: d.mode === 'cotizar' ? 'cotizada' : 'nueva', fecha: today(), origen: 'WhatsApp (simulado)', detalle: d.qty + ' equipo(s) · ' + d.distrito };
    S.requests.push(req); d.reqId = req.id;
    let msg;
    if (d.mode === 'cotizar') {
      const q = { id: nid('q'), numero: qNumber(), clientId: cl.id, items: items.map((i) => Object.assign({ svcId: s.id }, i)), desc: 0, igv: true, igvPct: S.settings.igv, validez: 7, notas: 'Generada por el asistente (simulado).', estado: 'enviada', creada: today(), enviadaEl: today(), decididaEl: null, seguimientos: [] };
      S.quotes.push(q);
      msg = '¡Listo! Registré tu solicitud y generé la cotización ' + q.numero + ' por ' + C.money(qTot(q).total) + '.\n(Envío simulado: la cotización quedó guardada en la plataforma como "pendiente").';
    } else msg = '¡Listo! Registré tu solicitud de visita técnica.';
    save(); renderTabbar();
    if (d.mode === 'visita') { return say([msg]).then(() => askDay()); }
    chat.step = 'post';
    return say([msg, '¿Quieres agendar una visita técnica para confirmar el trabajo?'], [{ label: '📅 Sí, agendar', value: 'agendar' }, { label: 'No, gracias', value: 'menu' }]);
  }
  function bookAppointment(hora) {
    const d = chat.d, tec = techFree(d.dia, hora);
    if (!tec) return askHour('Ese horario se ocupó. Elige otro:');
    const s = service(d.svc);
    S.appointments.push({ id: nid('a'), clientId: d.clientId, servicio: s.nombre, fecha: d.dia, hora, tecnico: tec, notas: 'Agendado por el asistente (simulado). ' + d.distrito, estado: 'programado' });
    const r = S.requests.find((x) => x.id === d.reqId); if (r) r.estado = 'agendada';
    save(); renderTabbar();
    chat.step = 'menu'; chat.d = {};
    return say(['✅ Visita agendada para el ' + C.fmtDate(d.dia) + ' a las ' + hora + ' con ' + tec + '.\nPuedes verla en la pestaña Agenda.']).then(() => showMenu(false));
  }
  function finishAsesor() {
    const d = chat.d;
    const cl = upsertClient({ nombre: d.nombre, telefono: d.telefono });
    S.requests.push({ id: nid('r'), clientId: cl.id, servicio: 'Consulta con asesor', estado: 'nueva', fecha: today(), origen: 'WhatsApp (simulado)', detalle: 'Pidió hablar con un asesor' });
    save(); renderTabbar();
    return say('Gracias, ' + d.nombre.split(' ')[0] + '. Registré tu solicitud y un asesor te llamará pronto (simulado).').then(() => showMenu(false));
  }
  function chatReset() { chat.msgs = []; chat.quick = []; chat.step = 'menu'; chat.d = {}; chat.chain = Promise.resolve(); chat.typing = false; chat.started = false; render(); }

  /* =====================  CLIENTES Y SOLICITUDES  ===================== */
  function vClientes() {
    const tab = ui.cTab;
    return `<div class="stack">
      <div class="seg" role="group" aria-label="Sección">
        <button data-act="ctab" data-tab="clientes" aria-pressed="${tab === 'clientes'}">Clientes <span class="n">${S.clients.length}</span></button>
        <button data-act="ctab" data-tab="solicitudes" aria-pressed="${tab === 'solicitudes'}">Solicitudes <span class="n">${S.requests.length}</span></button>
      </div>
      ${tab === 'clientes' ? `<input type="search" id="cl-q" placeholder="Buscar por nombre, teléfono o distrito" value="${esc(ui.cQ)}" aria-label="Buscar cliente">` : ''}
      <div class="list" id="cl-list">${tab === 'clientes' ? clientListHtml() : requestListHtml()}</div>
    </div>
    <button class="btn teal fab" data-act="${tab === 'clientes' ? 'client-new' : 'req-new'}">＋ ${tab === 'clientes' ? 'Cliente' : 'Solicitud'}</button>`;
  }
  function clientListHtml() {
    const q = C.norm(ui.cQ);
    const arr = S.clients.filter((c) => !q || C.norm(c.nombre + ' ' + c.telefono + ' ' + c.distrito).includes(q)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    if (!arr.length) return '<div class="card empty">No hay clientes que coincidan.</div>';
    return arr.map((c) => {
      const nr = S.requests.filter((r) => r.clientId === c.id).length, nq = S.quotes.filter((x) => x.clientId === c.id).length;
      return `<button class="item" data-act="client-open" data-id="${c.id}"><div class="row between"><div class="t">${esc(c.nombre)}</div><span class="chip">${nr} sol. · ${nq} cot.</span></div>
        <div class="s">${esc(C.fmtPhone(c.telefono))} · ${esc(c.distrito || 'Sin distrito')}</div></button>`;
    }).join('');
  }
  function requestListHtml() {
    const arr = S.requests.slice().sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id, 'en', { numeric: true }));
    if (!arr.length) return '<div class="card empty">Aún no hay solicitudes.</div>';
    return arr.map((r) => `<button class="item" data-act="req-open" data-id="${r.id}"><div class="row between"><div class="t">${esc(cname(r.clientId))}</div>${chip(chipEstadoReq, r.estado)}</div>
      <div class="s">${esc(r.servicio)} · ${esc(r.detalle)}</div><div class="s">${esc(C.fmtDate(r.fecha))} · ${esc(r.origen)}</div></button>`).join('');
  }

  function clientForm(c) {
    return `<form data-form="client" data-id="${c ? c.id : ''}" novalidate>
      <label class="f"><span>Nombre o razón social *</span><input type="text" name="nombre" required maxlength="80" value="${esc(c ? c.nombre : '')}" autocomplete="off"></label>
      <label class="f"><span>Celular (9 dígitos) *</span><input type="tel" name="telefono" inputmode="numeric" maxlength="16" placeholder="900 000 000" value="${esc(c ? C.fmtPhone(c.telefono) : '')}"></label>
      <label class="f"><span>Distrito</span><input type="text" name="distrito" maxlength="40" value="${esc(c ? c.distrito : '')}"></label>
      <label class="f"><span>Notas</span><textarea name="notas" maxlength="300">${esc(c ? c.notas : '')}</textarea></label>
      <p class="err" id="form-err" hidden></p>
      <button class="btn teal block" type="submit">Guardar cliente</button></form>`;
  }
  function openClientForm(c, cb) {
    openSheet(c ? 'Editar cliente' : 'Nuevo cliente', clientForm(c));
    openClientForm.cb = cb || null;
  }
  function openClient(id) {
    const c = client(id); if (!c) return;
    const reqs = S.requests.filter((r) => r.clientId === id), qs = S.quotes.filter((q) => q.clientId === id), ap = S.appointments.filter((a) => a.clientId === id);
    openSheet(c.nombre, `<div class="stack">
      <div class="card"><dl class="kv"><dt>Celular</dt><dd>${esc(C.fmtPhone(c.telefono))}</dd><dt>Distrito</dt><dd>${esc(c.distrito || '—')}</dd><dt>Notas</dt><dd>${esc(c.notas || '—')}</dd></dl></div>
      <div class="btn-row"><button class="btn teal" data-act="quote-new" data-client="${id}">💲 Cotizar</button><button class="btn ghost" data-act="appt-new" data-client="${id}">📅 Agendar</button>
        <button class="btn ghost" data-act="req-new" data-client="${id}">＋ Solicitud</button></div>
      <div class="card"><h3>Solicitudes (${reqs.length})</h3>${reqs.length ? reqs.map((r) => `<div class="row between small" style="padding:4px 0"><span>${esc(r.servicio)}</span>${chip(chipEstadoReq, r.estado)}</div>`).join('') : '<span class="muted small">Ninguna.</span>'}</div>
      <div class="card"><h3>Cotizaciones (${qs.length})</h3>${qs.length ? qs.map((q) => `<button class="item" style="margin-bottom:6px" data-act="quote-open" data-id="${q.id}"><div class="row between"><span class="t">${esc(q.numero)}</span>${chip(chipEstadoQ, q.estado)}</div><div class="s">${C.money(qTot(q).total)}</div></button>`).join('') : '<span class="muted small">Ninguna.</span>'}</div>
      <div class="card"><h3>Servicios agendados (${ap.length})</h3>${ap.length ? ap.map((a) => `<div class="small" style="padding:3px 0">${esc(C.fmtDate(a.fecha))} ${esc(a.hora)} · ${esc(a.servicio)} <span class="muted">(${esc(a.estado)})</span></div>`).join('') : '<span class="muted small">Ninguno.</span>'}</div>
      <div class="btn-row"><button class="btn ghost" data-act="client-edit" data-id="${id}">✏️ Editar</button><button class="btn danger" data-act="client-del" data-id="${id}">🗑 Eliminar</button></div></div>`);
  }
  function requestForm(r, preClient) {
    const opt = (arr, sel) => arr.map(([v, l]) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(l)}</option>`).join('');
    return `<form data-form="request" novalidate>
      <label class="f"><span>Cliente *</span><select name="clientId"><option value="">Selecciona…</option>${opt(S.clients.map((c) => [c.id, c.nombre]), preClient)}</select></label>
      <label class="f"><span>Servicio solicitado *</span><select name="servicio">${opt(activeServices().map((s) => [s.nombre, s.nombre]).concat([['Otro / consulta', 'Otro / consulta']]), '')}</select></label>
      <label class="f"><span>Origen</span><select name="origen">${opt(['Llamada', 'WhatsApp (simulado)', 'Instagram', 'Referido', 'Presencial'].map((x) => [x, x]), 'Llamada')}</select></label>
      <label class="f"><span>Detalle</span><textarea name="detalle" maxlength="200" placeholder="Ej.: 2 equipos, departamento, no enfría"></textarea></label>
      <p class="err" id="form-err" hidden></p>
      <button class="btn teal block" type="submit">Registrar solicitud</button></form>`;
  }
  function openRequest(id) {
    const r = S.requests.find((x) => x.id === id); if (!r) return;
    openSheet('Solicitud', `<div class="stack"><div class="card"><dl class="kv"><dt>Cliente</dt><dd>${esc(cname(r.clientId))}</dd><dt>Servicio</dt><dd>${esc(r.servicio)}</dd><dt>Detalle</dt><dd>${esc(r.detalle || '—')}</dd><dt>Fecha</dt><dd>${esc(C.fmtDate(r.fecha))}</dd><dt>Origen</dt><dd>${esc(r.origen)}</dd></dl></div>
      <div class="card"><h3>Estado</h3><div class="seg">${Object.keys(chipEstadoReq).map((k) => `<button data-act="req-status" data-id="${id}" data-st="${k}" aria-pressed="${r.estado === k}">${chipEstadoReq[k][0]}</button>`).join('')}</div></div>
      <div class="btn-row"><button class="btn teal" data-act="quote-new" data-client="${r.clientId}">💲 Cotizar</button><button class="btn ghost" data-act="appt-new" data-client="${r.clientId}">📅 Agendar</button>
      <button class="btn danger" data-act="req-del" data-id="${id}">🗑 Eliminar</button></div></div>`);
  }

  /* =====================  COTIZACIONES  ===================== */
  function quoteItem(q) {
    const d = daysWaiting(q);
    let extra = '';
    if (q.estado === 'enviada') extra = `<span class="chip ${needsFollow(q) ? 'warn' : ''}">${d === 0 ? 'enviada hoy' : 'hace ' + d + ' día' + (d === 1 ? '' : 's')}</span>${expired(q) ? ' <span class="chip bad">vencida</span>' : ''}`;
    return `<button class="item" data-act="quote-open" data-id="${q.id}"><div class="row between"><div class="t">${esc(cname(q.clientId))}</div><span class="amount">${C.money(qTot(q).total)}</span></div>
      <div class="row between wrap" style="margin-top:6px"><span class="s">${esc(q.numero)} · ${q.items.reduce((s, i) => s + i.qty, 0)} ítem(s)</span><span>${chip(chipEstadoQ, q.estado)} ${extra}</span></div></button>`;
  }
  const qFilters = [['pendientes', 'Pendientes', (q) => q.estado === 'enviada'], ['seguir', 'Por seguir', needsFollow], ['aprobadas', 'Aprobadas', (q) => q.estado === 'aprobada'],
    ['rechazadas', 'Rechazadas', (q) => q.estado === 'rechazada'], ['borradores', 'Borradores', (q) => q.estado === 'borrador'], ['todas', 'Todas', () => true]];
  function vCotizaciones() {
    const f = qFilters.find((x) => x[0] === ui.qFilter) || qFilters[0];
    const arr = S.quotes.filter(f[2]).sort((a, b) => (f[0] === 'seguir' || f[0] === 'pendientes') ? daysWaiting(b) - daysWaiting(a) : b.creada.localeCompare(a.creada) || b.numero.localeCompare(a.numero));
    const pend = S.quotes.filter((q) => q.estado === 'enviada');
    return `<div class="stack">
      <div class="kpis"><div class="kpi"><div class="v">${pend.length}</div><div class="l">Pendientes de respuesta</div><div class="sub">${C.money(sum(pend.map((q) => qTot(q).total)))}</div></div>
        <div class="kpi"><div class="v">${followList().length}</div><div class="l">Con 3+ días sin respuesta</div><div class="sub">hacer seguimiento</div></div></div>
      <div class="seg" role="group" aria-label="Filtrar cotizaciones">${qFilters.map(([k, l, fn]) => `<button data-act="qfilter" data-f="${k}" aria-pressed="${ui.qFilter === k}">${l} <span class="n">${S.quotes.filter(fn).length}</span></button>`).join('')}</div>
      <div class="list">${arr.length ? arr.map(quoteItem).join('') : '<div class="card empty">No hay cotizaciones en esta vista.</div>'}</div>
    </div><button class="btn teal fab" data-act="quote-new">＋ Cotización</button>`;
  }

  function openQuote(id) {
    const q = quote(id); if (!q) return;
    const c = client(q.clientId), t = qTot(q);
    const acts = [];
    if (q.estado === 'borrador') acts.push(`<button class="btn teal" data-act="quote-send" data-id="${id}">📤 Enviar (simulado)</button><button class="btn ghost" data-act="quote-edit" data-id="${id}">✏️ Editar</button>`);
    if (q.estado === 'enviada') acts.push(`<button class="btn teal" data-act="quote-status" data-id="${id}" data-st="aprobada">✅ Aprobada</button><button class="btn ghost" data-act="quote-status" data-id="${id}" data-st="rechazada">✖ Rechazada</button>
      <button class="btn" data-act="quote-remind" data-id="${id}">🔔 Recordatorio (simulado)</button>`);
    if (q.estado === 'aprobada') acts.push(`<button class="btn teal" data-act="appt-new" data-client="${q.clientId}" data-svc="${esc(q.items[0] ? q.items[0].nombre : '')}">📅 Agendar servicio</button>`);
    if (q.estado === 'rechazada') acts.push(`<button class="btn ghost" data-act="quote-status" data-id="${id}" data-st="enviada">↩ Reabrir como pendiente</button>`);
    openSheet(q.numero, `<div class="stack">
      <div class="row between">${chip(chipEstadoQ, q.estado)}<span class="small muted">${q.estado === 'enviada' ? (expired(q) ? 'Vencida · ' : '') + 'enviada ' + esc(C.fmtDate(q.enviadaEl)) : 'creada ' + esc(C.fmtDate(q.creada))}</span></div>
      <div class="card"><dl class="kv"><dt>Cliente</dt><dd>${esc(c ? c.nombre : '—')}</dd><dt>Teléfono</dt><dd>${esc(c ? C.fmtPhone(c.telefono) : '—')}</dd><dt>Validez</dt><dd>${q.validez} días</dd>${q.notas ? `<dt>Nota</dt><dd>${esc(q.notas)}</dd>` : ''}</dl></div>
      <div class="card"><h3>Detalle</h3>${q.items.map((i) => `<div class="row between small" style="padding:4px 0"><span>${i.qty} × ${esc(i.nombre)}</span><b>${C.money(i.precio * i.qty)}</b></div>`).join('')}</div>
      ${totalsBox(t, q.desc, q.igv, igvOf(q))}
      ${q.seguimientos.length ? `<div class="card"><h3>Seguimiento</h3>${q.seguimientos.map((s) => `<div class="small">${esc(C.fmtDate(s.fecha))} · ${esc(s.tipo)}</div>`).join('')}</div>` : ''}
      <div class="btn-row">${acts.join('')}</div>
      <div class="btn-row"><button class="btn ghost small" data-act="quote-copy" data-id="${id}">📋 Copiar texto</button><button class="btn ghost small" data-act="quote-print" data-id="${id}">🖨 Imprimir / PDF</button>
        <button class="btn ghost small" data-act="quote-dup" data-id="${id}">⧉ Duplicar</button><button class="btn danger small" data-act="quote-del" data-id="${id}">🗑 Eliminar</button></div>
      <p class="small muted">Los envíos y recordatorios son ${simTag}: no se envía ningún mensaje real.</p></div>`);
  }
  function totalsBox(t, desc, igv, igvPct) {
    return `<div class="tot" id="totbox"><div class="r"><span>Subtotal</span><span>${C.money(t.subtotal)}</span></div>
      ${t.descuento > 0 ? `<div class="r"><span>Descuento (${Number(desc)}%)</span><span>-${C.money(t.descuento)}</span></div>` : ''}
      ${igv ? `<div class="r"><span>IGV (${igvPct}%)</span><span>${C.money(t.igv)}</span></div>` : '<div class="r"><span>IGV</span><span>No incluido</span></div>'}
      <div class="r big"><span>Total</span><span>${C.money(t.total)}</span></div></div>`;
  }

  /* ---- Editor de cotización ---- */
  let qe = null;
  function newQuoteDraft(clientId, svcName) {
    const items = [];
    if (svcName) { const s = S.services.find((x) => x.nombre === svcName && x.activo); if (s) items.push({ svcId: s.id, nombre: s.nombre, precio: s.precio, qty: 1 }); }
    return { id: null, clientId: clientId || '', items, desc: 0, igv: true, validez: 7, notas: '' };
  }
  function openQuoteEditor(draft) { qe = draft; openSheet(draft.id ? 'Editar cotización' : 'Nueva cotización', ''); renderEditor(); }
  function renderEditor() {
    const opts = S.clients.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map((c) => `<option value="${c.id}" ${c.id === qe.clientId ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('');
    const t = C.totals(qe.items, qe.desc, qe.igv, S.settings.igv);
    $('#sheet-body').innerHTML = `<form data-form="quote" novalidate>
      <label class="f"><span>Cliente *</span><select name="clientId" data-bind="clientId"><option value="">Selecciona un cliente…</option>${opts}<option value="__new">＋ Crear cliente nuevo…</option></select></label>
      <div class="lines" id="lines">${qe.items.length ? qe.items.map((i, n) => `<div class="line"><div class="t small"><b>${esc(i.nombre)}</b></div>
        <div class="row between wrap" style="margin-top:6px"><div class="qty"><button type="button" data-act="qe-qty" data-i="${n}" data-d="-1" aria-label="Menos">−</button><b>${i.qty}</b><button type="button" data-act="qe-qty" data-i="${n}" data-d="1" aria-label="Más">+</button></div>
        <label class="row small" style="gap:6px">S/ <input type="number" inputmode="decimal" min="0" step="0.01" value="${i.precio}" data-bind="price" data-i="${n}" style="width:96px;min-height:40px" aria-label="Precio unitario"></label>
        <button type="button" class="icon-btn" data-act="qe-del" data-i="${n}" aria-label="Quitar">🗑</button></div></div>`).join('') : '<div class="card empty">Agrega al menos un servicio.</div>'}</div>
      <label class="f"><span>Agregar servicio</span><select id="qe-add" data-bind="add"><option value="">Selecciona para agregar…</option>${activeServices().map((s) => `<option value="${s.id}">${esc(s.nombre)} — ${C.money(s.precio)}</option>`).join('')}</select></label>
      <div class="grid2"><label class="f"><span>Descuento (%)</span><input type="number" inputmode="decimal" min="0" max="100" step="1" value="${qe.desc}" data-bind="desc"></label>
        <label class="f"><span>Validez (días)</span><input type="number" inputmode="numeric" min="1" max="90" step="1" value="${qe.validez}" data-bind="validez"></label></div>
      <label class="check"><input type="checkbox" ${qe.igv ? 'checked' : ''} data-bind="igv"> <span>Agregar IGV (${S.settings.igv}%) · los precios del catálogo no lo incluyen</span></label>
      <label class="f"><span>Nota para el cliente</span><textarea data-bind="notas" maxlength="200">${esc(qe.notas)}</textarea></label>
      <div id="totwrap">${totalsBox(t, qe.desc, qe.igv, S.settings.igv)}</div>
      <p class="err" id="form-err" hidden></p>
      <div class="btn-row" style="margin-top:12px"><button class="btn ghost" type="submit" name="mode" value="borrador">Guardar borrador</button><button class="btn teal" type="submit" name="mode" value="enviar">📤 Guardar y enviar (simulado)</button></div></form>`;
  }
  function updEditorTotals() { const t = C.totals(qe.items, qe.desc, qe.igv, S.settings.igv); const w = $('#totwrap'); if (w) w.innerHTML = totalsBox(t, qe.desc, qe.igv, S.settings.igv); }
  function saveQuote(mode) {
    const err = (m) => { const e = $('#form-err'); e.textContent = m; e.hidden = false; e.scrollIntoView({ block: 'center' }); };
    if (!qe.clientId || !client(qe.clientId)) return err('Selecciona un cliente.');
    if (!qe.items.length) return err('Agrega al menos un servicio.');
    if (qe.items.some((i) => !(i.precio >= 0) || !(i.qty >= 1))) return err('Revisa precios y cantidades.');
    if (!(qe.validez >= 1)) return err('La validez debe ser de al menos 1 día.');
    if (qe.desc < 0 || qe.desc > 100) return err('El descuento debe estar entre 0 y 100 %.');
    let q = qe.id ? quote(qe.id) : null;
    if (!q) { q = { id: nid('q'), numero: qNumber(), creada: today(), enviadaEl: null, decididaEl: null, seguimientos: [], estado: 'borrador' }; S.quotes.push(q); }
    Object.assign(q, { clientId: qe.clientId, items: qe.items.map((i) => ({ ...i })), desc: qe.desc, igv: qe.igv, igvPct: S.settings.igv, validez: qe.validez, notas: qe.notas.trim() });
    if (mode === 'enviar') { q.estado = 'enviada'; q.enviadaEl = today(); }
    save(); render();
    openQuote(q.id);
    toast(mode === 'enviar' ? 'Cotización marcada como enviada (simulado).' : 'Borrador guardado.');
  }
  function printQuote(q) {
    const c = client(q.clientId), t = qTot(q);
    $('#print-area').innerHTML = `<h1>${esc(S.settings.empresa)}</h1><p>Cotización <b>${esc(q.numero)}</b> · ${esc(C.fmtDate(q.creada))} · válida ${q.validez} días</p><p>Cliente: <b>${esc(c ? c.nombre : '—')}</b> · ${esc(c ? C.fmtPhone(c.telefono) : '')}</p>
      <table><tr><th>Descripción</th><th class="n">Cant.</th><th class="n">P. unit.</th><th class="n">Importe</th></tr>${q.items.map((i) => `<tr><td>${esc(i.nombre)}</td><td class="n">${i.qty}</td><td class="n">${C.money(i.precio)}</td><td class="n">${C.money(i.precio * i.qty)}</td></tr>`).join('')}</table>
      <p>Subtotal: ${C.money(t.subtotal)}${t.descuento ? ' · Descuento: -' + C.money(t.descuento) : ''}${q.igv ? ' · IGV: ' + C.money(t.igv) : ''}</p><h2>Total: ${C.money(t.total)}${q.igv ? '' : ' (no incluye IGV)'}</h2>${q.notas ? '<p>Nota: ' + esc(q.notas) + '</p>' : ''}<p><i>Documento de demostración con datos ficticios. Sin validez comercial.</i></p>`;
    window.print();
  }

  /* =====================  AGENDA  ===================== */
  const apptState = { programado: ['Programado', 'teal'], completado: ['Completado', 'ok'], cancelado: ['Cancelado', 'bad'] };
  function apptItem(a) {
    return `<button class="item" data-act="appt-open" data-id="${a.id}"><div class="slot"><div class="hr">${esc(a.hora)}</div><div class="grow"><div class="row between"><div class="t">${esc(cname(a.clientId))}</div>${chip(apptState, a.estado)}</div>
      <div class="s">${esc(a.servicio)}</div><div class="s">${esc(C.fmtDate(a.fecha))} · ${esc(a.tecnico)}</div></div></div></button>`;
  }
  function vAgenda() {
    const t = today(), f = ui.aFilter;
    const all = S.appointments.slice().sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
    const filters = [['proximas', 'Próximas', (a) => a.fecha >= t && a.estado === 'programado'], ['hoy', 'Hoy', (a) => a.fecha === t], ['manana', 'Mañana', (a) => a.fecha === C.addDays(t, 1)],
      ['pasadas', 'Pasadas / cerradas', (a) => a.fecha < t || a.estado !== 'programado']];
    const cur = filters.find((x) => x[0] === f) || filters[0];
    const arr = all.filter(cur[2]); if (cur[0] === 'pasadas') arr.reverse();
    const groups = {}; arr.forEach((a) => { (groups[a.fecha] = groups[a.fecha] || []).push(a); });
    const keys = Object.keys(groups);
    return `<div class="stack"><div class="seg" role="group" aria-label="Filtrar agenda">${filters.map(([k, l, fn]) => `<button data-act="afilter" data-f="${k}" aria-pressed="${f === k}">${l} <span class="n">${all.filter(fn).length}</span></button>`).join('')}</div>
      ${keys.length ? keys.map((k) => `<div class="day-group"><h3>${k === t ? 'Hoy · ' : ''}${esc(C.fmtDate(k))}</h3><div class="list">${groups[k].map(apptItem).join('')}</div></div>`).join('') : '<div class="card empty">No hay servicios en esta vista.</div>'}
    </div><button class="btn teal fab" data-act="appt-new">＋ Agendar</button>`;
  }
  function apptForm(a, pre) {
    const x = a || { clientId: (pre && pre.client) || '', servicio: (pre && pre.svc) || (activeServices()[0] || {}).nombre || '', fecha: C.addDays(today(), 1), hora: '09:00', tecnico: '', notas: '', estado: 'programado' };
    const o = (arr, sel) => arr.map(([v, l]) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(l)}</option>`).join('');
    const svcs = activeServices().map((s) => [s.nombre, s.nombre]); if (x.servicio && !svcs.some((s) => s[0] === x.servicio)) svcs.push([x.servicio, x.servicio]);
    return `<form data-form="appt" data-id="${a ? a.id : ''}" novalidate>
      <label class="f"><span>Cliente *</span><select name="clientId"><option value="">Selecciona…</option>${o(S.clients.map((c) => [c.id, c.nombre]), x.clientId)}</select></label>
      <label class="f"><span>Servicio *</span><select name="servicio">${o(svcs, x.servicio)}</select></label>
      <div class="grid2"><label class="f"><span>Fecha *</span><input type="date" name="fecha" value="${esc(x.fecha)}"></label><label class="f"><span>Hora *</span><input type="time" name="hora" value="${esc(x.hora)}"></label></div>
      <label class="f"><span>Técnico</span><select name="tecnico">${o(S.settings.tecnicos.map((t) => [t, t]), x.tecnico)}</select></label>
      ${a ? `<label class="f"><span>Estado</span><select name="estado">${o(Object.keys(apptState).map((k) => [k, apptState[k][0]]), x.estado)}</select></label>` : ''}
      <label class="f"><span>Notas</span><textarea name="notas" maxlength="200">${esc(x.notas)}</textarea></label>
      <p class="err" id="form-err" hidden></p><button class="btn teal block" type="submit">Guardar</button></form>`;
  }
  function openAppt(id) {
    const a = S.appointments.find((x) => x.id === id); if (!a) return;
    const c = client(a.clientId);
    openSheet('Servicio técnico', `<div class="stack"><div class="card"><dl class="kv"><dt>Cliente</dt><dd>${esc(cname(a.clientId))}</dd><dt>Teléfono</dt><dd>${esc(c ? C.fmtPhone(c.telefono) : '—')}</dd><dt>Distrito</dt><dd>${esc(c ? c.distrito || '—' : '—')}</dd>
      <dt>Servicio</dt><dd>${esc(a.servicio)}</dd><dt>Cuándo</dt><dd>${esc(C.fmtDate(a.fecha))} · ${esc(a.hora)}</dd><dt>Técnico</dt><dd>${esc(a.tecnico)}</dd><dt>Notas</dt><dd>${esc(a.notas || '—')}</dd></dl></div>
      <div>${chip(apptState, a.estado)}</div>
      <div class="btn-row">${a.estado !== 'completado' ? `<button class="btn teal" data-act="appt-status" data-id="${id}" data-st="completado">✅ Completado</button>` : ''}
      ${a.estado !== 'cancelado' ? `<button class="btn ghost" data-act="appt-status" data-id="${id}" data-st="cancelado">✖ Cancelar</button>` : `<button class="btn ghost" data-act="appt-status" data-id="${id}" data-st="programado">↩ Reprogramar</button>`}
      <button class="btn ghost" data-act="appt-edit" data-id="${id}">✏️ Editar</button><button class="btn danger" data-act="appt-del" data-id="${id}">🗑 Eliminar</button></div></div>`);
  }

  /* =====================  AJUSTES  ===================== */
  function vAjustes() {
    return `<div class="stack">
      <div class="sim-banner"><span>ℹ️</span><span>Precios referenciales <b>ficticios</b>, en soles y sin IGV. Los cambios se guardan solo en este navegador.</span></div>
      <div class="section-title"><h2>Servicios (${S.services.length})</h2><button class="btn small teal" data-act="svc-new">＋ Servicio</button></div>
      <div class="list">${S.services.map((s) => `<button class="item" data-act="svc-open" data-id="${s.id}" style="${s.activo ? '' : 'opacity:.6'}"><div class="row between"><div class="t">${esc(s.nombre)}</div><span class="amount">${C.money(s.precio)}</span></div>
        <div class="s">por ${esc(s.unidad)} · ${s.activo ? 'activo' : 'inactivo (no se ofrece)'}</div></button>`).join('')}</div>
      <div class="section-title"><h2>Empresa y tarifas</h2></div>
      <form class="card" data-form="settings" novalidate>
        <label class="f"><span>Nombre comercial (ficticio)</span><input type="text" name="empresa" maxlength="70" value="${esc(S.settings.empresa)}"></label>
        <label class="f"><span>IGV (%)</span><input type="number" name="igv" inputmode="decimal" min="0" max="100" step="0.1" value="${S.settings.igv}"></label>
        <label class="f"><span>Técnicos (separados por coma)</span><input type="text" name="tecnicos" maxlength="120" value="${esc(S.settings.tecnicos.join(', '))}"></label>
        <p class="err" hidden></p><button class="btn block" type="submit">Guardar configuración</button></form>
      <div class="card"><h3>Datos de demostración</h3><p class="small muted" style="margin-bottom:10px">Restaura los datos ficticios iniciales y borra lo que hayas creado.</p><button class="btn danger block" data-act="reset">Restablecer datos de ejemplo</button></div>
      <button class="btn ghost block" data-act="about">Ver qué está simulado</button></div>`;
  }
  function svcForm(s) {
    return `<form data-form="svc" data-id="${s ? s.id : ''}" novalidate>
      <label class="f"><span>Nombre del servicio *</span><input type="text" name="nombre" maxlength="70" value="${esc(s ? s.nombre : '')}"></label>
      <div class="grid2"><label class="f"><span>Precio (S/, sin IGV) *</span><input type="number" name="precio" inputmode="decimal" min="0" step="0.01" value="${s ? s.precio : ''}"></label>
      <label class="f"><span>Unidad</span><select name="unidad">${['equipo', 'visita', 'servicio', 'hora', 'metro'].map((u) => `<option ${s && s.unidad === u ? 'selected' : ''}>${u}</option>`).join('')}</select></label></div>
      <label class="check"><input type="checkbox" name="activo" ${!s || s.activo ? 'checked' : ''}> <span>Activo (se ofrece en cotizaciones y en el chat)</span></label>
      <p class="err" id="form-err" hidden></p><button class="btn teal block" type="submit">Guardar</button>
      ${s ? `<button class="btn danger block" type="button" style="margin-top:8px" data-act="svc-del" data-id="${s.id}">Eliminar servicio</button>` : ''}</form>`;
  }
  function openAbout() {
    openSheet('Qué es real y qué es simulado', `<div class="stack"><p class="small">Esta es una <b>demo funcional</b> con datos ficticios. Sirve para validar el flujo comercial antes de integrar servicios reales.</p>
      <div class="card"><h3>Funciona de verdad (en tu navegador)</h3><ul class="small" style="margin:0;padding-left:18px"><li>Clientes, solicitudes, cotizaciones, agenda y precios (se guardan en este dispositivo).</li><li>Cálculo de subtotal, descuento, IGV y total en soles.</li><li>Seguimiento: días sin respuesta, vencimiento, aprobación y rechazo.</li><li>Copiar texto de la cotización e imprimir / guardar como PDF.</li></ul></div>
      <div class="card"><h3>Simulado ${simTag}</h3><ul class="small" style="margin:0;padding-left:18px"><li>Chat de WhatsApp: guion local, sin conexión a WhatsApp ni a IA.</li><li>«Enviar cotización» y «Recordatorio»: solo cambian el estado; no se envía nada.</li><li>Asignación de técnico: regla simple por disponibilidad.</li><li>Todos los nombres, teléfonos y precios son inventados.</li></ul></div>
      <div class="card"><h3>No incluido todavía</h3><ul class="small" style="margin:0;padding-left:18px"><li>WhatsApp Business real, pagos, facturación electrónica (SUNAT).</li><li>Cuentas de usuario, base de datos en la nube y sincronización.</li></ul></div></div>`);
  }

  /* =====================  EVENTOS  ===================== */
  const acts = {
    nav: (el) => { if (sheetOpen()) closeSheet(); go(el.dataset.view); },
    about: () => openAbout(),
    'close-sheet': () => closeSheet(),
    'chat-quick': (el) => userSend(el.dataset.label, el.dataset.value),
    'chat-reset': () => chatReset(),
    ctab: (el) => { ui.cTab = el.dataset.tab; render(); },
    'client-new': () => openClientForm(null),
    'client-open': (el) => openClient(el.dataset.id),
    'client-edit': (el) => openClientForm(client(el.dataset.id)),
    'client-del': (el) => {
      const id = el.dataset.id, c = client(id);
      if (!c || !confirm('¿Eliminar a "' + c.nombre + '" junto con sus solicitudes, cotizaciones y citas?')) return;
      S.clients = S.clients.filter((x) => x.id !== id); S.requests = S.requests.filter((x) => x.clientId !== id);
      S.quotes = S.quotes.filter((x) => x.clientId !== id); S.appointments = S.appointments.filter((x) => x.clientId !== id);
      closeSheet(); refresh(); toast('Cliente eliminado.');
    },
    'req-new': (el) => { openSheet('Nueva solicitud', requestForm(null, el.dataset.client || '')); },
    'req-open': (el) => openRequest(el.dataset.id),
    'req-status': (el) => { const r = S.requests.find((x) => x.id === el.dataset.id); if (r) { r.estado = el.dataset.st; save(); render(); openRequest(r.id); } },
    'req-del': (el) => { if (!confirm('¿Eliminar esta solicitud?')) return; S.requests = S.requests.filter((x) => x.id !== el.dataset.id); closeSheet(); refresh(); toast('Solicitud eliminada.'); },
    'quote-new': (el) => openQuoteEditor(newQuoteDraft(el.dataset.client, el.dataset.svc)),
    'quote-open': (el) => openQuote(el.dataset.id),
    'quote-edit': (el) => { const q = quote(el.dataset.id); openQuoteEditor({ id: q.id, clientId: q.clientId, items: q.items.map((i) => ({ ...i })), desc: q.desc, igv: q.igv, validez: q.validez, notas: q.notas }); },
    'quote-send': (el) => { const q = quote(el.dataset.id); q.estado = 'enviada'; q.enviadaEl = today(); refresh(); openQuote(q.id); toast('Cotización marcada como enviada (simulado).'); },
    'quote-status': (el) => {
      const q = quote(el.dataset.id); q.estado = el.dataset.st; q.decididaEl = q.estado === 'enviada' ? null : today();
      if (q.estado === 'enviada') { q.enviadaEl = today(); q.seguimientos = []; }
      refresh(); openQuote(q.id); toast(q.estado === 'aprobada' ? '¡Cotización aprobada! Ya puedes agendar el servicio.' : q.estado === 'rechazada' ? 'Cotización marcada como rechazada.' : 'Cotización reabierta.');
    },
    'quote-remind': (el) => { const q = quote(el.dataset.id); q.seguimientos.push({ fecha: today(), tipo: 'Recordatorio por WhatsApp (simulado)' }); refresh(); openQuote(q.id); toast('Recordatorio registrado (simulado: no se envió nada).'); },
    'quote-copy': (el) => { const q = quote(el.dataset.id); copyText(C.quoteText(q, client(q.clientId), S.settings.empresa, igvOf(q))); },
    'quote-print': (el) => printQuote(quote(el.dataset.id)),
    'quote-dup': (el) => { const q = quote(el.dataset.id); openQuoteEditor({ id: null, clientId: q.clientId, items: q.items.map((i) => ({ ...i })), desc: q.desc, igv: q.igv, validez: q.validez, notas: q.notas }); },
    'quote-del': (el) => { if (!confirm('¿Eliminar esta cotización?')) return; S.quotes = S.quotes.filter((x) => x.id !== el.dataset.id); closeSheet(); refresh(); toast('Cotización eliminada.'); },
    qfilter: (el) => { ui.qFilter = el.dataset.f; render(); },
    'qe-qty': (el) => { const i = qe.items[+el.dataset.i]; i.qty = Math.min(99, Math.max(1, i.qty + +el.dataset.d)); renderEditor(); },
    'qe-del': (el) => { qe.items.splice(+el.dataset.i, 1); renderEditor(); },
    'appt-new': (el) => { openSheet('Agendar servicio', apptForm(null, { client: el.dataset.client, svc: el.dataset.svc })); },
    'appt-open': (el) => openAppt(el.dataset.id),
    'appt-edit': (el) => openSheet('Editar servicio', apptForm(S.appointments.find((x) => x.id === el.dataset.id))),
    'appt-status': (el) => { const a = S.appointments.find((x) => x.id === el.dataset.id); a.estado = el.dataset.st; refresh(); openAppt(a.id); toast('Estado actualizado.'); },
    'appt-del': (el) => { if (!confirm('¿Eliminar este servicio de la agenda?')) return; S.appointments = S.appointments.filter((x) => x.id !== el.dataset.id); closeSheet(); refresh(); toast('Servicio eliminado.'); },
    afilter: (el) => { ui.aFilter = el.dataset.f; render(); },
    'svc-new': () => openSheet('Nuevo servicio', svcForm(null)),
    'svc-open': (el) => openSheet('Editar servicio', svcForm(service(el.dataset.id))),
    'svc-del': (el) => {
      const s = service(el.dataset.id);
      if (!confirm('¿Eliminar "' + s.nombre + '" del catálogo? (Las cotizaciones ya creadas conservan su texto y precio.)')) return;
      S.services = S.services.filter((x) => x.id !== s.id); closeSheet(); refresh(); toast('Servicio eliminado.');
    },
    reset: () => { if (!confirm('¿Restablecer los datos de ejemplo? Se perderá lo que hayas creado.')) return; S = seed(); save(); chatReset(); toast('Datos de ejemplo restablecidos.'); },
  };

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const fn = acts[el.dataset.act];
    if (fn) fn(el, e);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheetOpen()) closeSheet(); });

  // Entradas con enlace al estado (editor de cotización y búsqueda)
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.id === 'cl-q') { ui.cQ = el.value; $('#cl-list').innerHTML = clientListHtml(); return; }
    if (!qe || !el.dataset || !el.dataset.bind || !$('#sheet-body').contains(el)) return;
    const b = el.dataset.bind;
    if (b === 'price') { qe.items[+el.dataset.i].precio = parseFloat(el.value) || 0; updEditorTotals(); }
    else if (b === 'desc') { qe.desc = Math.min(100, Math.max(0, parseFloat(el.value) || 0)); updEditorTotals(); }
    else if (b === 'validez') qe.validez = parseInt(el.value, 10) || 0;
    else if (b === 'notas') qe.notas = el.value;
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (!qe || !el.dataset || !el.dataset.bind || !$('#sheet-body').contains(el)) return;
    const b = el.dataset.bind;
    if (b === 'igv') { qe.igv = el.checked; updEditorTotals(); }
    else if (b === 'clientId') {
      if (el.value === '__new') {
        const keep = qe;
        openClientForm(null, (c) => { qe = keep; qe.clientId = c.id; openSheet(qe.id ? 'Editar cotización' : 'Nueva cotización', ''); renderEditor(); });
        // si cierran sin guardar, se vuelve al editor
        sheetClose = () => { openClientForm.cb = null; qe = keep; openSheet(qe.id ? 'Editar cotización' : 'Nueva cotización', ''); renderEditor(); };
        return;
      }
      qe.clientId = el.value;
    } else if (b === 'add' && el.value) {
      const s = service(el.value), ex = qe.items.find((i) => i.svcId === s.id);
      if (ex) ex.qty = Math.min(99, ex.qty + 1); else qe.items.push({ svcId: s.id, nombre: s.nombre, precio: s.precio, qty: 1 });
      renderEditor();
    }
  });

  document.addEventListener('submit', (e) => {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    const kind = form.dataset.form, fd = new FormData(form);
    const val = (k) => String(fd.get(k) == null ? '' : fd.get(k)).trim();
    const err = (m) => { const p = form.querySelector('.err'); if (p) { p.textContent = m; p.hidden = false; } };

    if (kind === 'chat') { const i = $('#chat-text'); const v = i.value; i.value = ''; userSend(v, null); return; }
    if (kind === 'quote') { saveQuote(e.submitter ? e.submitter.value : 'borrador'); return; }

    if (kind === 'client') {
      const nombre = val('nombre'), tel = C.normPhone(val('telefono'));
      if (nombre.length < 2) return err('Escribe el nombre del cliente.');
      if (!tel) return err('El celular debe tener 9 dígitos y empezar con 9 (ej.: 987 654 321).');
      const id = form.dataset.id, dup = S.clients.find((c) => c.telefono === tel && c.id !== id);
      if (dup) return err('Ya existe un cliente con ese celular: ' + dup.nombre + '.');
      let c = id ? client(id) : null;
      if (c) Object.assign(c, { nombre, telefono: tel, distrito: val('distrito'), notas: val('notas') });
      else { c = { id: nid('c'), nombre, telefono: tel, distrito: val('distrito'), notas: val('notas') }; S.clients.push(c); }
      save();
      const cb = openClientForm.cb; openClientForm.cb = null;
      if (cb) { sheetClose = null; cb(c); toast('Cliente creado.'); return; }
      closeSheet(); render(); openClient(c.id); toast('Cliente guardado.'); return;
    }
    if (kind === 'request') {
      if (!val('clientId')) return err('Selecciona un cliente.');
      S.requests.push({ id: nid('r'), clientId: val('clientId'), servicio: val('servicio'), estado: 'nueva', fecha: today(), origen: val('origen'), detalle: val('detalle') });
      closeSheet(); ui.cTab = 'solicitudes'; refresh(); toast('Solicitud registrada.'); return;
    }
    if (kind === 'appt') {
      const o = { clientId: val('clientId'), servicio: val('servicio'), fecha: val('fecha'), hora: val('hora'), tecnico: val('tecnico'), notas: val('notas') };
      if (!o.clientId) return err('Selecciona un cliente.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(o.fecha)) return err('Indica la fecha.');
      if (!/^\d{2}:\d{2}$/.test(o.hora)) return err('Indica la hora.');
      if (!o.tecnico) return err('Agrega al menos un técnico en Precios › Empresa y tarifas.');
      const id = form.dataset.id, estado = val('estado') || 'programado';
      const choque = S.appointments.find((a) => a.id !== id && a.estado !== 'cancelado' && estado !== 'cancelado' && a.fecha === o.fecha && a.hora === o.hora && a.tecnico === o.tecnico);
      if (choque) return err(o.tecnico + ' ya tiene un servicio el ' + C.fmtDate(o.fecha) + ' a las ' + o.hora + ' (' + cname(choque.clientId) + '). Elige otra hora o técnico.');
      if (id) Object.assign(S.appointments.find((a) => a.id === id), o, { estado });
      else S.appointments.push(Object.assign({ id: nid('a'), estado: 'programado' }, o));
      closeSheet(); ui.aFilter = 'proximas'; refresh(); toast('Servicio agendado.'); return;
    }
    if (kind === 'svc') {
      const nombre = val('nombre'), precio = parseFloat(val('precio'));
      if (nombre.length < 3) return err('Escribe el nombre del servicio.');
      if (!(precio >= 0)) return err('Indica un precio válido (0 o más).');
      const id = form.dataset.id, o = { nombre, precio: C.r2(precio), unidad: val('unidad') || 'servicio', activo: !!fd.get('activo') };
      if (id) Object.assign(service(id), o); else S.services.push(Object.assign({ id: nid('s') }, o));
      closeSheet(); refresh(); toast('Servicio guardado.'); return;
    }
    if (kind === 'settings') {
      const igv = parseFloat(val('igv')), tecs = val('tecnicos').split(',').map((x) => x.trim()).filter(Boolean);
      if (!(igv >= 0 && igv <= 100)) return err('El IGV debe estar entre 0 y 100.');
      if (!val('empresa')) return err('Escribe el nombre comercial.');
      if (!tecs.length) return err('Indica al menos un técnico.');
      S.settings = { empresa: val('empresa'), igv, tecnicos: tecs };
      refresh(); toast('Configuración guardada.');
    }
  });

  /* =====================  ARRANQUE  ===================== */
  window.__friogestor = { state: () => S, today }; // solo para depuración/pruebas
  render();
})();
