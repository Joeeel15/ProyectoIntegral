import test from 'node:test';
import assert from 'node:assert/strict';
import { consultarDisponibilidad } from '../src/services/api.js';
import { construirGrilla } from '../src/utils/grilla.js';

test('kiosco obtiene solo endpoints públicos sin token ni identificadores de estudiantes', async t => {
  const medico = { id:'MED-001', estado:'activo', diasDisponibles:['lunes'], horarioAtencion:{horaInicio:'08:00',horaFin:'13:00'} };
  const cita = { medicoId:medico.id, fecha:'2026-11-23', horaInicio:'08:00', horaFin:'08:30', estado:'aprobada' };
  const rutas = [];
  t.mock.method(globalThis, 'fetch', async (url, opciones) => {
    const ruta = new URL(url).pathname; rutas.push(ruta);
    assert.equal(opciones.headers?.Authorization, undefined);
    assert.equal(opciones.cache, 'no-store');
    return { ok:true, json: async () => ruta === '/medicos' ? [medico] : [cita] };
  });
  const datos = await consultarDisponibilidad();
  assert.deepEqual(rutas.sort(), ['/disponibilidad','/medicos']);
  assert.equal(datos.citas[0].estudianteId, undefined);
  assert.equal(datos.citas[0].id, undefined);
  const grilla = construirGrilla({ ...datos, fecha:cita.fecha });
  assert.equal(grilla.filas[0].celdas.find(c => c.inicio === '08:00').estado, 'ocupada');
});
