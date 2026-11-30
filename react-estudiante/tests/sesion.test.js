import test from 'node:test';
import assert from 'node:assert/strict';
import { crearGestorSesion, normalizarSesion, CLAVE_SESION, expiracionToken } from '../src/services/sesion.js';
import { instalarInterceptorAuth } from '../src/services/interceptorAuth.js';

const ahora = 1800000000000;
const token = (exp = ahora / 1000 + 7200, id = 'USR-002') => `e30.${Buffer.from(JSON.stringify({ exp, id, rol: 'estudiante' })).toString('base64url')}.firma`;
const datos = (jwt = token()) => ({ token: jwt, usuario: { id: 'USR-002', rol: 'estudiante', nombre: 'Prueba', password: 'secreto' } });
function almacen() {
  const map = new Map();
  return { getItem: k => map.get(k) ?? null, setItem: (k,v) => map.set(k,v), removeItem: k => map.delete(k) };
}
test('sesión JWT restaura solo campos autorizados y no guarda password', () => {
  const a = almacen();
  const s = crearGestorSesion(a, () => ahora);
  s.iniciar(datos());
  assert.equal(s.token(), token());
  assert.equal(s.obtener().usuario.password, undefined);
  assert.equal(crearGestorSesion(a, () => ahora).token(), token());
  assert.equal(JSON.parse(a.getItem(CLAVE_SESION)).usuario.password, undefined);
});
test('descarta sesión simulada antigua, token vencido e inválido', () => {
  const a = almacen();
  a.setItem(CLAVE_SESION, JSON.stringify(datos().usuario));
  assert.equal(crearGestorSesion(a, () => ahora).obtener(), null);
  assert.equal(a.getItem(CLAVE_SESION), null);
  assert.equal(normalizarSesion(datos(token(ahora/1000)), ahora), null);
  assert.equal(normalizarSesion(datos('inválido'), ahora), null);
  assert.equal(expiracionToken(token()), ahora + 7200000);
});
test('no permite una sesión de administrador en React', () => {
  const s = crearGestorSesion(almacen(), () => ahora);
  assert.throws(() => s.iniciar({ ...datos(), usuario: { id: 'USR-001', rol: 'admin' } }), /válida/);
});
test('logout limpia el almacenamiento y notifica; 401 anterior no cierra sesión nueva', () => {
  const a = almacen(); const s = crearGestorSesion(a, () => ahora); let eventos = 0;
  const quitar = s.suscribir(() => eventos++);
  s.iniciar(datos());
  const otro = token(ahora/1000 + 3600);
  s.iniciar(datos(otro));
  s.cerrar(token());
  assert.equal(s.token(), otro);
  s.cerrar(otro);
  assert.equal(s.obtener(), null); assert.equal(a.getItem(CLAVE_SESION), null);
  assert.equal(eventos, 3); quitar();
});
test('Axios adjunta Bearer y limpia sesión solo por 401 del token enviado', async () => {
  const s = crearGestorSesion(almacen(), () => ahora); s.iniciar(datos());
  let peticion, fallo;
  instalarInterceptorAuth({ interceptors: { request: { use(fn) { peticion = fn; } }, response: { use(_, fn) { fallo = fn; } } } }, s);
  const config = peticion({ headers: {} });
  assert.equal(config.headers.Authorization, `Bearer ${token()}`);
  await assert.rejects(() => fallo({ response: { status: 403 }, config }));
  assert.equal(s.token(), token());
  await assert.rejects(() => fallo({ response: { status: 401 }, config }));
  assert.equal(s.token(), null);
  assert.equal(peticion({ headers: {} }).headers.Authorization, undefined);
});
