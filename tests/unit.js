// Pruebas unitarias de la lógica pura. Ejecutar: node tests/unit.js
const assert = require('node:assert/strict');
const C = require('../js/calc.js');
let n = 0;
const t = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };

t('money formatea soles con miles y 2 decimales', () => {
  assert.equal(C.money(0), 'S/ 0.00');
  assert.equal(C.money(1234.5), 'S/ 1,234.50');
  assert.equal(C.money(1234567.891), 'S/ 1,234,567.89');
  assert.equal(C.money('abc'), 'S/ 0.00');
});
t('totals: subtotal, descuento e IGV 18 %', () => {
  const items = [{ precio: 450, qty: 2 }, { precio: 120, qty: 1 }]; // 1020
  const r = C.totals(items, 10, true, 18);
  assert.deepEqual(r, { subtotal: 1020, descuento: 102, base: 918, igv: 165.24, total: 1083.24 });
});
t('totals: sin IGV y sin descuento', () => {
  assert.equal(C.totals([{ precio: 90, qty: 1 }], 0, false, 18).total, 90);
});
t('totals: redondeo a 2 decimales y límites de descuento', () => {
  assert.equal(C.totals([{ precio: 33.33, qty: 3 }], 0, true, 18).total, 117.99);
  assert.equal(C.totals([{ precio: 100, qty: 1 }], 150, true, 18).total, 0);
  assert.equal(C.totals([{ precio: 100, qty: 1 }], -5, false, 18).total, 100);
  assert.equal(C.totals([], 0, true, 18).total, 0);
});
t('normPhone acepta formatos peruanos y rechaza inválidos', () => {
  assert.equal(C.normPhone('987 654 321'), '987654321');
  assert.equal(C.normPhone('+51 987-654-321'), '987654321');
  assert.equal(C.normPhone('51987654321'), '987654321');
  assert.equal(C.normPhone('887654321'), null);
  assert.equal(C.normPhone('98765432'), null);
  assert.equal(C.normPhone(''), null);
  assert.equal(C.fmtPhone('987654321'), '987 654 321');
});
t('fechas: addDays / daysBetween / fmtDate', () => {
  assert.equal(C.addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(C.addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(C.daysBetween('2026-12-19', '2026-12-25'), 6);
  assert.equal(C.daysBetween('2026-12-25', '2026-12-19'), -6);
  assert.equal(C.fmtDate('2026-12-20'), 'dom 20 dic');
});
t('parseQty entiende dígitos y palabras', () => {
  assert.equal(C.parseQty('3'), 3); assert.equal(C.parseQty('quiero dos equipos'), 2);
  assert.equal(C.parseQty('0'), null); assert.equal(C.parseQty('hola'), null); assert.equal(C.parseQty('500'), null);
});
t('matchService reconoce intenciones', () => {
  const svcs = [
    { id: 1, nombre: 'Instalación split 9 000–12 000 BTU', activo: true }, { id: 2, nombre: 'Instalación split 18 000–24 000 BTU', activo: true },
    { id: 3, nombre: 'Mantenimiento preventivo split', activo: true }, { id: 4, nombre: 'Visita técnica y diagnóstico', activo: true },
    { id: 5, nombre: 'Recarga de gas R410A', activo: true }, { id: 6, nombre: 'Limpieza profunda (lavado químico)', activo: false },
  ];
  assert.equal(C.matchService('quiero instalar un aire', svcs).id, 1);
  assert.equal(C.matchService('instalación de 24000 btu', svcs).id, 2);
  assert.equal(C.matchService('mi aire no enfría', svcs).id, 4);
  assert.equal(C.matchService('mantenimiento', svcs).id, 3);
  assert.equal(C.matchService('necesito recarga de gas', svcs).id, 5);
  assert.equal(C.matchService('limpieza', svcs), null, 'servicio inactivo no se ofrece');
  assert.equal(C.matchService('hola', svcs), null);
});
t('quoteText contiene totales y aviso de demo', () => {
  const q = { numero: 'COT-2026-0001', creada: '2026-12-19', items: [{ nombre: 'Instalación', precio: 450, qty: 2 }], desc: 0, igv: true, validez: 7, notas: '' };
  const txt = C.quoteText(q, { nombre: 'Ana' }, 'Empresa Demo', 18);
  assert.match(txt, /TOTAL: S\/ 1,062\.00/); assert.match(txt, /IGV \(18%\): S\/ 162\.00/); assert.match(txt, /ficticios/);
});
console.log(n + ' pruebas unitarias OK');
