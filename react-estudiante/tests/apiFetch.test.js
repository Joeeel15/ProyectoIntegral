import { test } from 'node:test';
import assert from 'node:assert/strict';
import { obtenerMedicos, obtenerMedico, autenticarEstudiante } from '../src/services/apiFetch.js';

test('Fetch consulta la lista de médicos por GET', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, opciones) => {
    assert.match(url, /\/medicos$/);
    assert.ok('signal' in opciones);
    return { ok: true, json: async () => [{ id: 'MED-001' }] };
  });
  assert.deepEqual(await obtenerMedicos(), [{ id: 'MED-001' }]);
});

test('Fetch obtiene detalle usando el código del médico', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.match(url, /\/medicos\/MED-001$/);
    return { ok: true, json: async () => ({ id: 'MED-001' }) };
  });
  assert.equal((await obtenerMedico('MED-001')).id, 'MED-001');
});

test('Fetch interpreta 404 mediante response.ok', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 404 }));
  await assert.rejects(() => obtenerMedico('MED-999'), /404/);
});

test('Fetch traduce la caída de la API a un mensaje comprensible', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('Failed to fetch'); });
  await assert.rejects(() => obtenerMedicos(), /No se pudo conectar/);
});

test('Login Express envía POST y utiliza token y usuario devueltos', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, opciones) => {
    assert.match(url, /\/auth\/login$/);
    assert.equal(opciones.method, 'POST');
    assert.equal(opciones.headers['Content-Type'], 'application/json');
    assert.deepEqual(JSON.parse(opciones.body), { correo: 'u20230002@utp.edu.pe', password: 'prueba' });
    return { ok: true, json: async () => ({ token: 'jwt', usuario: { id: 'USR-002', rol: 'estudiante' } }) };
  });
  assert.equal((await autenticarEstudiante(' u20230002@utp.edu.pe ', 'prueba')).token, 'jwt');
});

test('Login Express rechaza credenciales incorrectas', async t => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 401, json: async () => ({ error: 'Correo o contraseña incorrectos.' }) }));
  await assert.rejects(() => autenticarEstudiante('x', 'y'), /contraseña incorrectos/);
});

test('Login Express rechaza rol admin en el portal de estudiantes', async t => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => ({ token: 'jwt', usuario: { id: 'USR-001', rol: 'admin' } }) }));
  await assert.rejects(() => autenticarEstudiante('x', 'y'), /exclusivo para estudiantes/);
});
