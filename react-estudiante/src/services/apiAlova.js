import { createAlova } from 'alova';
import ReactHook from 'alova/react';
import adapterFetch from 'alova/fetch';
import { sesionEstudiante } from './sesion.js';

const baseURL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');
// Cada sesión tiene su propia instancia y caché en memoria.
function crearInstancia(token) {
  return createAlova({
    baseURL,
    statesHook: ReactHook,
    requestAdapter: adapterFetch(),
    beforeRequest(method) {
      if (!token || sesionEstudiante.token() !== token) throw new Error('Sesión no disponible.');
      method.config.headers ??= {};
      method.config.headers.Authorization = `Bearer ${token}`;
    },
    async responded(response) {
      if (response.status === 401) sesionEstudiante.cerrar(token);
      if (sesionEstudiante.token() !== token) throw new Error('La sesión terminó.');
      if (!response.ok) {
        const datos = await response.json().catch(() => ({}));
        throw new Error(datos.error || `Error HTTP ${response.status}`);
      }
      return response.json();
    },
  });
}

let tokenActual = sesionEstudiante.token();
let instancia = tokenActual ? crearInstancia(tokenActual) : null;
sesionEstudiante.suscribir(() => {
  const anterior = instancia;
  tokenActual = sesionEstudiante.token();
  instancia = tokenActual ? crearInstancia(tokenActual) : null;
  // No reutilizar nunca el namespace de caché anterior.
  if (anterior) {
    try { Promise.resolve(anterior.l1Cache.clear()).catch(() => {}); } catch { /* La instancia anterior ya no se usa. */ }
  }
});

export function alovaDeSesion(token) {
  if (!instancia || token !== tokenActual) throw new Error('Sesión no disponible.');
  return instancia;
}
