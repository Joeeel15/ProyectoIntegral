import test from 'node:test';
import assert from 'node:assert/strict';
import { obtenerMedicos, obtenerMedicoPorId, obtenerDisponibilidad, consultarCitaPublica } from '../lib/api.js';
import { obtenerSemanaActual } from '../lib/fechas.mjs';

test('catálogo y detalle consultan endpoints públicos con no-store', async t => {
  const rutas = [];
  t.mock.method(globalThis, 'fetch', async (url, opciones) => {
    rutas.push(new URL(url).pathname); assert.equal(opciones.cache, 'no-store');
    return { ok:true, json: async () => ({ id:'MED-001' }) };
  });
  await obtenerMedicos(); await obtenerMedicoPorId('MED-001');
  assert.deepEqual(rutas, ['/medicos','/medicos/MED-001']);
});
test('detalle SSR consulta disponibilidad aprobada por médico y semana', async t => {
  t.mock.method(globalThis, 'fetch', async (url, opciones) => {
    const u = new URL(url); assert.equal(u.pathname,'/disponibilidad');
    assert.deepEqual(Object.fromEntries(u.searchParams), { medicoId:'MED-001', estado:'aprobada', desde:'2026-11-30', hasta:'2026-12-06' });
    assert.equal(opciones.cache,'no-store'); assert.equal(opciones.headers?.Authorization, undefined);
    return { ok:true, json: async () => [] };
  });
  assert.deepEqual(await obtenerDisponibilidad({medicoId:'MED-001',estado:'aprobada',desde:'2026-11-30',hasta:'2026-12-06'}), []);
});
test('consulta por código utiliza solo endpoint público opción A', async t => {
  const datos = { codigo:'CIT-0001', estado:'aprobada', medico:'Dr. Prueba', especialidad:'General', fecha:'2026-12-01', horaInicio:'09:00', horaFin:'09:30' };
  t.mock.method(globalThis, 'fetch', async (url, opciones) => {
    assert.equal(new URL(url).pathname,'/consulta-publica/CIT-0001'); assert.equal(opciones.cache,'no-store');
    return { ok:true, json: async () => datos };
  });
  assert.deepEqual(await consultarCitaPublica(' CIT-0001 '), datos);
});
test('404 devuelve null pero una caída del servidor no se confunde con una cita inexistente', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => ({ok:false,status:404}));
  assert.equal(await consultarCitaPublica('CIT-9999'), null);
  assert.equal(await obtenerMedicoPorId('MED-999'), null);
  mock.mock.mockImplementation(async () => ({ok:false,status:500}));
  await assert.rejects(() => consultarCitaPublica('CIT-9999'), /500/);
});
test('semana peruana cambia el lunes a las 05 UTC y no antes', () => {
  assert.deepEqual(obtenerSemanaActual(new Date('2026-11-30T04:59:59Z')), {inicio:'2026-11-23',fin:'2026-11-29'});
  assert.deepEqual(obtenerSemanaActual(new Date('2026-11-30T05:00:00Z')), {inicio:'2026-11-30',fin:'2026-12-06'});
});
