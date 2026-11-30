import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { crearApp } from '../src/app.js';
import { crearAlmacen } from '../src/data/almacen.js';
import { AHORA, BASE, MEDICO, SOLICITUD, ESTUDIANTE, OTRO } from './fixtures.js';
const SECRETO = 'secreto-de-pruebas-local-no-usar-en-produccion';

test('API HTTP: autenticación, roles, CRUD, persistencia, disponibilidad y asistencia', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'mediturno-http-'));
  const ruta = join(dir, 'db.json');
  const db = BASE();
  for (const u of db.usuarios) u.password = await bcrypt.hash('Prueba123!', 4);
  await writeFile(ruta, JSON.stringify(db));
  let ahora = AHORA;
  const server = crearApp({ almacen: crearAlmacen(ruta), secreto: SECRETO, reloj: () => ahora }).listen(0, '127.0.0.1');
  t.after(async () => { await new Promise(resolve => server.close(resolve)); await rm(dir, { recursive: true, force: true }); });
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  async function req(path, { metodo = 'GET', token, datos } = {}) {
    const r = await fetch(base + path, { method: metodo, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(datos !== undefined ? { 'Content-Type': 'application/json' } : {}) }, ...(datos !== undefined ? { body: JSON.stringify(datos) } : {}) });
    return { status: r.status, data: r.status === 204 ? null : await r.json() };
  }
  async function login(id) { const r = await req('/auth/login', { metodo: 'POST', datos: { correo: `${id.toLowerCase()}@utp.edu.pe`, password: 'Prueba123!' } }); assert.equal(r.status, 200); assert.equal(r.data.usuario.password, undefined); return r.data.token; }
  const estudiante = await login('USR-002'); const otro = await login('USR-004'); const admin = await login('USR-001');
  await t.test('JWT de 2 horas, contraseña errónea y token vencido', async () => {
    const p = jwt.verify(estudiante, SECRETO); assert.equal(p.rol, 'estudiante'); assert.equal(p.exp - p.iat, 7200);
    assert.equal((await req('/auth/login', { metodo: 'POST', datos: { correo: 'usr-002@utp.edu.pe', password: 'incorrecta' } })).status, 401);
    const vencido = jwt.sign({ id: ESTUDIANTE.id, rol: 'estudiante' }, SECRETO, { expiresIn: -1 });
    assert.equal((await req('/citas', { token: vencido })).status, 401);
  });
  await t.test('catálogo público, 404 y permisos de CRUD', async () => {
    assert.equal((await req('/medicos?sede=Lima%20Norte&q=Gómez')).data.length, 1);
    assert.equal((await req('/medicos/MED-999')).status, 404);
    assert.equal((await req('/medicos', { metodo: 'POST', token: estudiante, datos: MEDICO })).status, 403);
    const nuevo = { ...MEDICO, id: 'MED-009' };
    assert.equal((await req('/medicos', { metodo: 'POST', token: admin, datos: nuevo })).status, 201);
    assert.equal((await req('/medicos/MED-009', { metodo: 'PUT', token: admin, datos: { ...nuevo, consultorio: '102' } })).data.consultorio, '102');
    assert.equal((await req('/medicos/MED-009', { metodo: 'DELETE', token: admin })).status, 204);
  });
  await t.test('protección de usuarios y citas', async () => {
    assert.equal((await req('/citas')).status, 401); assert.equal((await req('/usuarios')).status, 401);
    assert.equal((await req('/usuarios', { token: estudiante })).status, 403);
    assert.equal((await req('/usuarios/USR-004', { token: estudiante })).status, 403);
    assert.ok((await req('/usuarios', { token: admin })).data.every(u => !('password' in u)));
  });
  let cita;
  await t.test('400, creación 201, 409 cruce, 403 suplantación y privacidad', async () => {
    const invalida = await req('/citas', { metodo: 'POST', token: estudiante, datos: { fecha: 'mal' } }); assert.equal(invalida.status, 400); assert.ok(invalida.data.errores.length > 1);
    const nueva = await req('/citas', { metodo: 'POST', token: estudiante, datos: SOLICITUD }); assert.equal(nueva.status, 201); cita = nueva.data;
    assert.equal((await req('/citas', { metodo: 'POST', token: otro, datos: { ...SOLICITUD, estudianteId: OTRO.id } })).status, 409);
    assert.equal((await req('/citas', { metodo: 'POST', token: otro, datos: SOLICITUD })).status, 403);
    assert.equal((await req('/citas', { token: otro })).data.length, 0);
    assert.equal((await req('/citas/' + cita.id, { token: otro })).status, 403);
    assert.equal((await req('/citas/' + cita.id, { metodo: 'PATCH', token: admin, datos: { fecha: '2031-01-01', estado: 'aprobada' } })).status, 400);
    assert.equal((await req('/medicos/MED-001', { metodo: 'DELETE', token: admin })).status, 409);
  });
  await t.test('aprobación, consulta pública opción A, estadísticas', async () => {
    assert.equal((await req('/citas/' + cita.id, { metodo: 'PATCH', token: estudiante, datos: { estado: 'aprobada' } })).status, 403);
    assert.equal((await req('/citas/' + cita.id, { metodo: 'PATCH', token: admin, datos: { estado: 'aprobada' } })).data.estado, 'aprobada');
    const pub = await req('/consulta-publica/' + cita.id); assert.deepEqual(Object.keys(pub.data).sort(), ['codigo','estado','medico','especialidad','fecha','horaInicio','horaFin'].sort()); assert.equal(pub.data.estado, 'aprobada');
    assert.equal((await req('/consulta-publica/CIT-9999')).status, 404);
    const disp = (await req('/disponibilidad?fecha=' + cita.fecha)).data; assert.equal(disp[0].estado, 'aprobada'); assert.ok(!('estudianteId' in disp[0]) && !('id' in disp[0]));
    assert.equal((await req('/estadisticas', { token: estudiante })).status, 403); assert.equal((await req('/estadisticas', { token: admin })).data.porEstado.aprobada, 1);
  });
  await t.test('asistencia y cancelación persisten en disco', async () => {
    const otra = (await req('/citas', { metodo: 'POST', token: estudiante, datos: { ...SOLICITUD, horaInicio: '11:00', horaFin: '11:30' } })).data;
    assert.equal((await req('/citas/' + otra.id, { metodo: 'DELETE', token: estudiante })).data.estado, 'cancelada');
    assert.equal((await req('/citas/' + cita.id, { metodo: 'PATCH', token: estudiante, datos: { estado: 'atendida' } })).status, 409);
    ahora = Date.parse(`${cita.fecha}T${cita.horaFin}:00-05:00`);
    assert.equal((await req('/citas/' + cita.id, { metodo: 'PATCH', token: estudiante, datos: { estado: 'atendida' } })).data.estado, 'atendida');
    const guardadas = JSON.parse(await readFile(ruta, 'utf8')).citas;
    assert.equal(guardadas.find(c => c.id === otra.id).estado, 'cancelada'); assert.equal(guardadas.find(c => c.id === cita.id).estado, 'atendida');
  });
});
