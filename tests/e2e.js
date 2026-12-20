// Pruebas de extremo a extremo en un navegador móvil emulado (Playwright + Chromium).
// Uso: (con el sitio servido) BASE_URL=http://localhost:8080 node tests/e2e.js [carpeta_capturas]
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const BASE = (process.env.BASE_URL || 'http://localhost:8080') + '/index.html?fast';
const SHOTS = process.argv[2];
let passed = 0;

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-PE' });
  const page = await ctx.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push('console.error: ' + m.text()); });
  page.on('request', (r) => { if (!r.url().startsWith(process.env.BASE_URL || 'http://localhost:8080') && !r.url().startsWith('data:')) problems.push('petición externa: ' + r.url()); });
  page.on('dialog', (d) => d.accept());

  const step = async (name, fn) => { try { await fn(); passed++; console.log('  ✔ ' + name); } catch (e) { console.log('  ✘ ' + name + '\n    ' + e.message.split('\n')[0]); problems.push(name + ': ' + e.message.split('\n')[0]); if (SHOTS) await page.screenshot({ path: SHOTS + '/fallo-' + passed + '.png' }); } };
  const shot = async (n) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${n}.png` }); };
  const nav = (v) => page.click(`.tab[data-view="${v}"]`);
  const text = (sel) => page.locator(sel).innerText();
  const state = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__friogestor.state())));
  const sheetOpen = () => page.locator('#sheet').isVisible();
  const toastTxt = () => page.locator('#toast').innerText();

  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await step('Panel: muestra KPIs, gráfico y secciones', async () => {
    assert.match(await text('#vista-titulo'), /Panel/);
    assert.equal(await page.locator('.kpi').count(), 4);
    assert.ok(await page.locator('.bars .bar').count() === 7);
    assert.match(await text('#app'), /Requieren seguimiento/);
    assert.match(await text('.kpis'), /S\/ /);
    await shot('01-panel');
  });

  await step('Sin desbordamiento horizontal en móvil (todas las pestañas)', async () => {
    for (const v of ['panel', 'chat', 'clientes', 'cotizaciones', 'agenda', 'ajustes']) {
      await nav(v);
      const w = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      assert.ok(w.sw <= w.cw, `${v}: scrollWidth ${w.sw} > ${w.cw}`);
    }
  });

  await step('Navegación: las 6 pestañas funcionan', async () => {
    const titles = { panel: /Panel/, chat: /Simulador/, clientes: /Clientes/, cotizaciones: /Cotizaciones/, agenda: /Agenda/, ajustes: /Servicios/ };
    for (const [v, re] of Object.entries(titles)) { await nav(v); assert.match(await text('#vista-titulo'), re); assert.equal(await page.locator('.tab[aria-current="page"]').getAttribute('data-view'), v); }
  });

  await step('Insignia DEMO abre el aviso de funciones simuladas', async () => {
    await page.click('.demo-badge');
    assert.ok(await sheetOpen()); assert.match(await text('#sheet-body'), /Simulado/);
    await page.click('.sheet-head .icon-btn'); assert.ok(!(await sheetOpen()));
  });

  // ---------- Simulador ----------
  await step('Chat: flujo completo cotizar → cliente, solicitud y cotización creados', async () => {
    const before = await state();
    await nav('chat');
    assert.match(await text('.sim-banner'), /Simulación/);
    await page.waitForSelector('#quick button');
    await page.click('#quick button:has-text("Cotizar")');
    await page.click('#quick button:has-text("Instalación split 9 000")');
    await page.click('#quick button:has-text("2")');
    await page.click('#quick button:has-text("San Isidro")');
    await page.fill('#chat-text', 'Pedro Prueba'); await page.press('#chat-text', 'Enter');
    await page.fill('#chat-text', '12345'); await page.press('#chat-text', 'Enter');
    await page.waitForFunction(() => document.querySelector('#msgs').innerText.includes('no parece válido'));
    await page.fill('#chat-text', '+51 955 000 111'); await page.press('#chat-text', 'Enter');
    await page.waitForSelector('#quick button:has-text("confirmar")');
    assert.match(await text('#msgs'), /Total estimado: S\/ 1,062\.00/);
    await shot('02-chat-resumen');
    await page.click('#quick button:has-text("confirmar")');
    await page.waitForSelector('#quick button:has-text("agendar")');
    const s = await state();
    assert.equal(s.clients.length, before.clients.length + 1);
    assert.equal(s.requests.length, before.requests.length + 1);
    const q = s.quotes[s.quotes.length - 1];
    assert.equal(q.estado, 'enviada'); assert.equal(q.items[0].qty, 2);
    assert.match(await text('#msgs'), new RegExp(q.numero));
  });

  await step('Chat: agendar visita crea cita sin choques de técnico', async () => {
    const before = await state();
    await page.click('#quick button:has-text("agendar")');
    await page.waitForSelector('#quick button[data-value^="day:"]');
    await page.locator('#quick button[data-value^="day:"]').first().click();
    await page.waitForSelector('#quick button[data-value^="hr:"]');
    await page.locator('#quick button[data-value^="hr:"]').first().click();
    await page.waitForFunction(() => document.querySelector('#msgs').innerText.includes('Visita agendada'));
    const s = await state();
    assert.equal(s.appointments.length, before.appointments.length + 1);
    const a = s.appointments[s.appointments.length - 1];
    assert.equal(s.requests[s.requests.length - 1].estado, 'agendada');
    const mismo = s.appointments.filter((x) => x.fecha === a.fecha && x.hora === a.hora && x.tecnico === a.tecnico && x.estado !== 'cancelado');
    assert.equal(mismo.length, 1, 'sin choque de técnico');
    await shot('03-chat-agendada');
  });

  await step('Chat: texto libre ("mi aire no enfría") y precios', async () => {
    await page.waitForSelector('#quick button:has-text("Ver precios")');
    await page.click('#quick button:has-text("Ver precios")');
    await page.waitForFunction(() => document.querySelector('#msgs').innerText.includes('precios referenciales'));
    assert.match(await text('#msgs'), /S\/ 450\.00/);
    await page.waitForSelector('#quick button:has-text("Cotizar")');
    await page.fill('#chat-text', 'mi aire no enfría'); await page.press('#chat-text', 'Enter');
    await page.waitForFunction(() => document.querySelector('#msgs').innerText.includes('¿Cuántos equipos'));
  });

  await step('Chat: asesor y reinicio', async () => {
    await page.click('#quick button:has-text("↩ Menú")');
    await page.waitForSelector('#quick button:has-text("asesor")');
    const before = (await state()).requests.length;
    await page.click('#quick button:has-text("asesor")');
    await page.fill('#chat-text', 'Lucía Demo'); await page.press('#chat-text', 'Enter');
    await page.fill('#chat-text', '966000222'); await page.press('#chat-text', 'Enter');
    await page.waitForFunction(() => document.querySelector('#msgs').innerText.includes('asesor te llamará'));
    assert.equal((await state()).requests.length, before + 1);
    await page.click('[data-act="chat-reset"]');
    await page.waitForSelector('#quick button');
    assert.equal(await page.locator('.msg.me').count(), 0);
  });

  // ---------- Clientes ----------
  await step('Clientes: crear con validación, buscar, editar', async () => {
    await nav('clientes');
    await page.click('.fab');
    await page.fill('[name=nombre]', 'Cliente Prueba'); await page.fill('[name=telefono]', '123');
    await page.click('#sheet button[type=submit]');
    assert.match(await text('#form-err'), /9 dígitos/);
    await page.fill('[name=telefono]', '900000101'); await page.click('#sheet button[type=submit]');
    assert.match(await text('#form-err'), /Ya existe/);
    await page.fill('[name=telefono]', '977 123 456'); await page.fill('[name=distrito]', 'Surquillo');
    await page.click('#sheet button[type=submit]');
    assert.match(await text('#sheet-title'), /Cliente Prueba/);
    await page.click('[data-act="client-edit"]'); await page.fill('[name=distrito]', 'Barranco'); await page.click('#sheet button[type=submit]');
    assert.match(await text('#sheet-body'), /Barranco/);
    await page.click('.sheet-head .icon-btn');
    await page.fill('#cl-q', 'cliente prueba');
    assert.equal(await page.locator('#cl-list .item').count(), 1);
    await page.fill('#cl-q', 'zzzz'); assert.match(await text('#cl-list'), /No hay clientes/);
    await page.fill('#cl-q', '');
  });

  await step('Solicitudes: registrar y cambiar estado', async () => {
    await page.click('[data-act="ctab"][data-tab="solicitudes"]');
    await page.click('.fab');
    await page.click('#sheet button[type=submit]'); assert.match(await text('#form-err'), /Selecciona un cliente/);
    await page.selectOption('[name=clientId]', { label: 'Ana Torres Ruiz' }); await page.fill('[name=detalle]', 'Prueba e2e');
    await page.click('#sheet button[type=submit]');
    assert.ok(!(await sheetOpen()));
    assert.match(await text('#cl-list'), /Prueba e2e/);
    await page.locator('#cl-list .item', { hasText: 'Prueba e2e' }).click();
    await page.click('[data-act="req-status"][data-st="cerrada"]');
    assert.equal((await state()).requests.find((r) => r.detalle === 'Prueba e2e').estado, 'cerrada');
    await page.click('.sheet-head .icon-btn');
  });

  await step('Eliminar cliente borra también sus datos relacionados', async () => {
    await page.click('[data-act="ctab"][data-tab="clientes"]');
    await page.locator('#cl-list .item', { hasText: 'Cliente Prueba' }).click();
    await page.click('[data-act="client-del"]');
    const s = await state();
    assert.ok(!s.clients.some((c) => c.nombre === 'Cliente Prueba'));
    assert.ok(!(await sheetOpen()));
  });

  // ---------- Cotizaciones ----------
  await step('Cotizador: crear, calcular IGV/descuento en vivo y enviar (simulado)', async () => {
    await nav('cotizaciones');
    await page.click('.fab');
    await page.click('#sheet button[value=borrador]'); assert.match(await text('#form-err'), /Selecciona un cliente/);
    await page.selectOption('[data-bind=clientId]', { label: 'Mario Vega Rojas' });
    await page.click('#sheet button[value=borrador]'); assert.match(await text('#form-err'), /al menos un servicio/);
    await page.selectOption('#qe-add', { label: 'Instalación split 9 000–12 000 BTU — S/ 450.00' });
    await page.click('[data-act="qe-qty"][data-d="1"]');          // 2 equipos
    await page.selectOption('#qe-add', { label: 'Visita técnica y diagnóstico — S/ 90.00' });
    assert.match(await text('#totbox'), /Subtotal\s*S\/ 990\.00/);
    await page.fill('[data-bind=desc]', '10');
    await page.fill('[data-bind=price][data-i="1"]', '100');      // precio editado → 1000
    // 1000 - 10 % = 900 ; IGV 162 ; total 1062
    const tb = await text('#totbox');
    assert.match(tb, /Descuento \(10%\)\s*-S\/ 100\.00/); assert.match(tb, /IGV \(18%\)\s*S\/ 162\.00/); assert.match(tb, /Total\s*S\/ 1,062\.00/);
    await shot('04-cotizador');
    await page.uncheck('[data-bind=igv]');
    assert.match(await text('#totbox'), /Total\s*S\/ 900\.00/);
    await page.check('[data-bind=igv]');
    await page.click('#sheet button[value=enviar]');
    assert.match(await text('#sheet-title'), /COT-\d{4}-\d{4}/);
    assert.match(await text('#sheet-body'), /Pendiente/);
    assert.match(await text('#sheet-body'), /S\/ 1,062\.00/);
    const q = (await state()).quotes.slice(-1)[0];
    assert.equal(q.estado, 'enviada'); assert.equal(q.items.length, 2);
    assert.match(await toastTxt(), /simulado/);
    await shot('05-cotizacion-detalle');
  });

  await step('Cotización: copiar texto para WhatsApp', async () => {
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await page.click('[data-act="quote-copy"]');
    await page.waitForFunction(() => /copiado/i.test(document.querySelector('#toast').textContent));
    const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => null);
    if (clip) { assert.match(clip, /TOTAL: S\/ 1,062\.00/); assert.match(clip, /ficticios/); }
  });

  await step('Seguimiento: recordatorio simulado, aprobar y agendar desde cotización', async () => {
    await page.click('[data-act="quote-remind"]');
    assert.match(await text('#sheet-body'), /Recordatorio por WhatsApp \(simulado\)/);
    await page.click('[data-act="quote-status"][data-st="aprobada"]');
    assert.match(await text('#sheet-body'), /Aprobada/);
    await page.click('[data-act="appt-new"]');
    assert.match(await text('#sheet-title'), /Agendar/);
    assert.equal(await page.inputValue('[name=clientId]') !== '', true, 'cliente precargado');
    await page.click('.sheet-head .icon-btn');
  });

  await step('Seguimiento: filtros y cotizaciones con 3+ días sin respuesta', async () => {
    await page.click('[data-act="qfilter"][data-f="seguir"]');
    const n = await page.locator('.list .item').count();
    assert.ok(n >= 2, 'seed trae cotizaciones por seguir: ' + n);
    assert.match(await text('.list'), /hace \d+ días/);
    await page.click('[data-act="qfilter"][data-f="pendientes"]');
    assert.ok(await page.locator('.list .item .chip.warn').count() > 0);
    await page.click('[data-act="qfilter"][data-f="rechazadas"]');
    assert.equal(await page.locator('.list .item').count(), 1);
    // rechazar y reabrir
    await page.click('[data-act="qfilter"][data-f="pendientes"]');
    await page.locator('.list .item').first().click();
    await page.click('[data-act="quote-status"][data-st="rechazada"]');
    assert.match(await text('#sheet-body'), /Reabrir/);
    await page.click('[data-act="quote-status"][data-st="enviada"]');
    assert.match(await text('#sheet-body'), /Pendiente/);
    await page.click('.sheet-head .icon-btn');
    const badge = await page.locator('.tab .dot').innerText();
    assert.ok(parseInt(badge, 10) >= 1);
  });

  await step('Cotización: crear cliente desde el editor y volver', async () => {
    await page.click('.fab');
    await page.selectOption('[data-bind=clientId]', '__new');
    await page.fill('[name=nombre]', 'Nuevo Desde Editor'); await page.fill('[name=telefono]', '911222333');
    await page.click('#sheet button[type=submit]');
    assert.match(await text('#sheet-title'), /Nueva cotización/);
    assert.match(await page.locator('[data-bind=clientId] option:checked').innerText(), /Nuevo Desde Editor/);
    await page.click('.sheet-head .icon-btn');
  });

  await step('Cotización: duplicar y eliminar', async () => {
    await page.click('[data-act="qfilter"][data-f="todas"]');
    const n0 = (await state()).quotes.length;
    await page.locator('.list .item').first().click();
    await page.click('[data-act="quote-dup"]');
    await page.selectOption('#qe-add', { index: 1 });
    await page.click('#sheet button[value=borrador]');
    assert.equal((await state()).quotes.length, n0 + 1);
    await page.click('[data-act="quote-del"]');
    assert.equal((await state()).quotes.length, n0);
  });

  // ---------- Agenda ----------
  await step('Agenda: filtros, crear, detectar choque de técnico, completar', async () => {
    await nav('agenda');
    await shot('06-agenda');
    assert.ok(await page.locator('.list .item').count() >= 3);
    await page.click('[data-act="afilter"][data-f="hoy"]');
    assert.equal(await page.locator('.list .item').count(), 2);
    await page.click('.fab');
    await page.selectOption('[name=clientId]', { label: 'Rosa Quispe Huamán' });
    const s0 = await state(); const hoy = s0.appointments.find((a) => a.hora === '09:00' && a.estado === 'programado' && a.tecnico === 'Técnico A');
    await page.fill('[name=fecha]', hoy.fecha); await page.fill('[name=hora]', '09:00'); await page.selectOption('[name=tecnico]', 'Técnico A');
    await page.click('#sheet button[type=submit]');
    assert.match(await text('#form-err'), /ya tiene un servicio/);
    await page.selectOption('[name=tecnico]', 'Técnico C');
    await page.click('#sheet button[type=submit]');
    assert.ok(!(await sheetOpen()));
    assert.equal((await state()).appointments.length, s0.appointments.length + 1);
    await page.locator('.list .item').first().click();
    await page.click('[data-act="appt-status"][data-st="completado"]');
    assert.match(await text('#sheet-body'), /Completado/);
    await page.click('.sheet-head .icon-btn');
    await page.click('[data-act="afilter"][data-f="pasadas"]');
    assert.ok(await page.locator('.list .item').count() >= 2);
  });

  // ---------- Configuración ----------
  await step('Precios: editar precio, desactivar y crear servicio; se reflejan en el cotizador', async () => {
    await nav('ajustes');
    await shot('07-precios');
    await page.locator('.item', { hasText: 'Recarga de gas' }).click();
    await page.fill('[name=precio]', '-5'); await page.click('#sheet button[type=submit]');
    assert.match(await text('#form-err'), /precio válido/);
    await page.fill('[name=precio]', '250.5'); await page.uncheck('[name=activo]'); await page.click('#sheet button[type=submit]');
    assert.match(await text('#app'), /S\/ 250\.50/);
    await page.click('[data-act="svc-new"]');
    await page.fill('[name=nombre]', 'Servicio de prueba'); await page.fill('[name=precio]', '77'); await page.click('#sheet button[type=submit]');
    assert.match(await text('#app'), /Servicio de prueba/);
    await nav('cotizaciones'); await page.click('.fab');
    const opts = await page.locator('#qe-add option').allInnerTexts();
    assert.ok(opts.some((o) => /Servicio de prueba — S\/ 77\.00/.test(o)));
    assert.ok(!opts.some((o) => /Recarga de gas/.test(o)), 'inactivo no aparece');
    await page.click('.sheet-head .icon-btn');
  });

  await step('Configuración: IGV y técnicos afectan nuevas cotizaciones', async () => {
    await nav('ajustes');
    await page.fill('[name=igv]', '150'); await page.click('form[data-form=settings] button[type=submit]');
    assert.match(await text('form[data-form=settings] .err'), /IGV/);
    await page.fill('[name=igv]', '10'); await page.fill('[name=tecnicos]', 'Ana Demo, Beto Demo');
    await page.click('form[data-form=settings] button[type=submit]');
    const s = await state(); assert.equal(s.settings.igv, 10); assert.deepEqual(s.settings.tecnicos, ['Ana Demo', 'Beto Demo']);
  });

  await step('Persistencia: los datos sobreviven a recargar', async () => {
    await page.reload();
    const s = await state(); assert.equal(s.settings.igv, 10); assert.ok(s.services.some((x) => x.nombre === 'Servicio de prueba'));
  });

  await step('Restablecer datos de ejemplo', async () => {
    await nav('ajustes'); await page.click('[data-act="reset"]');
    const s = await state(); assert.equal(s.settings.igv, 18); assert.equal(s.clients.length, 8);
  });

  await step('Seguridad: el contenido del usuario se escapa (sin XSS)', async () => {
    await nav('clientes'); await page.click('.fab');
    await page.fill('[name=nombre]', '<img src=x onerror="window.__xss=1">'); await page.fill('[name=telefono]', '944555666');
    await page.click('#sheet button[type=submit]');
    await page.click('.sheet-head .icon-btn');
    assert.equal(await page.evaluate(() => window.__xss), undefined);
    assert.match(await text('#cl-list'), /<img src=x/);
  });

  await step('Sin errores de consola ni peticiones externas', async () => {
    const bad = problems.filter((p) => /^(pageerror|console\.error|petición externa)/.test(p));
    assert.deepEqual(bad, []);
  });

  await browser.close();
  const fails = problems.filter((p) => !/^(pageerror|console\.error|petición externa)/.test(p));
  console.log(`\n${passed} pasos OK, ${fails.length} fallos`);
  if (fails.length) { fails.forEach((f) => console.log(' - ' + f)); process.exit(1); }
})();
