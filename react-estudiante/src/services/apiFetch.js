// Avance 3: Fetch + async/await para consultas de lectura.
// Vite permite sobrescribir la URL mediante VITE_API_URL (opcional).
export const API_URL = (import.meta.env?.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

async function consultarAPI(ruta, { signal } = {}) {
  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, { signal });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('No se pudo conectar con la API de MediTurno (puerto 3000).');
  }

  // fetch no lanza excepciones para 404/500: se comprueba response.ok.
  if (!respuesta.ok) {
    if (respuesta.status === 404) {
      throw new Error('No se encontró el recurso solicitado (HTTP 404).');
    }
    throw new Error(`No se pudo completar la consulta (HTTP ${respuesta.status}).`);
  }

  return respuesta.json();
}

export function obtenerMedicos({ signal } = {}) {
  return consultarAPI('/medicos', { signal });
}

export function obtenerMedico(id, { signal } = {}) {
  return consultarAPI(`/medicos/${encodeURIComponent(id)}`, { signal });
}

// Login real: Express verifica bcrypt y devuelve token + usuario sin contraseña.
export async function autenticarEstudiante(correo, password, { signal } = {}) {
  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}/auth/login`, {
      method: 'POST', signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo: correo.trim(), password }),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('No se pudo conectar con la API de MediTurno (puerto 3000).');
  }
  if (!respuesta.ok) {
    const datos = await respuesta.json().catch(() => ({}));
    throw new Error(datos.error || `No se pudo iniciar sesión (HTTP ${respuesta.status}).`);
  }
  const datos = await respuesta.json();
  if (datos.usuario?.rol !== 'estudiante') throw new Error('Este portal es exclusivo para estudiantes.');
  if (!datos.token || !datos.usuario?.id) throw new Error('Respuesta de autenticación inválida.');
  return datos;
}
