/* Lógica pura (sin DOM): cálculos de cotización, fechas y utilidades del bot.
   Se puede probar con Node: node tests/unit.js */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Calc = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

  /** Formatea soles peruanos: S/ 1,234.50 */
  function money(n) {
    const v = r2(Number(n) || 0);
    const [ent, dec] = Math.abs(v).toFixed(2).split('.');
    return (v < 0 ? '-' : '') + 'S/ ' + ent.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + dec;
  }

  /** Totales de una cotización. Los precios del catálogo NO incluyen IGV. */
  function totals(items, descPct, aplicaIgv, igvPct) {
    const subtotal = r2((items || []).reduce((s, i) => s + (Number(i.precio) || 0) * (Number(i.qty) || 0), 0));
    const dp = Math.min(100, Math.max(0, Number(descPct) || 0));
    const descuento = r2((subtotal * dp) / 100);
    const base = r2(subtotal - descuento);
    const igv = aplicaIgv ? r2((base * (Number(igvPct) || 0)) / 100) : 0;
    return { subtotal, descuento, base, igv, total: r2(base + igv) };
  }

  /** Valida un celular peruano (9 dígitos que empiezan con 9; admite +51). Devuelve los 9 dígitos o null. */
  function normPhone(s) {
    let d = String(s || '').replace(/[\s\-().]/g, '');
    if (d.startsWith('+51')) d = d.slice(3);
    else if (/^51\d{9}$/.test(d)) d = d.slice(2);
    return /^9\d{8}$/.test(d) ? d : null;
  }
  const fmtPhone = (p) => (p && p.length === 9 ? p.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3') : p || '');

  // ---- Fechas (ISO yyyy-mm-dd, hora local) ----
  const pad = (n) => String(n).padStart(2, '0');
  const toISO = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const todayISO = () => toISO(new Date());
  const parseISO = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  function addDays(iso, n) { const d = parseISO(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function daysBetween(a, b) { return Math.round((parseISO(b) - parseISO(a)) / 86400000); }
  const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  function fmtDate(iso) {
    if (!iso) return '';
    const d = parseISO(iso);
    return DIAS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MESES[d.getUTCMonth()];
  }

  // ---- Utilidades del bot ----
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

  function parseQty(text) {
    const t = norm(text);
    const words = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 };
    const m = t.match(/\d+/);
    if (m) { const n = parseInt(m[0], 10); return n >= 1 && n <= 50 ? n : null; }
    for (const w of Object.keys(words)) if (new RegExp('\\b' + w + '\\b').test(t)) return words[w];
    return null;
  }

  /** Elige un servicio activo a partir de texto libre (palabras clave / BTU). */
  function matchService(text, services) {
    const t = norm(text);
    const act = services.filter((s) => s.activo);
    const rules = [
      [/(mantenim.*correct|diagnost|revision|falla|no enfria|no enciende|ruido|gotea|fuga de agua)/, /diagn|correctiv/],
      [/(mantenim|preventiv)/, /preventivo/],
      [/(recarga|gas|r410|r22|r32)/, /gas/],
      [/(limpieza|lavado|quimic)/, /limpieza|lavado/],
      [/(tarjeta|placa|electronic)/, /tarjeta/],
      [/(desinstal|reinstal|mudanza|traslad)/, /desinstal/],
      [/(24\s?0?00|18\s?0?00|2 toneladas|1\.5 ton|grande)/, /18.?000|24.?000/],
      [/(9\s?0?00|12\s?0?00|instal)/, /9.?000|12.?000/],
    ];
    for (const [re, svcRe] of rules) {
      if (re.test(t)) { const s = act.find((x) => svcRe.test(norm(x.nombre))); if (s) return s; }
    }
    return null;
  }

  /** Texto listo para pegar en WhatsApp (solo se copia; no se envía nada). */
  function quoteText(q, cliente, empresa, igvPct) {
    const t = totals(q.items, q.desc, q.igv, igvPct);
    const lines = [];
    lines.push('*' + empresa + '*');
    lines.push('Cotización ' + q.numero + ' · ' + fmtDate(q.creada));
    lines.push('Cliente: ' + (cliente ? cliente.nombre : '—'));
    lines.push('');
    q.items.forEach((i) => lines.push('• ' + i.qty + ' × ' + i.nombre + ' — ' + money(i.precio * i.qty)));
    lines.push('');
    lines.push('Subtotal: ' + money(t.subtotal));
    if (t.descuento > 0) lines.push('Descuento (' + q.desc + '%): -' + money(t.descuento));
    if (q.igv) lines.push('IGV (' + igvPct + '%): ' + money(t.igv));
    lines.push('*TOTAL: ' + money(t.total) + '*' + (q.igv ? '' : ' (no incluye IGV)'));
    lines.push('Válida por ' + q.validez + ' días.');
    if (q.notas) lines.push('Nota: ' + q.notas);
    lines.push('');
    lines.push('— Documento de demostración con datos ficticios —');
    return lines.join('\n');
  }

  return { r2, money, totals, normPhone, fmtPhone, toISO, todayISO, addDays, daysBetween, fmtDate, norm, parseQty, matchService, quoteText };
});
